import { describe, expect, it } from 'vitest';
import HINWEISE from '../daten/hinweise.json';
import T from '../daten/texte/dachboden.json';
import WERTE from '../daten/werte.json';
import { BUCHSTABEN, toeneVon } from '../src/welt/melodien';
import type { Stand } from '../src/welt/stand';
import type { Wer, Zauber } from '../src/welt/typen';
import { Testspieler } from './Testspieler';
import { aufDemDachboden, dachbodenKapitel, DREI, handgriff, reihenfolgen, vorDemDachboden, WORT } from './wege-schluss';

const ZAUBER: Zauber[] = ['auf', 'zu', 'hell', 'finster', 'leicht', 'schwer', 'hart', 'weich', 'laut', 'leise'];
const FIGUREN: Wer[] = ['muffin', 'brownie'];

/** Ein neuer Spieler mit dem Stand von gerade eben */
const zweiter = (s: Testspieler): Testspieler => {
  const neu = new Testspieler(s.wer, 1, structuredClone(s.gespeichert ?? s.welt.stand) as Stand);
  neu.fertig();
  return neu;
};

/** Was nach den vier Tönen gesagt wird, bis zum ersten Weiter */
function antwort(s: Testspieler, zauber: Zauber): string[] {
  const ab = s.gesagt.length;
  for (const ton of toeneVon(s.welt.melodien, zauber)) s.tu({ ton });
  for (let i = 0; i < 60 * 5 && s.gesagt.length === ab; i++) s.tu();
  if (!s.welt.wartetAufWeiter) for (let i = 0; i < 20; i++) s.tu();
  return s.gesagt.slice(ab);
}

/** Alles, was die Dinge von derselben Stelle aus je zeigen (Wackeln und Blinzeln eingeschlossen) */
function bild(s: Testspieler, von: number): string {
  // Immer von derselben Seite herkommen, damit auch die Blickrichtung stimmt.
  s.geh(von + 40);
  s.geh(von);
  const gesehen = new Set<string>();
  for (let i = 0; i < 2000; i++) {
    s.tu();
    if (s.welt.wartetAufWeiter) s.tu({ weiter: true });
    for (const d of s.welt.dinge()) {
      if (d.name === 'zzz') continue;
      // Was getragen wird, steht dort, wo die Figur gerade steht.
      const x = d.zustand === 'getragen' ? d.x - s.welt.figur.x : d.x;
      gesehen.add(`${d.name} ${d.zustand} ${Math.round(x)} ${Math.round(d.y)}`);
    }
  }
  return [...gesehen].sort().join('\n');
}

/** Die Stände auf dem Weg durchs Kapitel: am Anfang, nach jedem Handgriff, nach dem Wort */
function stufen(wer: Wer): { name: string; s: () => Testspieler }[] {
  const bis = (n: number, wort: boolean) => () => {
    const s = aufDemDachboden(wer);
    for (const griff of DREI[wer].slice(0, n)) handgriff(s, griff);
    if (wort) {
      s.tippe(WORT[wer]);
      s.warte(20);
    }
    return s;
  };
  return [
    { name: 'am Anfang', s: bis(0, false) },
    { name: 'nach einem Handgriff', s: bis(1, false) },
    { name: 'nach zwei Handgriffen', s: bis(2, false) },
    { name: 'vor dem Wort', s: bis(3, false) },
    { name: 'wenn er schläft', s: bis(3, true) },
  ];
}

