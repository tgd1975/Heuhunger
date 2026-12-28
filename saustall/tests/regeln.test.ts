import { describe, expect, test } from 'vitest';
import { Welt } from '../src/welt/Welt';
import { WERTE } from '../src/welt/werte';
import { halte, laufe, LEER, lege, mitte, stille, tipp } from './hilfen';

const { punkte: P, zimmer } = WERTE;

describe('Fangen', () => {
  test('was über dem Korb herunterkommt, liegt danach obenauf', () => {
    const welt = stille();
    const [s] = welt.seiten;
    s.figur.korb.push('stift');
    lege(s, 'socke', s.figur.x);
    laufe(welt, 120);
    expect(s.figur.korb).toEqual(['stift', 'socke']);
    expect(s.dinge).toHaveLength(0);
  });

  test('daneben bleibt es liegen', () => {
    const welt = stille();
    const [s] = welt.seiten;
    lege(s, 'kleber', s.figur.x + 40);
    const e = laufe(welt, 200);
    expect(e.some((k) => k.art === 'liegt')).toBe(true);
    expect(s.dinge[0]).toMatchObject({ lage: 'liegt', y: zimmer.boden });
  });

  test('ein voller Korb nimmt nichts mehr, das Ding springt daneben', () => {
    const welt = stille();
    const [s] = welt.seiten;
    s.figur.korb.push('stift', 'stift', 'stift', 'stift', 'stift');
    lege(s, 'kleber', s.figur.x, 'faellt', 60);
    const e = laufe(welt, 300);
    expect(e.filter((k) => k.art === 'prallt')).toHaveLength(1);
    expect(s.figur.korb).toHaveLength(5);
    expect(s.dinge[0].lage).toBe('liegt');
  });

  test('Brownie macht im Stehen Männchen und fängt früher als Muffin', () => {
    const dauer = (['muffin', 'brownie'] as const).map((wer) => {
      const welt = stille([wer]);
      const [s] = welt.seiten;
      laufe(welt, 30);
      lege(s, 'kleber', s.figur.x, 'faellt', 60);
      let n = 0;
      while (!s.figur.korb.length && n < 300) n += laufe(welt, 1).length + 1;
      return n;
    });
    expect(dauer[1]).toBeLessThan(dauer[0]);
  });

  test('Leckerlis werden gefressen, auch bei vollem Korb, und machen schneller', () => {
    const welt = stille();
    const [s] = welt.seiten;
    s.figur.korb.push('stift', 'stift', 'stift', 'stift', 'stift');
    lege(s, 'salatblatt', s.figur.x);
    laufe(welt, 100);
    expect(s.figur.korb).toHaveLength(5);
    expect(s.punkte).toBe(P.leckerli);
    laufe(welt, 20, halte('links'));
    expect(Math.abs(s.figur.vx)).toBeGreaterThan(WERTE.figur.tempo);
  });
});

describe('Kein Loch im Korb', () => {
  test.each(['muffin', 'brownie'] as const)('%s fängt auch, was beim Aufstehen oder Aufrichten knapp über dem Korb ist', (wer) => {
    for (const vorher of [halte('runter'), halte('rechts')])
      for (let y = 90; y <= 160; y++) {
        const welt = stille([wer]);
        const [s] = welt.seiten;
        laufe(welt, 30, vorher);
        const d = lege(s, 'kleber', s.figur.x, 'faellt', y);
        d.vy = WERTE.fall.gerade.tempo;
        const ueberDemKorb = y < s.figur.fangY - 2;
        laufe(welt, 165);
        if (ueberDemKorb) expect(s.figur.korb, `Höhe ${y}`).toEqual(['kleber']);
      }
  });
});

describe('Aufheben', () => {
  test('Muffin sammelt im Kriechen ein, Brownie muss dafür stehen', () => {
    const weg = (['muffin', 'brownie'] as const).map((wer) => {
      const welt = stille([wer]);
      const [s] = welt.seiten;
      const von = s.figur.x;
      for (const dx of [5, 30, 55]) lege(s, 'stift', von + dx, 'liegt');
      laufe(welt, 90, halte('runter', 'rechts'));
      return { gelaufen: s.figur.x - von, korb: s.figur.korb.length };
    });
    expect(weg[0].gelaufen).toBeGreaterThan(50);
    expect(weg[0].korb).toBe(3);
    expect(weg[1].gelaufen).toBeLessThan(2);
    expect(weg[1].korb).toBe(1);
  });
});

describe('Der eine Knopf', () => {
  test('das passende Möbel nimmt das Oberste und alles Gleiche direkt darunter', () => {
    const welt = stille();
    const [s] = welt.seiten;
    s.figur.korb.push('socke', 'stift', 'leiberl', 'haube', 'socke');
    s.figur.x = mitte(s, 'kasten');
    const e = laufe(welt, 1, tipp('tun'));
    expect(s.figur.korb).toEqual(['socke', 'stift']);
    expect(s.punkte).toBe(P.stapel[0] + P.stapel[1] + P.stapel[2]);
    expect(e.filter((k) => k.art === 'raeumtEin').map((k) => k.nr)).toEqual([1, 2, 3]);
  });

  test('das falsche Möbel klappert nur', () => {
    const welt = stille();
    const [s] = welt.seiten;
    s.figur.korb.push('socke');
    s.figur.x = mitte(s, 'laden');
    expect(laufe(welt, 1, tipp('tun')).map((e) => e.art)).toEqual(['klappert']);
    expect(s.figur.korb).toEqual(['socke']);
  });

  test('unters Bett passt alles, einzeln und gegen Abzug, aber nie unter null', () => {
    const welt = stille();
    const [s] = welt.seiten;
    s.punkte = P.bett + 10;
    s.figur.korb.push('socke', 'stift');
    s.figur.x = mitte(s, 'bett');
    laufe(welt, 1, tipp('tun'));
    expect(s.figur.korb).toEqual(['socke']);
    expect(s.punkte).toBe(10);
    laufe(welt, 1, tipp('tun'));
    expect(s.punkte).toBe(0);
    expect(welt.urteil(s)).toBe('blitzblank');
  });

  test('sonst fliegt das Oberste nach vorn und lässt sich wieder fangen', () => {
    const welt = stille();
    const [s] = welt.seiten;
    s.figur.korb.push('stift', 'socke');
    s.figur.x = 56;
    laufe(welt, 1, tipp('tun'));
    expect(s.figur.korb).toEqual(['stift']);
    lege(s, 'kleber', 56, 'faellt', 130);
    laufe(welt, 9);
    laufe(welt, 60, halte('rechts'));
    expect([...s.figur.korb].sort()).toEqual(['kleber', 'socke', 'stift']);
  });
});

