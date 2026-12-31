import { describe, expect, it } from 'vitest';
import { BUCHSTABEN, paarVon, toeneVon } from '../src/welt/melodien';
import type { Stand } from '../src/welt/stand';
import type { Paar, Wer, Zauber } from '../src/welt/typen';
import { Testspieler } from './Testspieler';
import * as G from './garten-wege';

/** Jedes Ziel gibt auf jede Melodie genau eine Antwort, und die Krähen halten nie still. */

const ZAUBER: Zauber[] = ['auf', 'zu', 'hell', 'finster', 'leicht', 'schwer', 'hart', 'weich', 'laut', 'leise'];
const PAARE: Paar[] = ['auf', 'hell', 'leicht', 'hart', 'laut'];
const WOERTER = ['CAFE', 'DACH', 'CHEF', 'HAHA', 'AFFE', 'GAGA', 'CDEF', 'CCCC'];

type Lage = { name: string; wer: Wer; mach: () => Testspieler };

function lage(name: string, wer: Wer, stand: Stand, danach: (s: Testspieler) => void = () => {}): Lage {
  return {
    name,
    wer,
    mach: () => {
      const s = G.mit(wer, stand, (st) => (st.heft.gelernt = [...PAARE]));
      danach(s);
      return s;
    },
  };
}

/** Die Stände unterwegs, einmal durchgespielt */
function lagen(): Lage[] {
  const liste: Lage[] = [];
  const b = new Testspieler('brownie');
  b.bisZumHeft();
  b.brownieBisZumGarten();
  G.zumVogelhaus(b);
  liste.push(lage('Brownie, Flügel an Flügel', 'brownie', b.gespeichert!));
  liste.push(lage('Brownie, Flügel an Flügel, beim Vogelhaus', 'brownie', b.gespeichert!, (s) => s.geh(96)));
  G.machPlatz(b);
  liste.push(lage('Brownie, Platz', 'brownie', b.gespeichert!));
  liste.push(lage('Brownie, Platz, unterm Brett', 'brownie', b.gespeichert!, (s) => s.geh(96)));
  G.ersterFlug(b);
  liste.push(
    lage('Brownie im Vogelhaus', 'brownie', b.gespeichert!, (s) => {
      s.geh(96);
      s.waehle('selbst');
      s.pfeife('leicht');
    }),
  );
  G.ziehen(b);
  liste.push(lage('Brownie, Krähen im Schnee', 'brownie', b.gespeichert!));
  G.zumLachen(b);
  liste.push(lage('Brownie, mit dem G', 'brownie', b.gespeichert!));

  const m = new Testspieler('muffin');
  G.muffinBisKapitel2(m);
  m.stupse('spalt');
  liste.push(lage('Muffin, Flocken weich', 'muffin', m.gespeichert!));
  G.lerneHart(m);
  G.frierFlocken(m);
  liste.push(lage('Muffin, Flocken hart, unten', 'muffin', m.gespeichert!));
  const obenAuf = (s: Testspieler): void => {
    s.geh(150);
    s.geh(150);
    G.hinauf(s);
  };
  liste.push(lage('Muffin, oben auf den Flocken', 'muffin', m.gespeichert!, obenAuf));
  G.hinauf(m);
  G.eisWeich(m);
  liste.push(lage('Muffin, Eis weich', 'muffin', m.gespeichert!));
  G.holH(m);
  liste.push(lage('Muffin, mit dem H', 'muffin', m.gespeichert!));
  return liste;
}

const ALLE = lagen();

/** Das Vorzimmer nach den zwei Treffen, da gelten andere Antworten als vorher. */
function lagenBeiDerUhr(): Lage[] {
  const b = new Testspieler('brownie');
  G.brownieKapitel1(b);
  const m = new Testspieler('muffin');
  G.muffinBisKapitel2(m);
  const liste = [lage('Brownie nach dem ersten Treffen', 'brownie', b.gespeichert!), lage('Muffin nach dem ersten Treffen', 'muffin', m.gespeichert!)];
  G.muffinGarten(m);
  const zweites = G.mit('brownie', b.gespeichert!, (st) => st.geloest.push('stab-a'));
  zweites.stupse('uhr');
  liste.push(lage('Brownie nach dem zweiten Treffen', 'brownie', zweites.gespeichert!), lage('Muffin nach dem zweiten Treffen', 'muffin', m.gespeichert!));
  return liste;
}

