import { expect, test } from 'vitest';
import type { Leveldaten } from '../src/welt/typen';
import { Gaertner, type Weg } from './Gaertner';
import { ladeLevel, Spieler } from './Spieler';

const beet = (pflanzen: string): Leveldaten => ({
  id: 'beet', welt: 'garten', figuren: ['brownie', 'muffin'], mut: 20, zeit: 30,
  karte: ['#'.padEnd(29, '.') + '#', `#HB.M.${pflanzen}`.padEnd(29, '.') + '#', '#'.repeat(30)],
});

test('Gänseblümchen und Löwenzahn bringen Punkte', () => {
  const s = new Spieler(beet('*.*.l'));
  s.geh(12, { mit: ['fressen'] });
  expect(s.welt.punkte).toBe(5);
});

test('Drei Mal Klee macht kugelrund und langsam', () => {
  const s = new Spieler(beet('kkkk'));
  s.geh(8.5, { mit: ['fressen'] });
  expect(s.gemeldet).toContain('kugelrund:brownie');
  expect(s.welt.hole('brownie')!.rund).toBeGreaterThan(0);
});

test('Lorbeer kostet die halbe Ernte', () => {
  const s = new Spieler(beet('l.l...X'));
  s.duldet = 1;
  s.bis((w) => w.erwischt > 0, ['rechts', 'fressen']);
  expect(s.welt.punkte).toBe(3);
  expect(s.gemeldet).toContain('bauchweh:brownie');
});

test('Brownie riecht den Lorbeer vorher', () => {
  const s = new Spieler(beet('k.X.k'));
  s.sinn();
  expect(s.welt.gerochen.map((g) => g.art)).toEqual(['gift']);
});

test.each(['wiese', 'kleehang', 'lorbeerhecke', 'gemuesebeet'])('%s endet nach der Zeit', (id) => {
  const s = new Spieler(id);
  s.duldet = 99;
  s.warte(s.welt.level.zeit! + 1);
  expect(s.welt.fertig).toBe(true);
});

/** Brownie nimmt alles Hohe, der Kohlrabi dient als Stufe, der Hebel baut den Steg. */
function* browniesWeg(s: Gaertner): Weg {
  const kohlrabi = s.welt.brocken[0];
  yield* s.maeht(12);
  yield* s.maeht(28, { springt: true });
  yield* s.maeht(39.8);
  yield* s.machtMaennchen();
  yield* s.steigtAuf(kohlrabi);
  yield* s.springt();
  yield* s.maeht(37.5);
  yield* s.maeht(44);
  yield* s.springt();
  yield* s.maeht(46);
  yield* s.maeht(42);
  yield* s.maeht(48);
  yield* s.maeht(62, { springt: true });
  yield* s.machtMaennchen();
  for (;;) {
    yield* s.maeht(64);
    yield* s.springt('rechts');
    yield* s.springt('rechts');
    yield* s.maeht(77);
    yield* s.maeht(66);
    yield* s.maeht(73);
    yield* s.maeht(55, { springt: true });
  }
}

/** Muffin kriecht unter das erste Hochbeet und bleibt dort. */
function* muffinsWeg(s: Gaertner): Weg {
  yield* s.maeht(13);
  yield* s.maeht(19, { mit: ['runter'] });
  for (;;) {
    yield* s.maeht(26);
    yield* s.ruht();
    yield* s.maeht(18);
    yield* s.ruht();
  }
}

/** Nur eine Figur, die hin und her läuft und über alles springt, was im Weg ist. */
function* hinUndHer(s: Gaertner): Weg {
  for (;;) {
    yield* s.maeht(77, { springt: true });
    yield* s.maeht(2, { springt: true });
  }
}

function* nichts(): Weg {}

test('gemuesebeet: Zu zweit gibt es viel mehr als allein', () => {
  const zwei = new Gaertner('gemuesebeet');
  zwei.spieleZuZweit({ brownie: browniesWeg(zwei), muffin: muffinsWeg(zwei) });
  const eine = new Gaertner('gemuesebeet');
  eine.duldet = 99;
  eine.spieleZuZweit({ brownie: hinUndHer(eine), muffin: nichts() });
  expect(zwei.welt.punkte).toBeGreaterThan(400);
  expect(eine.welt.punkte).toBeGreaterThan(200);
  expect(zwei.welt.punkte).toBeGreaterThan(eine.welt.punkte * 1.3);
});

