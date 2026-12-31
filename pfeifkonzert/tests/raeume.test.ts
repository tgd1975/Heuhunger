import { describe, expect, it } from 'vitest';
import { schriftform } from '../../gemeinsam/schrift/schrift';
import schrift from '../../gemeinsam/daten/schrift.json';
import geraeusche from '../daten/geraeusche.json';
import HINWEISE from '../daten/hinweise.json';
import WERTE from '../daten/werte.json';
import ALLGEMEIN from '../daten/texte/allgemein.json';
import { BUCHSTABEN, erkenne, paarVon, RUECKSEITE, toeneVon, VERBOTEN, wuerfle } from '../src/welt/melodien';
import type { Stand } from '../src/welt/stand';
import type { Ereignis, Wer, Zauber } from '../src/welt/typen';
import { brich } from '../src/welt/zeilen';
import { vorDerStiege } from './staende';
import { Testspieler } from './Testspieler';

const ZAUBER: Zauber[] = ['auf', 'zu', 'hell', 'finster', 'leicht', 'schwer', 'hart', 'weich', 'laut', 'leise'];
const WOERTER = ['CAFE', 'DACH', 'CHEF', 'HAHA', 'AFFE', 'GAGA', 'CDEF', 'CCCC'];

type Schritt = keyof Testspieler & string;

/** Die Geschichte bis zum Ende des ersten Kapitels, Schritt für Schritt */
const WEGE: Record<Wer, Schritt[]> = {
  muffin: ['vorspiel', 'holHut', 'insVorzimmer', 'holKlangstaebe', 'holHeft', 'muffinKellertuer', 'lerneHell', 'muffinInDenKeller', 'muffinBerg', 'muffinLade', 'muffinZurUhr'],
  brownie: ['vorspiel', 'holHut', 'insVorzimmer', 'holKlangstaebe', 'holHeft', 'brownieKaeferAuf', 'brownieKaeferZu', 'brownieNachDemKaefer'],
};

/** Kapitel 3 und Schluss, ab einem gesetzten Stand am Fuß der Stiege */
const AB_DER_STIEGE: Record<Wer, Schritt[]> = {
  muffin: ['stiege', 'aufDenDachboden', 'muffinDachboden', 'zurUhr', 'letzteStille'],
  brownie: ['stiege', 'aufDenDachboden', 'brownieDachboden', 'zurUhr', 'letzteStille'],
};

const tu = (s: Testspieler, schritt: Schritt): void => (s[schritt] as () => void).call(s);

/** Ein Spiel, das bei diesem Stand aufgemacht wird */
function ausStand(wer: Wer, stand: Stand): Testspieler {
  const s = new Testspieler(wer, stand.saat, structuredClone(stand));
  s.fertig();
  return s;
}

/** Der Spielstand nach jedem Schritt eines Wegs */
function entlang(s: Testspieler, weg: Schritt[]): { nach: Schritt; stand: Stand }[] {
  return weg.map((nach) => {
    tu(s, nach);
    return { nach, stand: structuredClone(s.gespeichert!) };
  });
}

/** Alle Stände beider Wege */
const staende = (wer: Wer): { nach: Schritt; stand: Stand }[] => [
  ...entlang(new Testspieler(wer), WEGE[wer]),
  ...entlang(ausStand(wer, vorDerStiege(wer)), AB_DER_STIEGE[wer]),
];

/** Alle Ziele eines Raums und eine Stelle, von der aus man jedes erreicht */
function zieleImRaum(s: Testspieler): Map<string, number> {
  const w = s.welt;
  const [links, rechts] = w.grenzen();
  const stellen = [w.x, links, rechts, ...Object.keys(w.raum.daten.dinge).map((d) => w.raum.daten.dinge[d].x)];
  const ziele = new Map<string, number>();
  const daheim = w.x;
  const abstand = new Map<string, number>();
  // Nur zum Nachschauen an jede Stelle gestellt, gegangen wird in den Proben selber.
  for (const stelle of stellen) {
    w.figur.x = Math.max(links, Math.min(rechts, stelle));
    for (const z of w.zieleNahe()) {
      // Die nächste Stelle zählt, damit keine Probe an der Kante der Reichweite steht.
      const weg = Math.max(0, Math.abs(w.x - z.x) - (z.weit ?? 0));
      if (weg >= (abstand.get(z.id) ?? Infinity)) continue;
      abstand.set(z.id, weg);
      ziele.set(z.id, w.figur.x);
    }
  }
  w.figur.x = daheim;
  return ziele;
}