describe('Dachboden: die Lösung', () => {
  for (const wer of FIGUREN) {
    it(`${wer} kommt in jeder Reihenfolge zum hohen C`, () => {
      for (const reihenfolge of reihenfolgen(DREI[wer])) {
        const s = aufDemDachboden(wer);
        dachbodenKapitel(s, reihenfolge);
        expect(s.welt.geloest('bilch'), JSON.stringify(reihenfolge)).toBe(true);
        expect(s.welt.geloest('stab-c2')).toBe(true);
      }
    });

    it(`${wer} geht mit jeder Saat`, () => {
      for (let saat = 2; saat < 30; saat++) {
        const s = aufDemDachboden(wer, saat);
        dachbodenKapitel(s);
        expect(s.welt.geloest('stab-c2'), `Saat ${saat}`).toBe(true);
      }
    });
  }

  it('Muffin gibt seinen Hut her, Brownie übernimmt die Laterne', () => {
    const muffin = aufDemDachboden('muffin');
    dachbodenKapitel(muffin);
    expect(muffin.welt.gemerkt('hut-ab')).toBe(true);
    expect(muffin.gesagt).toContain(T.dach.schlaf[0][1]);
    const brownie = aufDemDachboden('brownie');
    dachbodenKapitel(brownie);
    expect(brownie.welt.gemerkt('laterne-genommen')).toBe(true);
    expect(brownie.welt.ding('laterne')!.zustand).toBe('getragen');
  });

  it('DACH und CHEF wirken am ganzen Dachboden, egal was ausgesucht ist', () => {
    for (const wer of FIGUREN) {
      for (const x of [30, 150, 330, 460]) {
        const s = aufDemDachboden(wer);
        for (const griff of DREI[wer]) handgriff(s, griff);
        s.geh(x);
        s.tippe(WORT[wer]);
        expect(s.welt.geloest('bilch'), `${wer} bei ${x}`).toBe(true);
      }
    }
  });

  it('zu früh gerufen ändert sich nichts', () => {
    for (const wer of FIGUREN) {
      const s = aufDemDachboden(wer);
      handgriff(s, DREI[wer][0]);
      const vorher = JSON.stringify(s.welt.stand.geloest);
      s.tippe(WORT[wer]);
      expect(JSON.stringify(s.welt.stand.geloest)).toBe(vorher);
    }
  });
});

describe('Dachboden: die Sterne', () => {
  for (const wer of FIGUREN) {
    // Bei Muffin unter dem kleinen Dach, bei Brownie in der Luke
    const sterne = wer === 'muffin' ? 'sterne' : 'sterne-luke';
    it(`${wer} sieht sie stumm blinken und verschwinden, und vorher geht es nicht hinaus`, () => {
      const s = aufDemDachboden(wer);
      dachbodenKapitel(s);
      expect(s.welt.gemerkt('sterne-weg')).toBe(false);
      expect(s.welt.musik()).toBeNull();
      const gesagt = s.gesagt.length;
      const bilder = new Set<string>();
      for (let i = 0; i < 60 * 3; i++) {
        s.tu();
        bilder.add(s.welt.ding(sterne)!.zustand!);
      }
      expect(bilder.size).toBeGreaterThan(5);
      s.geh(0);
      expect(s.ereignisse.some((e) => e.art === 'anschluss' && e.raum === 'stiege')).toBe(false);
      s.warte(20);
      expect(s.welt.gemerkt('sterne-weg')).toBe(true);
      // Unter dem Dach sind sie dann fort, in der Luke bleiben ein paar gewöhnliche.
      expect(s.welt.ding(sterne)?.zustand).toBe(wer === 'muffin' ? undefined : 'danach');
      // Dazu fällt kein Wort.
      expect(s.gesagt.length).toBe(gesagt);
      expect(s.welt.musik()).toBe(`dachboden-${wer}-schlaeft`);
      s.geh(0);
      expect(s.welt.raum.id === 'stiege' || s.ereignisse.some((e) => e.art === 'anschluss' && e.raum === 'stiege')).toBe(true);
    });

    it(`${wer}: Wer mitten in den Sternen neu lädt, sieht sie noch einmal`, () => {
      const s = aufDemDachboden(wer);
      dachbodenKapitel(s);
      s.warte(3);
      s.neuLaden();
      expect(s.welt.gemerkt('sterne-weg')).toBe(false);
      expect(s.welt.ding(sterne)!.zustand).toBe('0');
      s.warte(20);
      expect(s.welt.gemerkt('sterne-weg')).toBe(true);
    });
  }
});