/** Gleich nach rechts zum Hebel, Muffin holt sich den Klee unter dem zweiten Hochbeet. */
function* rechtsherum(s: Gaertner): Weg {
  yield* s.maeht(12);
  yield* s.maeht(62, { springt: true });
  yield* s.machtMaennchen();
  for (;;) {
    yield* s.maeht(64, { springt: true });
    yield* s.springt('rechts');
    yield* s.springt('rechts');
    yield* s.maeht(77, { springt: true });
    yield* s.maeht(71);
    yield* s.maeht(66);
    yield* s.maeht(73);
    yield* s.maeht(55, { springt: true });
    yield* s.maeht(31);
  }
}

/** Muffin wartet unter dem ersten Hochbeet, bis der Vogel vorbei ist, und läuft dann hinüber unter das zweite. */
function* unterBeideBeete(s: Gaertner): Weg {
  yield* s.maeht(13);
  yield* s.maeht(18, { mit: ['runter'] });
  yield* s.maeht(26);
  const { gefahren } = s.welt;
  while (gefahren.phase !== 'ruhe' || gefahren.fortschritt > 0.2) yield* s.ruht();
  yield* s.maeht(31, { mit: ['runter'] });
  yield* s.maeht(53);
  yield* s.maeht(58, { mit: ['runter'] });
  for (;;) {
    yield* s.maeht(61);
    yield* s.ruht();
    yield* s.maeht(58);
    yield* s.ruht();
  }
}

test('gemuesebeet: Auch rechtsherum lohnt es sich', () => {
  const s = new Gaertner('gemuesebeet');
  s.duldet = 99;
  s.spieleZuZweit({ brownie: rechtsherum(s), muffin: unterBeideBeete(s) });
  expect(s.welt.punkte).toBeGreaterThan(320);
});

/** Hier geht es nur darum, wer wo hinaufkommt. */
const ohneVogel = (): Leveldaten => ({ ...ladeLevel('gemuesebeet'), gefahr: undefined });

test('gemuesebeet: Auf die Pergola kommt Brownie nur über den ganzen Kohlrabi', () => {
  const s = new Gaertner(ohneVogel());
  const kohlrabi = s.welt.brocken[0];
  const hinauf = (): number => {
    s.links('kohlrabi').tut(s.steigtAuf(kohlrabi));
    expect(s.welt.figur.traeger).toBe(kohlrabi);
    return s.spring().zeile('brownie');
  };
  s.geh(32, { springt: true }).geh(39.8).spring();
  expect(s.zeile('brownie')).toBe(9);
  s.maennchen().bis(() => kohlrabi.aufBoden);
  expect(hinauf()).toBe(5);
  s.geh(35).links('kohlrabi').bis(() => kohlrabi.stufe === 1, ['fressen']);
  expect(hinauf()).toBeGreaterThan(8);
});

test('gemuesebeet: Muffin kommt nur über Brownie im Männchen auf die Pergola', () => {
  const s = new Spieler(ohneVogel());
  s.als('muffin').geh(13).geh(31, { mit: ['runter'] }).geh(45).spring();
  expect(s.zeile('muffin')).toBe(9);
  s.geh(43).als('brownie').geh(32, { springt: true }).geh(45).halte(['hoch'], 0.3);
  s.tick(['hoch'], ['wechsel']);
  s.spring('rechts').geh(45, { egal: true }).spring();
  expect(s.zeile('muffin')).toBe(5);
});

test('gemuesebeet: Der Steg zum oberen Beet kommt erst mit dem Hebel', () => {
  const s = new Spieler(ohneVogel());
  s.geh(64, { springt: true, hoechstens: 30 }).spring('rechts').spring('rechts');
  expect(s.zeile('brownie')).toBeGreaterThan(5);
  s.geh(62, { springt: true }).maennchen();
  expect(s.an('h')).toBe(true);
  s.geh(64).spring('rechts').spring('rechts');
  expect(s.zeile('brownie')).toBe(3);
  s.als('muffin').geh(13).geh(31, { mit: ['runter'] }).geh(64, { springt: true }).spring('rechts').geh(69).spring('rechts');
  expect(s.zeile('muffin')).toBe(3);
});