/** Hingehen und mit ▲ ▼ aussuchen, ohne anzutippen: Ein angetippter Ausgang führt gleich hinaus. */
function hin(s: Testspieler, ziel: string, stelle: number): boolean {
  const raum = s.welt.raum.id;
  s.geh(stelle);
  const suche = (): boolean => {
    for (let i = 0; i < 12 && s.welt.ziel?.id !== ziel; i++) s.tu({ naechstesZiel: 1 });
    return s.welt.raum.id === raum && s.welt.ziel?.id === ziel;
  };
  if (s.welt.raum.id !== raum) return false;
  if (suche()) return true;
  // Bis genau an die Kante: Dort bleibt ein Mensch mit gehaltener Taste auch stehen.
  for (let i = 0; i < 3 && s.welt.raum.id === raum && Math.abs(stelle - s.welt.x) > 0.01; i++) {
    s.tu({ gehe: stelle > s.welt.x ? 1 : -1 });
    s.fertig();
  }
  return suche();
}

/** Etwas, das man sieht oder hört, außer dem Pfiff und dem Anstupsen selbst */
const antwortet = (e: Ereignis): boolean =>
  e.art === 'sagt' || e.art === 'schnitt' || e.art === 'raum' || e.art === 'anschluss' || e.art === 'schief' || (e.art === 'klang' && e.name !== 'stupsen');

describe('Jedes Ziel antwortet', () => {
  for (const wer of ['muffin', 'brownie'] as const) {
    it(`auf Stupsen, jede Melodie, jedes Wort und das K (${wer})`, () => {
      const stumm = new Set<string>();
      const geprueft = new Set<string>();
      for (const { nach, stand } of staende(wer)) {
        const raum = ausStand(wer, stand);
        const ziele = zieleImRaum(raum);
        // Ein Raum in derselben Lage muss nicht zweimal durch.
        const lage = JSON.stringify([stand.raum, stand.merker, stand.geloest, [...ziele.keys()]]);
        if (geprueft.has(lage)) continue;
        geprueft.add(lage);
        for (const [ziel, stelle] of ziele) {
          const probe = (was: string, tat: (s: Testspieler) => void): void => {
            const s = ausStand(wer, stand);
            // Alle Töne, damit auch Melodien drankommen, die man erst später hat.
            s.welt.hatTon = () => true;
            if (!hin(s, ziel, stelle)) return void stumm.add(`${stand.raum}/${ziel}: nicht auszusuchen (nach ${nach})`);
            const vorher = s.ereignisse.length;
            tat(s);
            if (!s.ereignisse.slice(vorher).some(antwortet)) stumm.add(`${stand.raum}/${ziel}: ${was} (nach ${nach})`);
          };
          // Sich selbst anstupsen ist kein Rätsel und hat keinen Spruch.
          if (ziel !== 'selbst') {
            probe('stupsen', (s) => {
              s.tu({ stupsen: true });
              // Manches antwortet ohne Worte, mit einer eigenen Haltung.
              const haltung = s.welt.figur.kurz?.pose;
              if (haltung && haltung !== 'stupsen') s.ereignisse.push({ art: 'klang', name: `haltung-${haltung}` });
              s.fertig();
            });
          }
          for (const z of ZAUBER) probe(z, (s) => s.tippe(toeneVon(s.welt.melodien, z)));
          for (const wort of WOERTER) probe(wort, (s) => s.tippe([...wort].map((b) => BUCHSTABEN.indexOf(b))));
          probe('K', (s) => {
            s.tu({ buchstabe: 'K' });
            s.fertig();
          });
        }
      }
      expect([...stumm]).toEqual([]);
    }, 60_000);
  }
});