/** Die Ziele, an die man aus dieser Lage herankommt. Im Vogelhaus steht man fest. */
const ziele = (s: Testspieler): string[] => {
  const [links, rechts] = s.welt.grenzen();
  return (links === rechts ? s.welt.zieleNahe() : s.welt.alleZiele()).map((z) => z.id);
};

/** Hin zum Ziel. Kommt unterwegs ein Gespräch dazwischen, geht man danach weiter. */
function hin(s: Testspieler, ziel: string): void {
  try {
    s.waehle(ziel);
  } catch {
    s.waehle(ziel);
  }
}

/** So viele Töne, wie gerade in der Uhr hängen: Manche Melodie kann man noch gar nicht pfeifen. */
const pfeifbar = (s: Testspieler): Zauber[] => ZAUBER.filter((z) => toeneVon(s.welt.melodien, z).every((t) => s.welt.hatTon(t)));

const stand = (s: Testspieler): string => JSON.stringify([s.welt.stand.geloest, s.welt.stand.merker, s.welt.raum.id]);

describe('Jedes Ziel, jede Melodie', () => {
  for (const l of [...ALLE, ...lagenBeiDerUhr()]) {
    it(`${l.name}: antwortet genau einmal`, () => {
      for (const ziel of ziele(l.mach())) {
        for (const zauber of pfeifbar(l.mach())) {
          const s = l.mach();
          hin(s, ziel);
          const ab = s.gesagt.length;
          const vorher = stand(s);
          const flug = [...s.welt.fluechtig].join();
          const ereignisse = s.ereignisse.length;
          s.tippe(toeneVon(s.welt.melodien, zauber));
          s.warte(0.2);
          const neu = s.gesagt.slice(ab);
          const wo = `${ziel} / ${zauber}: ${neu.join(' | ')}`;
          // Im Vorzimmer antwortet manches ohne Worte: Die Kellertür geht einfach zu.
          const stumm = s.welt.raum.id === 'vorzimmer' && s.ereignisse.slice(ereignisse).some((e) => e.art === 'klang');
          if (!stumm) expect(neu.length, wo).toBeGreaterThanOrEqual(1);
          // Ohne Szene ist es genau ein Spruch.
          if (!stumm && vorher === stand(s) && flug === [...s.welt.fluechtig].join()) expect(neu.length, wo).toBe(1);
        }
      }
    });

    it(`${l.name}: auf jedes Wort und das K kommt ein Spruch`, () => {
      for (const ziel of ziele(l.mach())) {
        for (const wort of [...WOERTER, 'K']) {
          const s = l.mach();
          // Alle Töne, damit man jedes Wort pfeifen kann.
          s.welt.hatTon = () => true;
          hin(s, ziel);
          const ab = s.gesagt.length;
          if (wort === 'K') s.tu({ buchstabe: 'K' });
          else s.tippe([...wort].map((b) => BUCHSTABEN.indexOf(b)));
          s.warte(0.2);
          expect(s.gesagt.length, `${ziel} / ${wort}`).toBeGreaterThan(ab);
        }
      }
    });

    it(`${l.name}: auf jedes Stupsen kommt etwas`, () => {
      for (const ziel of ziele(l.mach())) {
        // Ohne freies Brett über sich gibt es an ihr selbst nichts zu stupsen.
        if (ziel === 'selbst') continue;
        const s = l.mach();
        hin(s, ziel);
        const ab = s.gesagt.length;
        const vorher = stand(s);
        s.stupse(ziel);
        // Keller und Stiege bauen andere: Gibt es sie noch nicht, meldet sich der Anschluss.
        expect(s.gesagt.length > ab || vorher !== stand(s) || s.ereignisse.some((e) => e.art === 'anschluss'), ziel).toBe(true);
      }
    });
  }
});

