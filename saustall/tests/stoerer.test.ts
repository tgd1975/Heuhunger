import { describe, expect, test } from 'vitest';
import { LEVEL } from '../src/leveldaten';
import { Polster } from '../src/welt/stoerer/Polster';
import { Sauger } from '../src/welt/stoerer/Sauger';
import type { Eingabe, Ereignis, Spielart, Stoerplan, Wer } from '../src/welt/typen';
import { Welt } from '../src/welt/Welt';
import { WERTE } from '../src/welt/werte';
import { beide, halte, inhalt, laufe, lege, packe, stille, tipp } from './hilfen';

const { sauger: S, polster: P, kippen, zimmer } = WERTE;
const BEIDE: Wer[] = ['muffin', 'brownie'];
const SAUGER: Stoerplan[] = [{ art: 'sauger', ab: 1, von: 'rechts' }];
const VOLL = ['socke', 'stift', 'ball', 'kleber', 'leiberl'];
const nur = <A extends Ereignis['art']>(e: Ereignis[], art: A): Extract<Ereignis, { art: A }>[] => e.filter((k) => k.art === art) as Extract<Ereignis, { art: A }>[];

/** Alles, was eine Seite noch hat, als Liste zum Vergleichen */
const habe = (welt: Welt, nr = 0): string[] => {
  const s = welt.seiten[nr];
  return [...s.figuren.flatMap((f) => f.korb), ...s.dinge].map((d) => `${d.was}${d.doppelt ? ' 2x' : ''}`).sort();
};

/** Bis der erste Störenfried unterwegs ist */
function bisUnterwegs(welt: Welt): void {
  while (!welt.seiten[0].stoerer.some((s) => s.unterwegs)) laufe(welt, 1);
}

/**
 * Der Saugroboter kommt von rechts auf die Figur bei x = 100 zu. `ab`: Abstand, bei dem sie abspringt.
 * `davor`: was sie bis dahin drückt, `dabei`: was sie im Sprung dazu drückt.
 */
function springe(wer: Wer, ab: number, voll: boolean, davor: Eingabe = halte(), dabei: ('links' | 'rechts')[] = []): { welt: Welt; e: Ereignis[] } {
  const welt = stille([wer], undefined, SAUGER);
  const [f] = welt.figuren;
  if (voll) packe(f, ...VOLL);
  f.x = 100;
  bisUnterwegs(welt);
  const s = welt.seiten[0].stoerer[0];
  // Wer entgegenläuft, fängt weiter links an.
  if (davor.rechts) f.x = 60;
  const e: Ereignis[] = [];
  while (s.x - f.x > ab) e.push(...laufe(welt, 1, davor));
  e.push(...laufe(welt, 1, tipp('sprung', ...dabei)));
  e.push(...laufe(welt, 200, halte('sprung', ...dabei)));
  return { welt, e };
}