describe('Keine Sackgasse', () => {
  const ziel: Record<Wer, (stand: Stand, ereignisse: Ereignis[]) => boolean> = {
    muffin: (stand) => stand.geloest.includes('f-in-die-uhr'),
    brownie: (stand, ereignisse) => stand.raum === 'garten' || ereignisse.some((e) => e.art === 'anschluss' && e.raum === 'garten'),
  };
  const schluessel = (s: Stand): string => JSON.stringify([s.raum, s.von, [...s.geloest].sort(), [...s.merker].sort(), [...s.heft.gelernt].sort()]);

  /** Alles, was man in dieser Lage tun kann */
  function taten(wer: Wer, stand: Stand): ((s: Testspieler) => void)[] {
    const s = ausStand(wer, stand);
    const w = s.welt;
    const liste: ((s: Testspieler) => void)[] = [(t) => t.geh(-100), (t) => t.geh(w.raum.daten.breite + 100)];
    for (const q of w.raum.summen?.(w) ?? []) if (w.hatHeft && !w.kann(q.paar)) liste.push((t) => t.lerne(q.paar));
    const pfeifbar = ZAUBER.filter((z) => w.kann(paarVon(z)) && toeneVon(w.melodien, z).every((t) => w.hatTon(t)));
    // Beim Vorspiel und am Anfang gibt es das Heft noch nicht.
    for (const [id, stelle] of zieleImRaum(s)) {
      liste.push((t) => {
        if (!hin(t, id, stelle)) return;
        t.tu({ stupsen: true });
        t.fertig();
      });
      for (const z of pfeifbar) {
        liste.push((t) => {
          if (hin(t, id, stelle)) t.tippe(toeneVon(t.welt.melodien, z));
        });
      }
    }
    return liste;
  }

  for (const wer of ['muffin', 'brownie'] as const) {
    it(`von überall kommt man noch ans Ende von Kapitel 1 (${wer})`, () => {
      const erster = new Testspieler(wer);
      erster.vorspiel();
      const start = erster.gespeichert!;
      const lagen = new Map<string, Stand>([[schluessel(start), start]]);
      const vorgaenger = new Map<string, Set<string>>();
      const fertig = new Set<string>();
      const offen = [schluessel(start)];
      while (offen.length) {
        const von = offen.pop()!;
        const stand = lagen.get(von)!;
        for (const tat of taten(wer, stand)) {
          const s = ausStand(wer, stand);
          tat(s);
          const neu = s.gespeichert!;
          if (ziel[wer](neu, s.ereignisse)) fertig.add(von);
          const nach = schluessel(neu);
          if (!vorgaenger.has(nach)) vorgaenger.set(nach, new Set());
          vorgaenger.get(nach)!.add(von);
          if (!lagen.has(nach) && !ziel[wer](neu, s.ereignisse)) {
            lagen.set(nach, neu);
            offen.push(nach);
          }
        }
        expect(lagen.size, 'Die Suche läuft davon.').toBeLessThan(2000);
      }
      // Rückwärts: Von welchen Lagen aus kommt man an?
      const kommtAn = [...fertig];
      for (let i = 0; i < kommtAn.length; i++) {
        for (const davor of vorgaenger.get(kommtAn[i]) ?? []) {
          if (!fertig.has(davor)) {
            fertig.add(davor);
            kommtAn.push(davor);
          }
        }
      }
      expect(lagen.size, 'Die Suche kommt nicht vom Fleck.').toBeGreaterThan(20);
      expect([...lagen.keys()].filter((l) => !fertig.has(l))).toEqual([]);
    }, 240_000);
  }
});

describe('Wer lange stehen bleibt', () => {
  /** Zu jedem Raum, in den man von hier aus kommt, ein Stand, der dort steht */
  function raeumeVonHier(wer: Wer, stand: Stand): Stand[] {
    const da = new Map<string, Stand>([[stand.raum, stand]]);
    const offen = [stand];
    while (offen.length) {
      const hier = offen.pop()!;
      const erster = ausStand(wer, hier);
      const taten: ((s: Testspieler) => void)[] = [(s) => s.geh(-100), (s) => s.geh(erster.welt.raum.daten.breite + 100)];
      for (const [id, stelle] of zieleImRaum(erster)) {
        taten.push((s) => {
          if (!hin(s, id, stelle)) return;
          s.tu({ stupsen: true });
          s.fertig();
        });
      }
      for (const tat of taten) {
        const s = ausStand(wer, hier);
        tat(s);
        const neu = s.gespeichert!;
        if (!da.has(neu.raum)) {
          da.set(neu.raum, neu);
          offen.push(neu);
        }
      }
    }
    return [...da.values()];
  }

  for (const wer of ['muffin', 'brownie'] as const) {
    it(`fünf Minuten lang, in jeder Lage und jedem Raum, passiert nichts Schlimmes (${wer})`, () => {
      const gewartet = new Set<string>();
      for (const { nach, stand } of staende(wer)) {
        for (const dort of raeumeVonHier(wer, stand)) {
          const lage = JSON.stringify([dort.raum, dort.geloest, dort.merker]);
          if (gewartet.has(lage)) continue;
          gewartet.add(lage);
          const s = ausStand(wer, dort);
          expect(() => {
            for (let i = 0; i < 5 * 60 * 60; i++) s.tu(s.welt.wartetAufWeiter ? { weiter: true } : {});
          }, `${dort.raum} nach ${nach}`).not.toThrow();
          // Was nur im Vorzimmer glänzt, wird nur dort beredet.
          if (dort.raum !== 'vorzimmer') expect(s.gesagt, `${dort.raum} nach ${nach}`).not.toContain('DAS GLÄNZT JA.');
        }
      }
      expect(gewartet.size).toBeGreaterThan(5);
    }, 60_000);
  }
});