/** Alle Lagen, in die man mit irgendeiner Tat kommt: Von jeder aus muss es noch bis zum Treffen gehen. */
function sucheSackgassen(wer: Wer, start: Stand, geschafft: (stand: Stand) => boolean, orte: ((s: Testspieler) => void)[]) {
  const schluessel = (st: Stand): string => JSON.stringify([st.raum, st.von, [...st.geloest].sort(), [...st.merker].sort(), [...st.heft.gelernt].sort()]);
  const mach = (st: Stand): Testspieler => G.mit(wer, st);

  /** Alles, was man in dieser Lage tun kann, am Boden und von oben aus */
  function taten(st: Stand): ((s: Testspieler) => void)[] {
    const liste: ((s: Testspieler) => void)[] = [(s) => s.geh(-100), (s) => s.geh(1000), ...orte];
    const hier = mach(st);
    for (const q of hier.welt.raum.summen?.(hier.welt) ?? []) if (!hier.welt.kann(q.paar)) liste.push((s) => s.lerne(q.paar));
    for (const vorher of [undefined, ...orte]) {
      const s = mach(st);
      vorher?.(s);
      const pfeifen = pfeifbar(s).filter((z) => s.welt.kann(paarVon(z)));
      for (const id of ziele(s)) {
        const bei = (tat: (t: Testspieler) => void) => (t: Testspieler) => {
          vorher?.(t);
          try {
            hin(t, id);
          } catch {
            // Von hier aus nicht zu erreichen
            return;
          }
          tat(t);
        };
        liste.push(
          bei((t) => {
            t.tu({ stupsen: true });
            t.fertig();
          }),
        );
        for (const z of pfeifen) liste.push(bei((t) => t.tippe(toeneVon(t.welt.melodien, z))));
      }
    }
    return liste;
  }

  const lagen = new Map<string, Stand>([[schluessel(start), start]]);
  const vorgaenger = new Map<string, Set<string>>();
  const fertig = new Set<string>();
  const offen = [schluessel(start)];
  while (offen.length) {
    const von = offen.pop()!;
    const st = lagen.get(von)!;
    for (const tat of taten(st)) {
      const s = mach(st);
      tat(s);
      const neu = s.gespeichert!;
      if (geschafft(neu)) {
        fertig.add(von);
        continue;
      }
      const nach = schluessel(neu);
      if (!vorgaenger.has(nach)) vorgaenger.set(nach, new Set());
      vorgaenger.get(nach)!.add(von);
      if (!lagen.has(nach)) {
        lagen.set(nach, neu);
        offen.push(nach);
      }
    }
    expect(lagen.size, 'Die Suche läuft davon.').toBeLessThan(600);
  }
  const kommtAn = [...fertig];
  for (let i = 0; i < kommtAn.length; i++) {
    for (const davor of vorgaenger.get(kommtAn[i]) ?? []) {
      if (!fertig.has(davor)) {
        fertig.add(davor);
        kommtAn.push(davor);
      }
    }
  }
  return { lagen: lagen.size, haengt: [...lagen.keys()].filter((l) => !fertig.has(l)) };
}

describe('Keine Sackgasse', () => {
  it('Brownie kommt aus jeder Lage noch bis zum ersten Treffen', () => {
    const s = new Testspieler('brownie');
    s.bisZumHeft();
    s.brownieBisZumGarten();
    const hinauf = (t: Testspieler): void => {
      if (t.welt.raum.id !== 'garten' || !t.welt.gemerkt('hinausgeworfen') || t.welt.geloest('kraehen-im-schnee')) return;
      t.geh(96);
      t.waehle('selbst');
      t.pfeife('leicht');
    };
    // Sie selbst ist überall, darum auch einmal unterm Vogelhaus probieren.
    const unterm = (t: Testspieler): void => {
      if (t.welt.raum.id !== 'garten') return;
      t.geh(96);
      t.geh(96);
    };
    const { lagen, haengt } = sucheSackgassen('brownie', s.gespeichert!, (st) => st.geloest.includes('treffen-1'), [unterm, hinauf]);
    expect(lagen).toBeGreaterThan(8);
    expect(haengt).toEqual([]);
  }, 240_000);

  it('Muffin kommt aus jeder Lage noch bis zum zweiten Treffen', () => {
    const s = new Testspieler('muffin');
    G.muffinBisKapitel2(s);
    // Zweimal nach links: Ein Gespräch kann dazwischenkommen.
    const hinauf = (t: Testspieler): void => {
      if (t.welt.raum.id !== 'garten' || !t.welt.geloest('flocken-hart')) return;
      for (const x of [150, 150, 356, 356]) t.geh(x);
    };
    const { lagen, haengt } = sucheSackgassen('muffin', s.gespeichert!, (st) => st.geloest.includes('treffen-2'), [hinauf]);
    expect(lagen).toBeGreaterThan(8);
    expect(haengt).toEqual([]);
  }, 240_000);
});