describe('Der Saugroboter', () => {
  const faelle = BEIDE.flatMap((wer) => [false, true].map((voll) => [wer, voll ? 'mit vollem Korb' : 'mit leerem Korb', voll] as const));
  const gelingt = (e: Ereignis[]): boolean => !nur(e, 'kippt').length;

  test.each(faelle)('%s %s springt aus dem Stand drüber, und der Absprung muss nicht auf den Schritt genau sein', (wer, _, voll) => {
    const gut = Array.from({ length: 60 }, (__, d) => d + 1).filter((d) => gelingt(springe(wer, d, voll).e));
    // Zusammenhängend und breit: mindestens ein Zehntel einer Sekunde Spielraum
    expect(gut.at(-1)! - gut[0] + 1).toBe(gut.length);
    expect(gut.length / S.tempo).toBeGreaterThanOrEqual(6);
    const { welt, e } = springe(wer, gut[Math.floor(gut.length / 2)], voll);
    expect(nur(e, 'drueber')).toHaveLength(1);
    expect(welt.figuren[0].korb).toHaveLength(voll ? 5 : 0);
  });

  test.each(faelle)('%s %s springt auch entgegenlaufend drüber', (wer, _, voll) => {
    const gut = Array.from({ length: 80 }, (__, d) => d + 1).filter((d) => gelingt(springe(wer, d, voll, halte('rechts'), ['rechts']).e));
    expect(gut.length / (S.tempo + WERTE.figur.tempo)).toBeGreaterThanOrEqual(6);
  });

  test.each(BEIDE)('%s bleibt stehen: der Korb kippt, und eine Weile geht nichts', (wer) => {
    const welt = stille([wer], undefined, SAUGER);
    const [f] = welt.figuren;
    packe(f, ...VOLL);
    f.x = 100;
    let e: Ereignis[] = [];
    while (!nur(e, 'kippt').length) e = laufe(welt, 1);
    expect(f.korb).toHaveLength(0);
    expect(f.schreck).toBe(kippen.schreck);
    laufe(welt, kippen.schreck, halte('rechts', 'sprung'));
    expect([f.x, f.y]).toEqual([100, zimmer.boden]);
    laufe(welt, 5, halte('rechts'));
    expect(f.x).toBeGreaterThan(100);
  });

  test('er schluckt höchstens vier Dinge, auch Leckerli, und was er hat, zählt weder als Rest noch als Punkte', () => {
    const welt = stille(['muffin'], undefined, SAUGER);
    const [s] = welt.seiten;
    s.figuren[0].x = 20;
    s.figuren[0].schutz = 1e9;
    for (const [i, was] of ['salatblatt', 'socke', 'stift', 'kleber', 'ball', 'klotz'].entries()) lege(s, was, 290 - i * 30, 'liegt');
    s.punkte = 500;
    const e = laufe(welt, 400);
    expect(nur(e, 'schluckt').map((k) => k.was)).toEqual(['salatblatt', 'socke', 'stift', 'kleber']);
    expect(s.bilanz.geschluckt).toBe(S.schluckt);
    expect([s.rest, s.punkte, s.stoerer.length]).toEqual([2, 500, 0]);
  });

  test('in der nächsten Fahrt nimmt er wieder vier', () => {
    const welt = stille(['muffin'], undefined, [...SAUGER, { art: 'sauger', ab: 500, von: 'links' }]);
    const [s] = welt.seiten;
    s.figuren[0].x = 20;
    s.figuren[0].schutz = 1e9;
    for (let i = 0; i < 9; i++) lege(s, 'stift', 50 + i * 30, 'liegt');
    laufe(welt, 900);
    expect([s.bilanz.geschluckt, s.rest]).toEqual([8, 1]);
  });

  test('er kündigt sich an und steht solange am Rand', () => {
    const welt = stille(['muffin'], undefined, SAUGER);
    const [s] = welt.seiten;
    expect(nur(laufe(welt, 1), 'sauger')).toEqual([{ art: 'sauger', x: zimmer.breite + S.draussen, richtung: -1 }]);
    laufe(welt, S.vorwarnung - 1);
    expect([s.stoerer[0].x, s.stoerer[0].unterwegs]).toEqual([zimmer.breite + S.draussen, false]);
    laufe(welt, 2);
    expect(s.stoerer[0].x).toBeLessThan(zimmer.breite + S.draussen);
  });

  test('gegeneinander: jede Seite ihren eigenen, von der Außenwand bis zum Klebeband, gespiegelt', () => {
    const welt = stille(BEIDE, 'gegeneinander', SAUGER);
    const [a, b] = welt.seiten;
    laufe(welt, 1);
    expect([a.stoerer[0].x, b.stoerer[0].x]).toEqual([-S.draussen, zimmer.breite + S.draussen]);
    while (a.stoerer.length) {
      laufe(welt, 1);
      expect(b.stoerer.map((s) => zimmer.breite - s.x)).toEqual(a.stoerer.map((s) => s.x));
      for (const s of a.stoerer) expect(s.x).toBeLessThan(zimmer.breite / 2);
    }
  });

  test('miteinander kommt einer für beide', () => {
    const welt = stille(BEIDE, 'miteinander', SAUGER);
    expect(welt.seiten).toHaveLength(1);
    expect(nur(laufe(welt, 1), 'sauger')).toHaveLength(1);
  });
});