describe('Neuladen', () => {
  for (const wer of ['muffin', 'brownie'] as const) {
    it(`nach jedem Schritt führt zum selben Stand (${wer})`, () => {
      const wege: [() => Testspieler, Schritt[]][] = [
        [() => new Testspieler(wer), WEGE[wer]],
        [() => ausStand(wer, vorDerStiege(wer)), AB_DER_STIEGE[wer]],
      ];
      for (const [anfang, weg] of wege) {
        const am = entlang(anfang(), weg).at(-1)!.stand;
        const s = anfang();
        for (const schritt of weg) {
          tu(s, schritt);
          s.neuLaden();
        }
        const neu = s.gespeichert!;
        expect([...neu.geloest].sort()).toEqual([...am.geloest].sort());
        expect([...neu.heft.gelernt].sort()).toEqual([...am.heft.gelernt].sort());
      }
    });
  }
});

describe('Melodien', () => {
  it('sind bei jeder Saat eindeutig, vorwärts wie rückwärts, und kein besonderes Wort', () => {
    for (let saat = 1; saat <= 3000; saat++) {
      const m = wuerfle(saat);
      const alle = ZAUBER.map((z) => toeneVon(m, z).join(''));
      expect(new Set(alle).size, `Saat ${saat}`).toBe(ZAUBER.length);
      for (const v of VERBOTEN) expect(alle, `Saat ${saat}`).not.toContain(v.join(''));
      for (const z of ZAUBER) expect(erkenne(m, toeneVon(m, z)), `Saat ${saat}`).toEqual({ art: 'zauber', zauber: z });
      // Gewürfelt wird nur mit Tönen, die man beim Lernen schon hat: HELL und LEICHT mit C D E.
      for (const paar of ['hell', 'leicht'] as const) expect(Math.max(...m[paar])).toBeLessThan(3);
      expect(Math.max(...m.hart)).toBeLessThan(5);
      expect(Math.max(...m.laut)).toBeLessThan(7);
      expect(RUECKSEITE.auf).toBe('zu');
    }
  });
});

/** Alle Sätze in einem verschachtelten Eintrag */
function saetze(x: unknown, pfad: string): [string, string][] {
  if (typeof x === 'string') return [[pfad, x]];
  if (Array.isArray(x)) {
    // In Gesprächen steht vorne, wer redet.
    return x.length === 2 && typeof x[0] === 'string' && typeof x[1] === 'string' && x[0] === x[0].toLowerCase() && !x[0].includes(' ')
      ? [[pfad, x[1]]]
      : x.flatMap((y, i) => saetze(y, `${pfad}[${i}]`));
  }
  if (x && typeof x === 'object') {
    return Object.entries(x).flatMap(([k, y]) => (k === 'wer' || k === 'hinweis' ? [] : saetze(y, `${pfad}.${k}`)));
  }
  return [];
}

describe('Texte', () => {
  const dateien = import.meta.glob<object>('../daten/texte/*.json', { eager: true, import: 'default' });
  const nurSchrift = (pfad: string, text: string): void =>
    expect([...schriftform(text)].filter((z) => !(z in schrift.zeichen)), pfad).toEqual([]);

  it('in Sprechblasen haben höchstens drei Zeilen und nur Zeichen aus der Pixelschrift', () => {
    const blasen: [string, string][] = [];
    for (const [datei, inhalt] of Object.entries(dateien)) {
      if (datei.endsWith('allgemein.json')) continue;
      blasen.push(...saetze(inhalt, datei));
    }
    blasen.push(...saetze(ALLGEMEIN.ueberall, 'ueberall'));
    for (const [id, eintrag] of Object.entries(HINWEISE)) {
      if (typeof eintrag === 'string') continue;
      const { loesung, ...je } = eintrag as { loesung?: string };
      blasen.push(...saetze(je, `hinweise.${id}`));
      if (loesung) nurSchrift(`hinweise.${id}.loesung`, loesung.replace(/\{\w+\}/g, 'C D E F'));
    }
    expect(blasen.length).toBeGreaterThan(50);
    for (const [pfad, text] of blasen) {
      const { zeichen, zeilen } = WERTE.blase;
      const gebrochen = brich(text, zeichen);
      expect(gebrochen.length, `${pfad}: ${text}`).toBeLessThanOrEqual(zeilen);
      for (const z of gebrochen) expect(z.length, `${pfad}: ${z}`).toBeLessThanOrEqual(zeichen);
      nurSchrift(pfad, text);
    }
  });

  it('in Menü und Heft bestehen aus Zeichen der Pixelschrift', () => {
    for (const [pfad, text] of saetze(ALLGEMEIN, 'allgemein')) nurSchrift(pfad, text.replace('{raum}', ''));
  });
});

describe('Geräusche', () => {
  const quellen = import.meta.glob<string>('../src/{welt,raeume}/*.ts', { eager: true, query: '?raw', import: 'default' });

  it('die ein Raum nennt, gibt es', () => {
    const namen = Object.values(quellen).flatMap((q) => [...q.matchAll(/klang\('([^']+)'/g)].map((m) => m[1]));
    expect(namen.length).toBeGreaterThan(10);
    for (const name of namen) expect(geraeusche, name).toHaveProperty([name]);
  });
});
