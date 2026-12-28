import { describe, expect, test } from 'vitest';
import { LEVEL } from '../src/leveldaten';
import { plane } from '../src/welt/Regen';
import type { Wer } from '../src/welt/typen';
import { Welt } from '../src/welt/Welt';
import { WERTE } from '../src/welt/werte';
import { beide, halte, inhalt, LEER, lege, mitte, packe, stille, tipp } from './hilfen';

const { punkte: P, miteinander, wurf } = WERTE;
const PAAR: Wer[] = ['muffin', 'brownie'];
const zuzweit = (): Welt => stille(PAAR, 'miteinander');

/** Muffin wirft nach links, Brownie steht dort, wo es herunterkommt. Alles außerhalb der Möbel. */
function zumWerfen(): Welt {
  const welt = zuzweit();
  const [m, b] = welt.figuren;
  [m.x, m.blick, b.x, b.blick] = [110, -1, 60, 1];
  return welt;
}

describe('Ein Zimmer, zwei Körbe', () => {
  test('die Möbel stehen wie allein, die Figuren links und rechts wie sie sitzen', () => {
    for (const wer of [PAAR, [...PAAR].reverse()]) {
      const welt = new Welt(LEER, wer, 'miteinander');
      expect(welt.seiten).toHaveLength(1);
      expect(welt.seiten[0].moebel).toEqual(new Welt(LEER, ['muffin']).seiten[0].moebel);
      expect(welt.figuren.map((f) => f.wer)).toEqual(wer);
      expect(welt.figuren[0].x).toBeLessThan(welt.figuren[1].x);
    }
  });

  test.each(LEVEL.map((l) => [l.tag, l] as const))('%s: um die Hälfte mehr in derselben Zeit, immer dasselbe', (_, level) => {
    const [allein, zwei] = [plane(level, 288), plane(level, 288, miteinander.mehr)];
    expect(zwei).toHaveLength(Math.round(level.anzahl * miteinander.mehr));
    expect(plane(level, 288, miteinander.mehr)).toEqual(zwei);
    expect(Math.abs(zwei.at(-1)!.ab - allein.at(-1)!.ab)).toBeLessThan(allein.at(-1)!.ab * 0.05);
    expect(new Welt(level, PAAR, 'miteinander').seiten[0].letztes).toBe(zwei.at(-1)!.ab);
  });

  test('Punkte, Rest und Urteil gehören beiden', () => {
    const welt = zuzweit();
    const [s] = welt.seiten;
    const [m, b] = welt.figuren;
    packe(m, 'socke');
    packe(b, 'stift');
    m.x = mitte(s, 'kasten');
    b.x = mitte(s, 'laden');
    beide(welt, 1, { muffin: tipp('tun'), brownie: tipp('tun') });
    expect(s.punkte).toBe(2 * P.stapel[0]);
    packe(m, 'ball');
    packe(b, 'ball', 'ball');
    lege(s, 'ball', 250, 'liegt');
    expect(s.rest).toBe(4);
    s.punkte = 1000;
    s.gefallen = 19;
    expect(welt.urteil(s)).toBe('saustall');
    s.gefallen = 20;
    expect(welt.urteil(s)).toBe('nagut');
    s.rechneAb();
    expect(s.punkte).toBe(1000 - 4 * P.rest);
    expect(welt.sieger).toBeUndefined();
  });

  test('kein Mist hinüber und kein Klebeband', () => {
    const welt = zuzweit();
    const [s] = welt.seiten;
    const [m] = welt.figuren;
    packe(m, 'socke', 'socke', 'socke', 'socke');
    m.x = mitte(s, 'kasten');
    expect(beide(welt, 100, { muffin: tipp('tun') }).some((e) => e.art === 'schickt')).toBe(false);
    expect(s.dinge).toHaveLength(0);
    beide(welt, 400, { muffin: halte('rechts'), brownie: halte('links') });
    const [a, b] = welt.figuren;
    expect(a.x).toBe(320 - WERTE.zimmer.rand);
    expect(b.x).toBe(WERTE.zimmer.rand);
  });
});