describe('Umkippen', () => {
  function umgekippt(x: number, rechts = false): Welt {
    const welt = rechts ? stille(BEIDE, 'gegeneinander', SAUGER) : stille(['muffin'], undefined, SAUGER);
    const f = welt.seiten[rechts ? 1 : 0].figuren[0];
    packe(f, ...VOLL);
    f.korb[2].doppelt = true;
    f.x = x;
    let e: Ereignis[] = [];
    while (!nur(e, 'kippt').some((k) => k.wer === f.wer)) e = laufe(welt, 1, halte(), 'muffin');
    return welt;
  }

  const vorher = [...VOLL.map((w, i) => (i === 2 ? `${w} 2x` : w))].sort();

  test.each([20, 100, 300])('bei x = %i geht nichts verloren und nichts kommt doppelt, Doppeltes bleibt doppelt', (x) => {
    const welt = umgekippt(x);
    const [s] = welt.seiten;
    expect(habe(welt)).toEqual(vorher);
    expect(s.dinge.every((d) => !d.werfer)).toBe(true);
    laufe(welt, 150);
    expect(habe(welt)).toEqual(vorher);
    expect(s.dinge.map((d) => d.lage)).toEqual(Array(5).fill('liegt'));
    // Rundherum verstreut, etwa zwei Körperbreiten
    const orte = s.dinge.map((d) => d.x);
    expect(Math.max(...orte) - Math.min(...orte)).toBeGreaterThan(50);
    expect(Math.max(...orte.map((o) => Math.abs(o - s.figuren[0].x)))).toBeLessThanOrEqual(2 * 2 * WERTE.figur.koerperHalb);
  });

  test('nichts wird gleich wieder gefangen, und Spielzeug hupft dabei nicht noch einmal', () => {
    const welt = umgekippt(100);
    const [s] = welt.seiten;
    const e = laufe(welt, 100);
    expect(nur(e, 'faengt')).toHaveLength(0);
    expect(nur(e, 'liegt')).toHaveLength(5);
    expect(s.figuren[0].korb).toHaveLength(0);
    const ball = s.dinge.find((d) => d.was === 'ball')!;
    expect([ball.lage, ball.y]).toEqual(['liegt', zimmer.boden]);
  });

  test('gegeneinander fliegt es auf der rechten Seite gespiegelt', () => {
    const [links, rechts] = [umgekippt(60), umgekippt(260, true)];
    laufe(links, 100);
    laufe(rechts, 100);
    const orte = (welt: Welt, nr: number): number[] => welt.seiten[nr].dinge.map((d) => (nr ? zimmer.breite - d.x : d.x));
    orte(rechts, 1).forEach((o, i) => expect(o).toBeCloseTo(orte(links, 0)[i]));
  });

  test('danach ist man eine Weile geschützt, dann nicht mehr', () => {
    const welt = umgekippt(100);
    const [f] = welt.figuren;
    packe(f, 'socke');
    const durch = (): number => {
      const sauger = new Sauger(f.x + 1, -16);
      sauger.zeit = S.vorwarnung;
      welt.seiten[0].stoerer.push(sauger);
      return nur(laufe(welt, 1), 'kippt').length;
    };
    laufe(welt, kippen.schreck + kippen.schutz - 2);
    welt.seiten[0].stoerer.length = 0;
    expect([f.schreck, durch()]).toEqual([0, 0]);
    welt.seiten[0].stoerer.length = 0;
    expect(durch()).toBe(1);
  });

  test('wer gerade ein Leckerli gefressen hat, den wirft nichts um', () => {
    const welt = stille(['muffin'], undefined, [...SAUGER, { art: 'polster', ab: 1, ort: 0.5 }]);
    const [s] = welt.seiten;
    const [f] = welt.figuren;
    packe(f, 'socke');
    const e: Ereignis[] = [];
    for (let i = 0; i < 500; i++) {
      f.flott = 1000;
      e.push(...laufe(welt, 1));
    }
    expect(nur(e, 'kippt')).toHaveLength(0);
    expect(nur(e, 'federn')).toHaveLength(1);
    expect([inhalt(f), s.stoerer.length]).toEqual([['socke'], 0]);
  });

  test.each(BEIDE)('%s wird geduckt erwischt: solange der Schreck sitzt, hebt sie nichts auf', (wer) => {
    const welt = stille([wer], undefined, SAUGER);
    const [f] = welt.figuren;
    f.x = 100;
    packe(f, 'socke');
    const e: Ereignis[] = [];
    while (!nur(e, 'kippt').length) {
      // Hinter ihr, wo der Roboter noch nicht hinkommt, liegt immer etwas in Reichweite.
      if (!welt.seiten[0].dinge.length) lege(welt.seiten[0], 'ball', f.x - 6, 'liegt');
      f.korb.splice(1);
      e.splice(0, e.length, ...laufe(welt, 1, halte('runter')));
    }
    expect(nur(e, 'hebtAuf')).toHaveLength(0);
    expect(f.korb).toHaveLength(0);
    expect(nur(laufe(welt, kippen.schreck - 1, halte('runter')), 'hebtAuf')).toHaveLength(0);
  });
});