describe('Kontrolle', () => {
  test('was liegt oder im Korb ist, kostet am Ende Punkte und das Urteil', () => {
    const welt = new Welt(LEER, ['muffin']);
    const [s] = welt.seiten;
    s.punkte = 1000;
    s.gefallen = 9;
    s.figur.korb.push('stift');
    lege(s, 'ball', 300, 'liegt');
    s.figur.x = 20;
    laufe(welt, 1500);
    expect(welt.phase).toBe('tuer');
    expect(s.gefallen).toBe(10);
    expect(s.punkte).toBe(1000 - s.rest * P.rest);
    expect(welt.urteil(s)).toBe(s.rest <= 2 ? 'nagut' : 'saustall');
  });

  test('ist alles weg, geht die Tür gleich auf', () => {
    const welt = new Welt(LEER, ['muffin']);
    const [s] = welt.seiten;
    laufe(welt, 70);
    s.dinge.length = 0;
    laufe(welt, 5);
    expect(welt.phase).toBe('tuer');
    expect(welt.urteil(s)).toBe('blitzblank');
  });
});

describe('Gegeneinander', () => {
  test('drüben fällt dasselbe, zur selben Zeit und gespiegelt', () => {
    const welt = new Welt({ ...LEER, anzahl: 12, dinge: { papier: 1, socke: 1, ball: 1 } }, ['muffin', 'brownie']);
    const [a, b] = welt.seiten;
    // Niemand fängt etwas, Brownie käme sonst früher dran.
    a.figur.y = b.figur.y = 900;
    for (let i = 0; i < 900; i++) {
      welt.schritt({});
      const lage = (s: typeof a, x: (d: { x: number }) => number): unknown[] => s.dinge.map((d) => [d.was, x(d).toFixed(6), d.y, d.lage]);
      expect(lage(b, (d) => 320 - d.x)).toEqual(lage(a, (d) => d.x));
    }
  });

  test.each([[2, 0], [3, 1], [4, 2], [5, 3]])('%i gleiche schicken %i Stück Mist hinüber', (gleiche, mist) => {
    const welt = stille(['muffin', 'brownie']);
    const [a, b] = welt.seiten;
    a.figur.korb.push(...Array<string>(gleiche).fill('socke'));
    a.figur.x = mitte(a, 'kasten');
    laufe(welt, 1, tipp('tun'));
    laufe(welt, 100);
    expect(b.dinge.map((d) => d.sorte)).toEqual(Array(mist).fill('mist'));
    expect(a.dinge).toHaveLength(0);
  });

  test('geschickter Mist fällt nicht auf einen Haufen', () => {
    const welt = stille(['muffin', 'brownie']);
    const [a, b] = welt.seiten;
    a.figur.korb.push(...Array<string>(5).fill('socke'));
    a.figur.x = mitte(a, 'kasten');
    laufe(welt, 1, tipp('tun'));
    laufe(welt, 100);
    const x = b.dinge.map((d) => d.x);
    for (const i of [1, 2]) expect(Math.abs(x[i] - x[i - 1])).toBeGreaterThan(2 * WERTE.korb.halb);
  });

  test('im Endspurt kommt nichts mehr hinüber', () => {
    const welt = stille(['muffin', 'brownie']);
    const [a, b] = welt.seiten;
    for (const s of welt.seiten) Object.assign(s, { regen: [] });
    lege(b, 'ball', 300, 'liegt');
    laufe(welt, 5);
    expect(welt.phase).toBe('rest');
    a.figur.korb.push('socke', 'socke', 'socke');
    a.figur.x = mitte(a, 'kasten');
    expect(laufe(welt, 1, tipp('tun')).some((e) => e.art === 'schickt')).toBe(false);
    expect(b.leer).toBe(true);
  });

  test('niemand kommt über das Klebeband', () => {
    const welt = stille(['muffin', 'brownie']);
    const [a, b] = welt.seiten;
    for (let i = 0; i < 300; i++) welt.schritt({ muffin: halte('rechts'), brownie: halte('links') });
    expect(a.figur.x).toBeLessThan(160);
    expect(b.figur.x).toBeGreaterThan(160);
    expect(a.figur.x).toBeCloseTo(320 - b.figur.x);
  });

  test('mehr Punkte gewinnen, gleich viele sind unentschieden', () => {
    const welt = stille(['brownie', 'muffin']);
    expect(welt.sieger).toBeUndefined();
    welt.seiten[1].punkte = 50;
    expect(welt.sieger).toBe('muffin');
  });
});