describe('Zugeworfen zählt doppelt', () => {
  test('werfen, die andere Figur fängt, einräumen', () => {
    const welt = zumWerfen();
    const [s] = welt.seiten;
    const [m, b] = welt.figuren;
    packe(m, 'socke');
    const e = beide(welt, 1, { muffin: tipp('tun') });
    expect(e.map((k) => k.art)).toContain('wirft');
    expect(inhalt(m)).toEqual([]);
    const flug = beide(welt, 90, {});
    expect(flug.filter((k) => k.art === 'doppelt')).toEqual([expect.objectContaining({ wer: 'brownie' })]);
    expect(b.korb).toEqual([{ was: 'socke', doppelt: true }]);
    // Hinüber zum Wäschekasten, wie ein Mensch.
    for (let i = 0; i < 100 && b.x > mitte(s, 'kasten'); i++) beide(welt, 1, { brownie: halte('links') });
    beide(welt, 20, {});
    const rein = beide(welt, 1, { brownie: tipp('tun') });
    expect(rein.find((k) => k.art === 'raeumtEin')).toMatchObject({ doppelt: true, punkte: 2 * P.stapel[0] });
    expect(s.punkte).toBe(2 * P.stapel[0]);
    expect(s.bilanz).toMatchObject({ eingeraeumt: 1, doppelt: 1 });
  });

  test('nur einmal je Ding, auch wenn es hin und her fliegt', () => {
    const welt = zumWerfen();
    const [s] = welt.seiten;
    const [m, b] = welt.figuren;
    packe(m, 'socke');
    beide(welt, 1, { muffin: tipp('tun') });
    beide(welt, 90, {});
    expect(b.korb).toHaveLength(1);
    b.blick = 1;
    beide(welt, 1, { brownie: tipp('tun') });
    const zurueck = beide(welt, 90, {});
    expect(zurueck.some((k) => k.art === 'faengt' && k.wer === 'muffin')).toBe(true);
    expect(zurueck.some((k) => k.art === 'doppelt')).toBe(false);
    expect(m.korb).toEqual([{ was: 'socke', doppelt: true }]);
    m.x = mitte(s, 'kasten');
    beide(welt, 1, { muffin: tipp('tun') });
    expect(s.punkte).toBe(2 * P.stapel[0]);
  });

  test('in einem Stapel zählt nur das Zugeworfene doppelt', () => {
    const welt = zuzweit();
    const [s] = welt.seiten;
    const [m] = welt.figuren;
    packe(m, 'socke', 'leiberl', 'haube');
    m.korb[1].doppelt = true;
    m.x = mitte(s, 'kasten');
    beide(welt, 1, { muffin: tipp('tun') });
    expect(s.punkte).toBe(P.stapel[0] + 2 * P.stapel[1] + P.stapel[2]);
  });

  test('selbst gefangen zählt nicht', () => {
    const welt = zumWerfen();
    const [m, b] = welt.figuren;
    b.x = 250;
    packe(m, 'socke');
    beide(welt, 1, { muffin: tipp('tun') });
    // Selbst hinterher
    const [s] = welt.seiten;
    for (let i = 0; i < 90 && s.dinge.length; i++) beide(welt, 1, { muffin: halte(s.dinge[0].x < m.x ? 'links' : 'rechts') });
    expect(m.korb).toEqual([{ was: 'socke', doppelt: false }]);
  });

  test.each(['socke', 'ball'])('%s vom Boden aufgehoben oder nach dem Aufprall gefangen zählt nicht', (was) => {
    const welt = zumWerfen();
    const [s] = welt.seiten;
    const [m, b] = welt.figuren;
    b.x = 250;
    packe(m, was);
    beide(welt, 1, { muffin: tipp('tun') });
    const e = beide(welt, 150, {});
    expect(e.some((k) => k.art === 'liegt')).toBe(true);
    b.x = s.dinge[0].x;
    beide(welt, 30, { brownie: halte('runter') });
    expect(b.korb).toEqual([{ was, doppelt: false }]);
  });

  test('am vollen Korb abgeprallt zählt nicht', () => {
    const welt = zumWerfen();
    const [s] = welt.seiten;
    const [m, b] = welt.figuren;
    // Mit vollem Stapel geworfen fliegt es hoch genug, um drüben von oben auf den vollen Korb zu kommen.
    packe(m, 'stift', 'stift', 'stift', 'stift', 'socke');
    packe(b, 'stift', 'stift', 'stift', 'stift', 'stift');
    beide(welt, 1, { muffin: tipp('tun') });
    let e = beide(welt, wurf.sperre, {});
    for (let i = 0; i < 90 && !e.some((k) => k.art === 'prallt'); i++) e = beide(welt, 1, {});
    expect(e.some((k) => k.art === 'prallt')).toBe(true);
    // Schnell ausgeräumt und wieder darunter
    b.korb.length = 0;
    for (let i = 0; i < 90 && s.dinge.length; i++) {
      b.x = s.dinge[0].x;
      beide(welt, 1, {});
    }
    expect(b.korb).toEqual([{ was: 'socke', doppelt: false }]);
  });
});