describe('Der Polster', () => {
  const plan = (ort: number): Stoerplan[] => [{ art: 'polster', ab: 1, ort }];

  test.each(BEIDE)('%s bleibt darunter stehen: er trifft, der Korb kippt, und am Boden ist er weg', (wer) => {
    for (const voll of [false, true]) {
      const welt = stille([wer], undefined, plan(0.5));
      const [s] = welt.seiten;
      if (voll) packe(s.figuren[0], ...VOLL);
      const e = laufe(welt, 400);
      expect(nur(e, 'kippt')).toEqual([expect.objectContaining({ durch: 'polster' })]);
      expect(nur(e, 'federn')).toHaveLength(1);
      expect(s.stoerer).toHaveLength(0);
      expect(s.rest).toBe(voll ? 5 : 0);
    }
  });

  test('er lässt sich nicht fangen und zählt nirgends mit', () => {
    const welt = stille(['muffin'], undefined, plan(0.9));
    const [s] = welt.seiten;
    const gefallen = s.gefallen;
    s.figuren[0].x = 40;
    const e = laufe(welt, 400);
    expect([nur(e, 'kippt').length, s.rest, s.gefallen, s.punkte]).toEqual([0, 0, gefallen, 0]);
    expect(nur(e, 'federn')).toEqual([{ art: 'federn', x: expect.any(Number), y: zimmer.boden }]);
  });

  /** Weicht nach der Ankündigung mit den Pfeiltasten aus und geht dabei nach der näheren freien Seite. */
  function weiche(wer: Wer, art: Spielart, ort: number, nr: number): number {
    const welt = stille(BEIDE, art, plan(ort));
    const s = welt.seiten[nr];
    const f = s.figuren.find((k) => k.wer === wer)!;
    packe(f, ...VOLL);
    laufe(welt, 1);
    const p = s.stoerer[0];
    const weit = P.halb + P.figurHalb + 2;
    // Direkt darunter ist es am weitesten.
    f.x = p.x;
    const hin = p.x - weit >= f.von ? 'links' : 'rechts';
    // Eine halbe Sekunde zum Begreifen
    const e = laufe(welt, 30);
    while (Math.abs(f.x - p.x) <= weit) e.push(...beide(welt, 1, { [wer]: halte(hin) }));
    e.push(...laufe(welt, 400));
    return nur(e, 'kippt').filter((k) => k.wer === wer).length;
  }

  test.each(BEIDE.flatMap((wer) => [0, 0.3, 0.5, 0.7, 1].map((ort) => [wer, ort] as const)))('%s weicht ihm aus, Ort %s, im ganzen Zimmer und in der Hälfte', (wer, ort) => {
    expect(weiche(wer, 'allein' as Spielart, ort, 0)).toBe(0);
    expect(weiche(wer, 'gegeneinander', ort, BEIDE.indexOf(wer))).toBe(0);
  });

  test('gegeneinander fällt er auf beiden Seiten gespiegelt', () => {
    const welt = stille(BEIDE, 'gegeneinander', plan(0.2));
    const [a, b] = welt.seiten;
    laufe(welt, 100);
    expect(a.stoerer[0]).toBeInstanceOf(Polster);
    expect(zimmer.breite - b.stoerer[0].x).toBeCloseTo(a.stoerer[0].x);
    expect(b.stoerer[0].y).toBe(a.stoerer[0].y);
  });
});

