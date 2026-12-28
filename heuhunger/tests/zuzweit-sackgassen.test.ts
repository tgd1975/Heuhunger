import { describe, expect, test } from 'vitest';
import type { Wer } from '../src/welt/typen';
import type { Welt } from '../src/welt/Welt';
import { druecke, erkunde, hoehe, neueWelt, spalte, wuerfel } from './Erkunder';
import { loese, ort, PLAENE } from './Loeser';
import { Paar, Person, type Weg } from './Paar';
import { ladeZuZweit } from './zuzweit-level';

/** In Welt 1 zu zweit kommen die beiden nie zueinander. Umso wichtiger: Niemand darf die andere Figur aussperren. */

const LEVEL = Object.keys(PLAENE);
/** Bis zu dieser Spalte kommt jede Figur höchstens, wenn ihr niemand hilft. */
const ALLEIN_BIS: Record<string, Record<Wer, number>> = {
  'z1-1': { muffin: 41, brownie: 31 },
  'z1-2': { muffin: 34, brownie: 15 },
  'z1-3': { muffin: 38, brownie: 19 },
  'z1-4': { muffin: 48, brownie: 32 },
};

describe.each(LEVEL)('%s', { timeout: 120_000 }, (id) => {
  test.each(['muffin', 'brownie'] as const)('%s kommt allein nicht durch und nie auf den anderen Weg', (wer) => {
    let weit = 0;
    const { lagen } = erkunde(neueWelt(ladeZuZweit(id)), {
      wer,
      runden: 900,
      weite: (w) => Math.abs(ALLEIN_BIS[id][wer] - spalte(w, wer)) / 3,
      ohne: ['sinn'],
      pruefe: (w) => {
        weit = Math.max(weit, spalte(w, wer));
        const h = hoehe(w, wer);
        if (wer === 'muffin' ? h < 6 : h > 6.6) throw new Error(`${wer} ist auf dem falschen Weg: ${ort(w)}`);
      },
    });
    expect(weit).toBeLessThan(ALLEIN_BIS[id][wer]);
    // Bis zum Hindernis soll die Suche aber gekommen sein, sonst beweist sie nichts.
    expect(weit).toBeGreaterThan(ALLEIN_BIS[id][wer] - 3);
    expect(lagen.length).toBeGreaterThan(20);
  });

  test('nach wildem Tastendrücken geht es immer noch weiter', () => {
    PLAENE[id].forEach((_, abschnitt) => {
      const w = druecktWild(loese(neueWelt(ladeZuZweit(id)), abschnitt), 40, abschnitt + 3);
      if (!w.fertig) loese(w);
    });
  });
});

/** Beide drücken so lange irgendetwas. */
function druecktWild(w: Welt, sekunden: number, saat: number): Welt {
  const zufall = wuerfel(saat * 7919);
  const griffe = [['rechts'], ['links'], ['rechts', 'sprung'], ['links', 'sprung'], ['rechts', 'runter'], ['fressen'], ['hoch'], ['sinn'], []] as const;
  const haelt = { muffin: { griff: griffe[0] as readonly string[], noch: 0 }, brownie: { griff: griffe[0] as readonly string[], noch: 0 } };
  const eingabe = (wer: Wer) => {
    const frisch = haelt[wer].noch-- <= 0;
    if (frisch) haelt[wer] = { griff: griffe[Math.floor(zufall() * griffe.length)], noch: 3 + Math.floor(zufall() * 40) };
    return druecke([...haelt[wer].griff] as Parameters<typeof druecke>[0], frisch);
  };
  for (let i = 0; i < sekunden * 60 && !w.fertig; i++) {
    w.schritt({ muffin: eingabe('muffin'), brownie: eingabe('brownie') });
    w.ereignisse = [];
    for (const k of [...w.figuren, ...w.brocken.filter((b) => !b.weg)]) {
      const drin = k.x > 8 && k.x + k.b < w.karte.breite * 16 - 8 && k.y > -80 && k.y + k.h <= w.karte.hoehe * 16;
      if (!drin) throw new Error(`etwas verlässt das Level: ${ort(w)}`);
    }
  }
  return w;
}

// --- Gezielte Bosheiten ------------------------------------------------------------

type Wege = { muffin?: () => Weg; brownie?: () => Weg };

function boese(id: string, abschnitt: number, wege: (p: Paar, m: Person, b: Person) => Wege): Paar {
  const p = new Paar(ladeZuZweit(id));
  p.duldet = 99;
  Object.assign(p, { welt: loese(p.welt, abschnitt) });
  const { muffin, brownie } = wege(p, new Person(p, 'muffin'), new Person(p, 'brownie'));
  p.spiele({ muffin: muffin?.(), brownie: brownie?.() });
  return p;
}

const kohlrabi = (p: Paar) => p.welt.brocken.filter((b) => b.art === 'kohlrabi' && !b.weg);

test('z1-2 Muffin steht auf, bevor Brownie durch ist: Das Gitter geht zu, und er kann sich wieder hinsetzen', () => {
  const p = boese('z1-2', 0, (_, m, b) => ({
    *muffin() {
      yield* m.geh(12);
      yield* m.halte([], 1);
      yield* m.geh(8);
    },
    *brownie() {
      yield* b.geh(12);
    },
  }));
  p.halte([], ['rechts'], 2);
  expect(p.spalte('brownie')).toBeLessThan(15);
  loese(p.welt);
});