describe('Zwei Körbe unter demselben Ding', () => {
  test.each(['muffin', 'brownie'] as Wer[])('gleich hoch: es fängt %s, weil näher dran', (naeher) => {
    for (const wer of [PAAR, [...PAAR].reverse()]) {
      const welt = stille(wer, 'miteinander');
      const [s] = welt.seiten;
      for (const f of welt.figuren) f.x = f.wer === naeher ? 101 : 93;
      lege(s, 'kleber', 100, 'faellt', 142);
      beide(welt, 1, {});
      expect(welt.figuren.filter((f) => f.korb.length).map((f) => f.wer)).toEqual([naeher]);
    }
  });

  test('der höhere Korb erreicht es zuerst, auch wenn der andere näher ist', () => {
    const welt = zuzweit();
    const [s] = welt.seiten;
    const [m, b] = welt.figuren;
    [m.x, b.x] = [100, 108];
    beide(welt, 30, {});
    expect(b.maennchen).toBe(true);
    lege(s, 'kleber', 100, 'faellt', 60);
    beide(welt, 150, {});
    expect([m.korb.length, b.korb.length]).toEqual([0, 1]);
  });

  test('ist der höhere Korb voll, springt das Ding von ihm weg', () => {
    const welt = zuzweit();
    const [s] = welt.seiten;
    const [m, b] = welt.figuren;
    [m.x, b.x] = [100, 100];
    packe(m, 'stift', 'stift', 'stift', 'stift', 'stift');
    lege(s, 'kleber', 100, 'faellt', 60);
    let e = beide(welt, 1, {});
    for (let i = 0; i < 100 && !e.some((k) => k.art === 'prallt' || k.art === 'faengt'); i++) e = beide(welt, 1, {});
    expect(e.map((k) => k.art)).toContain('prallt');
    expect(b.korb).toHaveLength(0);
  });

  test('die Figuren schieben einander nicht', () => {
    const welt = zuzweit();
    const [m, b] = welt.figuren;
    [m.x, b.x] = [150, 170];
    beide(welt, 30, { muffin: halte('rechts'), brownie: halte('links') });
    expect(m.x).toBeGreaterThan(170);
    expect(b.x).toBeLessThan(150);
  });

  test('ein Leckerli frisst nur eine', () => {
    const welt = zuzweit();
    const [s] = welt.seiten;
    for (const f of welt.figuren) f.x = 100;
    lege(s, 'salatblatt', 100, 'faellt', 140);
    const e = beide(welt, 20, {});
    expect(e.filter((k) => k.art === 'frisst')).toHaveLength(1);
    expect(s.punkte).toBe(P.leckerli);
  });
});