describe('Die neuen Tage', () => {
  const tag = (id: string) => LEVEL.find((l) => l.id === id)!;

  test('jeder bringt, was im Plan steht', () => {
    const wer = Object.fromEntries(LEVEL.map((l) => [l.id, [...new Set([...(l.stoerer ?? []).map((s) => s.art), ...(l.zwei ? ['zwei'] : []), ...(l.nacht ? ['nacht'] : [])])]]));
    expect(wer).toEqual({
      montag: [],
      dienstag: [],
      mittwoch: ['sauger'],
      donnerstag: [],
      freitag: ['sauger', 'zwei'],
      freitagnacht: ['polster', 'zwei', 'nacht'],
      samstag: ['sauger'],
      samstagabend: ['zwei'],
      sonntag: ['zu', 'polster'],
      sonntagmittag: ['sauger', 'zu', 'polster', 'zwei'],
    });
    expect(tag('mittwoch').moebel).toEqual(tag('dienstag').moebel);
    for (const id of ['freitag', 'freitagnacht', 'samstag', 'samstagabend', 'sonntag', 'sonntagmittag']) expect([...tag(id).moebel].sort()).toEqual(['bett', 'kasten', 'kiste', 'kuebel', 'laden']);
  });

  test.each(LEVEL.map((l) => [l.tag, l] as const))('%s: Störenfriede kommen höchstens dreimal, nacheinander und solange es regnet', (_, level) => {
    const saeuger = (level.stoerer ?? []).filter((s) => s.art === 'sauger');
    expect(saeuger.length).toBeLessThanOrEqual(3);
    for (const art of ['allein', 'miteinander', 'gegeneinander'] as Spielart[]) {
      const { seiten } = new Welt(level, BEIDE, art);
      for (const p of level.stoerer ?? []) expect(p.ab + 200).toBeLessThan(seiten[0].letztes);
    }
    saeuger.slice(1).forEach((s, i) => expect(s.ab - saeuger[i].ab).toBeGreaterThan(400));
  });

  test.each(LEVEL.filter((l) => l.stoerer).map((l) => [l.tag, l] as const))('%s: die Störenfriede verschieben am Regen nichts', (_, level) => {
    const regen = (stoerer?: Stoerplan[]): unknown[] => {
      const welt = new Welt({ ...level, stoerer }, BEIDE, 'gegeneinander');
      const wackelt: unknown[] = [];
      while (welt.phase !== 'tuer') {
        welt.schritt({});
        for (const e of nur(welt.nimmEreignisse(), 'wackelt')) wackelt.push([welt.zeit, e.was, e.x]);
      }
      return [wackelt, welt.seiten.map((s) => [s.gefallen, s.letztes, s.leer])];
    };
    expect(regen(level.stoerer)).toEqual(regen(undefined));
  });
});