describe('Dachboden: jedes Ziel antwortet', () => {
  for (const wer of FIGUREN) {
    for (const stufe of stufen(wer)) {
      it(`${wer}, ${stufe.name}: auf jede Melodie genau eine Antwort`, () => {
        const von = stufe.s();
        const ziele = von.welt.alleZiele().map((z) => z.id);
        expect(ziele.length).toBeGreaterThan(1);
        for (const ziel of ziele) {
          for (const zauber of ZAUBER) {
            const s = zweiter(von);
            s.waehle(ziel);
            expect(antwort(s, zauber), `${ziel} ${zauber}`).toHaveLength(1);
          }
        }
      });

      it(`${wer}, ${stufe.name}: Stupsen geht bei allem`, () => {
        const von = stufe.s();
        for (const ziel of von.welt.alleZiele().map((z) => z.id)) {
          if (ziel === 'selbst') continue;
          const s = zweiter(von);
          s.waehle(ziel);
          const ab = s.ereignisse.length;
          s.tu({ stupsen: true });
          s.fertig();
          expect(s.ereignisse.slice(ab).some((e) => e.art === 'sagt' || e.art === 'klang'), ziel).toBe(true);
        }
      });
    }
  }
});

describe('Dachboden: keine Sackgasse', () => {
  for (const wer of FIGUREN) {
    it(`${wer}: Nach wildem Pfeifen und Stupsen geht die Lösung noch`, () => {
      let wurf = 12345;
      const los = (n: number): number => {
        wurf = (wurf * 1103515245 + 12345) % 2147483648;
        return Math.floor((wurf / 2147483648) * n);
      };
      for (let runde = 0; runde < 12; runde++) {
        const s = aufDemDachboden(wer);
        for (let i = 0; i < 25; i++) {
          const ziele = s.welt.alleZiele();
          const ziel = ziele[los(ziele.length)];
          if (ziel.id === 'tuer') continue;
          s.waehle(ziel.id);
          if (los(4) === 0) {
            s.tu({ stupsen: true });
            s.fertig();
          } else s.pfeife(ZAUBER[los(ZAUBER.length)]);
          if (s.welt.geloest('bilch')) break;
        }
        if (!s.welt.geloest('bilch')) {
          for (const griff of DREI[wer]) if (!s.welt.geloest('bilch')) handgriff(s, griff);
          s.tippe(WORT[wer]);
        }
        expect(s.welt.geloest('stab-c2'), `Runde ${runde}`).toBe(true);
      }
    });

    it(`${wer}: Neuladen nach jedem gelösten Rätsel führt zum selben Bild`, () => {
      const s = aufDemDachboden(wer);
      for (const schritt of [...DREI[wer].map((g) => () => handgriff(s, g)), () => (s.tippe(WORT[wer]), s.warte(20))]) {
        schritt();
        const neu = zweiter(s);
        const stand = JSON.stringify(s.welt.stand);
        expect(JSON.stringify(neu.welt.stand)).toBe(stand);
        expect(bild(neu, 150)).toBe(bild(s, 150));
      }
    });
  }
});

