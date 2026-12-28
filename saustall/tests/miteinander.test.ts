import { describe, expect, test } from 'vitest';
import { LEVEL } from '../src/leveldaten';
import { plane } from '../src/welt/Regen';
import type { Wer } from '../src/welt/typen';
import { Welt } from '../src/welt/Welt';
import { WERTE } from '../src/welt/werte';
import { beide, halte, inhalt, LEER, lege, mitte, packe, stille, tipp } from './hilfen';

const { punkte: P, miteinander, zimmer } = WERTE;
const PAAR: Wer[] = ['muffin', 'brownie'];
const zuzweit = (): Welt => stille(PAAR, 'miteinander');

/** Muffin wirft nach links, Brownie steht dort, wo es herunterkommt. */
function zumWerfen(): Welt {
  const welt = zuzweit();
  const [m, b] = welt.figuren;
  [m.x, m.blick, b.x, b.blick] = [256, -1, 118, 1];
  return welt;
}

/** Geht wie ein Mensch zu einer Stelle und bleibt dort stehen, während das Spiel weiterläuft. */
function gehe(welt: Welt, wer: Wer, ziel: number, schritte: number): ReturnType<typeof beide> {
  const figur = welt.figuren.find((f) => f.wer === wer)!;
  return Array.from({ length: schritte }, () => {
    const weg = ziel - figur.x - figur.vx * 3;
    return beide(welt, 1, { [wer]: Math.abs(weg) > 2 ? halte(weg < 0 ? 'links' : 'rechts') : halte() });
  }).flat();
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
    // Aus der Kiste heraus und zurückwerfen, Muffin läuft drunter.
    gehe(welt, 'brownie', 104, 40);
    b.blick = 1;
    beide(welt, 1, { brownie: tipp('tun') });
    const zurueck = gehe(welt, 'muffin', 242, 90);
    expect(zurueck.some((k) => k.art === 'faengt' && k.wer === 'muffin')).toBe(true);
    expect(zurueck.some((k) => k.art === 'doppelt')).toBe(false);
    expect(m.korb).toEqual([{ was: 'socke', doppelt: true }]);
    gehe(welt, 'muffin', mitte(s, 'kasten'), 200);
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
    expect(s.bilanz).toMatchObject({ eingeraeumt: 3, doppelt: 1 });
  });

  test('selbst gefangen zählt nicht', () => {
    const welt = zumWerfen();
    const [m, b] = welt.figuren;
    // Nur an der Wand kommt man dem eigenen Zuwurf nach.
    [m.x, b.x] = [60, 250];
    packe(m, 'socke');
    beide(welt, 1, { muffin: tipp('tun') });
    // Selbst hinterher
    const [s] = welt.seiten;
    for (let i = 0; i < 90 && s.dinge.length; i++) beide(welt, 1, { muffin: halte(s.dinge[0].x < m.x ? 'links' : 'rechts') });
    expect(m.korb).toEqual([{ was: 'socke', doppelt: false }]);
  });

  test.each(['socke', 'ball'])('%s vom Boden aufgehoben oder nach dem Aufprall am Boden zählt nicht', (was) => {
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
    b.x = 133;
    beide(welt, 1, { muffin: tipp('tun') });
    let e = beide(welt, miteinander.wurf.sperre, {});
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

describe('Quer durchs Zimmer', () => {
  test('vom Wäschekasten ein Bastelding hinüber, drüben gefangen und in die Laden', () => {
    const welt = zuzweit();
    const [s] = welt.seiten;
    const [m, b] = welt.figuren;
    [m.x, b.x] = [56, 250];
    m.blick = 1;
    packe(m, 'stift');
    beide(welt, 1, { muffin: tipp('tun') });
    const flug = gehe(welt, 'brownie', 192, 90);
    const fang = flug.find((k) => k.art === 'faengt')!;
    expect(fang).toMatchObject({ wer: 'brownie', was: 'stift' });
    expect('x' in fang && fang.x).toBeGreaterThan(zimmer.breite / 2);
    expect(b.korb).toEqual([{ was: 'stift', doppelt: true }]);
    gehe(welt, 'brownie', mitte(s, 'laden'), 90);
    beide(welt, 1, { brownie: tipp('tun') });
    expect(s.punkte).toBe(2 * P.stapel[0]);
    expect(s.bilanz).toMatchObject({ eingeraeumt: 1, doppelt: 1 });
  });

  const faelle = (['muffin', 'brownie'] as Wer[]).flatMap((wer) => [0, 4].map((darunter) => [wer, darunter] as const));

  /** Wirft aus dem Stand nach rechts und gibt jede Stelle der Flugbahn zurück. */
  function bahn(wer: Wer, darunter: number, vorher: Parameters<typeof beide>[2] = {}): { x: number; y: number }[] {
    const welt = stille([wer, wer === 'muffin' ? 'brownie' : 'muffin'], 'miteinander');
    const [s] = welt.seiten;
    const [f, andere] = welt.figuren;
    [f.x, f.blick, andere.x] = [56, 1, 20];
    packe(f, ...Array<string>(darunter + 1).fill('stift'));
    beide(welt, 30, {});
    beide(welt, 12, vorher);
    beide(welt, 1, { [wer]: tipp('tun') });
    const [d] = s.dinge;
    const orte: { x: number; y: number }[] = [];
    while (d.lage === 'fliegt') {
      beide(welt, 1, {});
      orte.push({ x: d.x, y: d.y });
    }
    return orte;
  }

  test.each(faelle)('%s mit %i Dingen darunter: weit genug und unter dem oberen Bett', (wer, darunter) => {
    const orte = bahn(wer, darunter);
    // Bis auf die Höhe eines leeren Korbs, der am Boden steht
    const unten = orte.find((o, i) => o.y >= zimmer.boden - WERTE.korb.hoehe && o.y > orte[Math.max(0, i - 1)].y)!;
    expect(unten.x - 56).toBeGreaterThan(125);
    expect(unten.x - 56).toBeLessThan(160);
    // Ein Ding ist 14 Pixel hoch, seine Oberkante bleibt unter der Bettkante.
    expect(Math.min(...orte.map((o) => o.y)) - 14).toBeGreaterThanOrEqual(zimmer.kante - 1);
  });

  test.each(['muffin', 'brownie'] as Wer[])('%s aus dem Sprung mit vollem Korb: auch dann nicht ins obere Bett', (wer) => {
    const orte = bahn(wer, 4, { [wer]: halte('sprung') });
    expect(Math.min(...orte.map((o) => o.y)) - 14).toBeGreaterThanOrEqual(zimmer.kante - 1);
  });

  test.each([-45, 45])('wer %i Pixel daneben steht, läuft noch hin', (daneben) => {
    const welt = zuzweit();
    const [m, b] = welt.figuren;
    [m.x, m.blick, b.x] = [56, 1, 192 + daneben];
    packe(m, 'stift');
    beide(welt, 1, { muffin: tipp('tun') });
    gehe(welt, 'brownie', 192, 90);
    expect(b.korb).toEqual([{ was: 'stift', doppelt: true }]);
  });

  test.each(['links', 'rechts'] as const)('an die Wand %s geworfen geht nichts verloren', (wohin) => {
    const welt = zuzweit();
    const [s] = welt.seiten;
    const [m, b] = welt.figuren;
    [m.x, m.blick] = wohin === 'links' ? [60, -1] : [260, 1];
    b.x = 160;
    packe(m, 'kleber');
    beide(welt, 1, { muffin: tipp('tun') });
    const e = beide(welt, 120, {});
    expect(e.some((k) => k.art === 'liegt')).toBe(true);
    const [d] = s.dinge;
    expect(d.x).toBeGreaterThanOrEqual(zimmer.rand - 4);
    expect(d.x).toBeLessThanOrEqual(zimmer.breite - zimmer.rand + 4);
    for (let i = 0; i < 300 && s.dinge.length; i++) beide(welt, 1, { muffin: halte('runter', wohin) });
    expect(m.korb).toHaveLength(1);
  });

  test('allein und gegeneinander fliegt es wie bisher', () => {
    for (const wer of [['muffin'], ['muffin', 'brownie']] as Wer[][]) {
      const welt = stille(wer);
      const [s] = welt.seiten;
      const [f] = welt.figuren;
      packe(f, 'kleber');
      f.x = 60;
      f.blick = 1;
      beide(welt, 1, { muffin: tipp('tun') });
      expect([s.dinge[0].vx, s.dinge[0].vy]).toEqual([WERTE.wurf.seite, -WERTE.wurf.hoch]);
    }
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