/** Schaut bei jedem Spruch nach, ob sich jede Krähe noch bewegt. */
class Zuschauer extends Testspieler {
  starr: string[] = [];
  gesehen = 0;

  private schau(): void {
    const bilder: Set<string>[] = [new Set(), new Set(), new Set()];
    for (let i = 0; i < 60 * 4; i++) {
      this.tu();
      for (const [n, menge] of bilder.entries()) {
        const d = this.welt.ding(`kraehe${n + 1}`)!;
        menge.add(`${d.zustand}:${d.x}:${d.y}`);
      }
    }
    this.gesehen++;
    for (const [n, menge] of bilder.entries()) if (menge.size < 2) this.starr.push(`kraehe${n + 1} bei „${this.welt.blase?.text ?? ''}“`);
  }

  override fertig(): void {
    for (let i = 0; i < 60 * 120; i++) {
      if (this.welt.wartetAufWeiter) {
        if (this.welt.raum.id === 'garten') this.schau();
        this.tu({ weiter: true });
      } else if (this.welt.laeuftSzene) this.tu();
      else {
        return;
      }
    }
    throw new Error('Die Szene hört nicht auf.');
  }
}

describe('Die Krähen sind nie starr', () => {
  it('nicht beim Sitzen, Anstehen und auch nicht mitten im Gespräch', () => {
    const s = new Zuschauer('brownie');
    s.bisZumHeft();
    s.brownieBisZumGarten();
    G.zumVogelhaus(s);
    G.machPlatz(s);
    G.ersterFlug(s);
    G.ziehen(s);
    G.zumLachen(s);
    expect(s.gesehen).toBeGreaterThan(15);
    expect(s.starr).toEqual([]);
  });

  for (const l of ALLE) {
    it(`${l.name}`, () => {
      const s = l.mach();
      const bilder: Set<string>[] = [new Set(), new Set(), new Set()];
      for (let i = 0; i < 60 * 4; i++) {
        s.tu();
        for (const [n, menge] of bilder.entries()) {
          const d = s.welt.ding(`kraehe${n + 1}`)!;
          menge.add(`${d.zustand}:${d.x}:${d.y}`);
        }
      }
      for (const menge of bilder) expect(menge.size).toBeGreaterThan(1);
    });
  }
});

describe('Die wackligen Stellen', () => {
  const s = (name: string): Testspieler => ALLE.find((l) => l.name === name)!.mach();

  it('HELL auf die Krähen im Schnee lässt daneben einen Spatz prusten', () => {
    const b = s('Brownie, Krähen im Schnee');
    b.waehle('kraehen');
    b.pfeife('hell');
    expect(b.welt.ding('spatz')!.zustand).toBe('lacht');
    expect(Math.abs(b.welt.ding('spatz')!.x - b.welt.ding('kraehe1')!.x)).toBeLessThanOrEqual(48);
    expect(b.gesagt.at(-1)).toBe('ICH LACH NICHT. UND DIE DORT AUCH NICHT.');
  });

  it('LEICHT und SCHWER meinen unterm Brett sie selbst', () => {
    const b = s('Brownie, Platz, unterm Brett');
    expect(b.welt.ziel?.id).toBe('selbst');
    b.pfeife('schwer');
    expect(b.welt.fuss('brownie')).toBeGreaterThan(146);
    expect(b.gesagt.at(-1)).toBe('UFF! SO KOMM ICH NIE HINAUF!');
  });

  it('HART gilt für alle Flocken auf einmal', () => {
    const m = s('Muffin, Flocken hart, unten');
    expect(m.welt.ding('flocken')!.zustand).toBe('hart');
    expect(ziele(m)).not.toContain('flocke');
  });

  it('Wer oben steht und geht, wird hinausgeworfen', () => {
    const b = s('Brownie im Vogelhaus');
    expect(b.welt.fuss('brownie')).toBeLessThan(120);
    b.geh(300);
    expect(b.gesagt.at(-1)).toBe('NOCH EINMAL!');
    expect(b.welt.fuss('brownie')).toBe(146);
  });
});