describe('Dachboden: die Hinweise', () => {
  const hinweise = HINWEISE as unknown as Record<string, Record<string, string[] | string>>;
  const toene = (s: Testspieler, z: Zauber): string => toeneVon(s.welt.melodien, z).map((t) => BUCHSTABEN[t]).join(' ');

  function beide(s: Testspieler, id: string): void {
    expect(s.welt.hinweise.aktuell()?.id).toBe(id);
    const saetze = hinweise[id][s.wer] as string[];
    for (const satz of saetze) {
      s.warte(WERTE.hinweise.sekunden + 4);
      expect(s.gesagt, id).toContain(satz);
    }
    const loesung = s.welt.hinweise.loesung()!;
    expect(loesung, id).toBeTruthy();
    expect(loesung).not.toMatch(/[{}]/);
  }

  it('Muffin: je offenem Handgriff, in fester Reihenfolge', () => {
    const s = aufDemDachboden('muffin');
    beide(s, 'dach-laterne');
    expect(s.welt.hinweise.loesung()).toContain(toene(s, 'finster'));
    handgriff(s, DREI.muffin[0]);
    beide(s, 'dach-luke');
    handgriff(s, DREI.muffin[1]);
    beide(s, 'dach-nest');
    expect(s.welt.hinweise.loesung()).toContain(toene(s, 'weich'));
    handgriff(s, DREI.muffin[2]);
    beide(s, 'dach');
  });

  it('Brownie: erst die drei Melodien, dann das Wort', () => {
    const s = aufDemDachboden('brownie');
    beide(s, 'bilch-drei');
    handgriff(s, DREI.brownie[0]);
    handgriff(s, DREI.brownie[1]);
    beide(s, 'bilch-drei');
    handgriff(s, DREI.brownie[2]);
    beide(s, 'chef');
  });

  it('nach dem Dachboden ist als Nächstes die Uhr dran', () => {
    for (const wer of FIGUREN) {
      const s = aufDemDachboden(wer);
      dachbodenKapitel(s);
      s.warte(20);
      expect(s.welt.hinweise.aktuell()?.id).toBe('c2-in-die-uhr');
    }
  });

  it('der gesetzte Stand ist stimmig: davor ist nichts mehr offen', () => {
    for (const wer of FIGUREN) {
      const s = new Testspieler(wer, 1, vorDemDachboden(wer));
      // Ab 390 (die Tür oben) beginnt das Kapitel selbst.
      const offen = s.welt.raetselAlle().filter((r) => r.nr < 390 && (r.offen?.(s.welt) ?? true) && !r.fertig(s.welt));
      expect(offen.map((r) => r.id)).toEqual([]);
    }
  });
});

describe('Dachboden: was schon getan ist', () => {
  it('Muffin sagt etwas zur ausgelöschten Laterne und zur geschlossenen Luke', () => {
    const s = aufDemDachboden('muffin');
    for (const griff of DREI.muffin.slice(0, 2)) handgriff(s, griff);
    s.warte(8);
    s.stupse('laterne');
    expect(s.gesagt.at(-1)).toBe(T.stupsen.muffin.laterne_aus);
    s.warte(8);
    s.stupse('luke');
    expect(s.gesagt.at(-1)).toBe(T.stupsen.muffin.luke_zu);
    s.warte(8);
    expect(antwort(s, 'auf')).toEqual([T.pfeifen.muffin['luke.auf']]);
  });

  it('schläft der Bilch, redet er nicht mehr, auch nicht bei HELL auf die Laterne', () => {
    const s = aufDemDachboden('muffin');
    dachbodenKapitel(s);
    s.warte(20);
    s.waehle('laterne');
    expect(antwort(s, 'hell')).toEqual([T.zzz]);
  });
});

describe('Dachboden: die Tür oben auf der Stiege', () => {
  for (const wer of FIGUREN) {
    it(`${wer}: nach CAFE gibt es dazu Hinweise und die Lösung, bis man oben war`, () => {
      const stand = vorDemDachboden(wer);
      stand.raum = 'stiege';
      stand.von = 'vorzimmer';
      const s = new Testspieler(wer, stand.saat, stand);
      s.fertig();
      expect(s.welt.hinweise.aktuell()?.id).toBe('dachbodentuer');
      expect(s.welt.hinweise.loesung()).toBe(HINWEISE.dachbodentuer.loesung);
      s.warte(WERTE.hinweise.sekunden * 2 + 20);
      for (const satz of HINWEISE.dachbodentuer[wer]) expect(s.gesagt).toContain(satz);
      s.stupse('tuer');
      expect(s.welt.raum.id).toBe('dachboden');
      expect(s.welt.hinweise.aktuell()?.id).not.toBe('dachbodentuer');
    });
  }
});