test('z1-2 Ist Brownie durch, rastet das Gitter ein und sperrt sie auch auf dem Rückweg nicht aus', () => {
  const p = boese('z1-2', 1, (_, m, b) => ({
    *muffin() {
      yield* m.geh(4);
    },
    *brownie() {
      yield* b.geh(20);
      yield* b.geh(6);
      yield* b.geh(20);
    },
  }));
  expect(p.an('a')).toBe(false);
  expect(p.spalte('brownie')).toBeGreaterThan(19);
});

test('z1-2 Frisst Muffin den Kohlrabi auf, liegt wieder einer im Kastl', () => {
  const p = boese('z1-2', 1, (p, m, b) => ({
    *muffin() {
      yield* m.bis(() => kohlrabi(p)[0].aufBoden && kohlrabi(p)[0].y > 140);
      yield* m.links('kohlrabi');
      yield* m.friss(2);
    },
    *brownie() {
      yield* b.geh(23);
      yield* b.halte(['hoch'], 0.3);
    },
  }));
  p.halte([], [], 2);
  expect(kohlrabi(p)).toHaveLength(1);
  expect(kohlrabi(p)[0].y).toBeLessThan(48);
  loese(p.welt);
});

test('z1-2 Ein bis ans Gitter geschobener Kohlrabi kommt nicht durch und ist kein Verlust', () => {
  const p = boese('z1-2', 1, (p, m, b) => ({
    *muffin() {
      yield* m.bis(() => kohlrabi(p)[0].aufBoden && kohlrabi(p)[0].y > 140);
      yield* m.links('kohlrabi');
      yield* m.halte(['rechts'], 9);
    },
    *brownie() {
      yield* b.geh(23);
      yield* b.halte(['hoch'], 0.3);
    },
  }));
  expect(kohlrabi(p)[0].x).toBeGreaterThan(32 * 16);
  expect(kohlrabi(p)[0].x).toBeLessThan(34 * 16);
  loese(p.welt);
});

test('z1-2 Muffin kehrt um und frisst den Kohlrabi von der Platte: Sein Gitter bleibt trotzdem offen', () => {
  const p = boese('z1-2', 2, (_, m) => ({
    *muffin() {
      yield* m.geh(31);
      yield* m.halte(['links'], 0.4);
      yield* m.friss(2);
      yield* m.geh(20);
      yield* m.geh(38, { springt: true });
    },
  }));
  expect(p.spalte('muffin')).toBeGreaterThan(37);
  loese(p.welt);
});

test('z1-3 Fällt Brownie ins Wasser, muss Muffin nur noch einmal schauen', () => {
  const p = boese('z1-3', 0, (p, m, b) => ({
    *muffin() {
      yield* m.geh(8);
      yield* m.geh(16, { mit: ['runter'] });
      yield* m.halte(['sinn'], 0.6);
    },
    *brownie() {
      yield* b.bis(() => p.welt.erwischt > 0, ['rechts']);
    },
  }));
  p.halte([], [], 12);
  expect(p.welt.sondiert).toBe(0);
  expect(p.spalte('brownie')).toBeLessThan(16);
  loese(p.welt);
});

test('z1-3 Muffin läuft bis ans Ende, Brownie geht zurück an den Anfang', () => {
  const p = boese('z1-3', 6, (_, m) => ({
    *muffin() {
      yield* m.geh(78);
    },
  }));
  Object.assign(p.figur('brownie'), { x: 5 * 16, y: 5 * 16 - 14 });
  loese(p.welt);
});

test('z1-3 Die Bretter über der Leckerli-Grube gehen nicht zu, während Brownie gerade hinunterfällt', () => {
  const p = new Paar(ladeZuZweit('z1-3'));
  const bretter = ['41,5', '42,5'];
  // Ein Haar unter der Kante, genau dann wäre die Zeit um.
  for (const b of bretter) p.welt.karte.eingebrochen.set(b, 0.001);
  Object.assign(p.figur('brownie'), { x: 42 * 16 - 13, y: 80.5 - 14, vy: 60 });
  p.halte([], [], 5);
  expect(p.figur('brownie').y).toBeGreaterThan(96);
  expect([...p.welt.karte.eingebrochen.keys()]).toEqual(bretter);
});

test('z1-4 Muffin ist schon durch und hat den Kohlrabi gefressen: Brownie kommt trotzdem nach', { timeout: 30_000 }, () => {
  const p = boese('z1-4', 1, (p, m, b) => ({
    *muffin() {
      yield* m.bis(() => kohlrabi(p)[0].aufBoden && kohlrabi(p)[0].y > 140);
      yield* m.links('kohlrabi');
      yield* m.bis(() => p.an('a'), ['rechts']);
      yield* m.spring('rechts');
      yield* m.geh(51);
      yield* m.geh(45);
      yield* m.halte(['links'], 0.4);
      yield* m.friss(2);
      yield* m.geh(51);
    },
    *brownie() {
      yield* b.geh(37, { springt: true });
      yield* b.halte(['hoch'], 0.3);
      yield* b.geh(20, { springt: true });
    },
  }));
  expect(p.an('a')).toBe(false);
  loese(p.welt);
});
