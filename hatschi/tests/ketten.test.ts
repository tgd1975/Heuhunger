import { describe, expect, test } from 'vitest';
import futter from '../daten/futter.json';
import { Blase } from '../src/welt/blasen/Blase';
import { Kette } from '../src/welt/blasen/Kette';
import type { Wer } from '../src/welt/typen';
import type { Welt } from '../src/welt/Welt';
import { WERTE } from '../src/welt/werte';
import { bad, laufe, neueWelt, reihe } from './hilfen';

/** Volle Blasen in einer Reihe, `abstand` Pixel auseinander. Die erste liegt bei x. */
function reiheVoller(w: Welt, x: number, abstand: number, von = 0, bis = w.gegner.length, wer: Wer = 'muffin'): Blase[] {
  return w.gegner.slice(von, bis).map((g, i) => {
    const b = new Blase(50 + von + i, wer, 'klein', x + i * abstand, 80, 1);
    b.fliegt = false;
    b.vx = 0;
    g.gefangen = true;
    b.inhalt.push(g);
    w.bad.blasen.push(b);
    return b;
  });
}

const fuenf = (wer: Wer[] = ['muffin']): Welt => neueWelt(bad({ 5: reihe(4, 'l.l.l.l.l'), 6: reihe(3, '===========') }), wer);

describe('Ketten', () => {
  test('berührende Blasen platzen kurz nacheinander, nicht zugleich', () => {
    const w = fuenf();
    const b = reiheVoller(w, 100, 17);
    w.bad.platze(b[0], new Kette('muffin'));
    const e = [...w.nimmEreignisse(), ...laufe(w, 40)].filter((x) => x.art === 'platzt');
    expect(e.map((x) => x.art === 'platzt' && x.glied)).toEqual([1, 2, 3, 4, 5]);
    expect(w.bad.blasen).toHaveLength(0);
  });

  test('eine Lücke beendet die Kette', () => {
    const w = fuenf();
    const b = reiheVoller(w, 100, 17, 0, 2);
    reiheVoller(w, 190, 17, 2, 5);
    w.bad.platze(b[0], new Kette('muffin'));
    laufe(w, 40);
    expect(w.gegner).toHaveLength(3);
  });

  test('Punkte: einfach, zweifach, vierfach, achtfach, dabei bleibt es', () => {
    const w = fuenf();
    const b = reiheVoller(w, 100, 17);
    w.bad.platze(b[0], new Kette('muffin'));
    laufe(w, 40);
    expect(w.punkte.muffin).toBe(WERTE.kette.grundpunkte * (1 + 2 + 4 + 8 + 8));
  });

  test('einzeln geplatzt bringt weniger', () => {
    const w = fuenf();
    for (const b of reiheVoller(w, 60, 45)) w.bad.platze(b, new Kette('muffin'));
    laufe(w, 5);
    expect(w.punkte.muffin).toBe(5 * WERTE.kette.grundpunkte);
  });

  test('jeder Lurch landet und wird zu Gemüse, in der Kette zu immer besserem', () => {
    const w = fuenf();
    Object.assign(w.figuren[0], { unverwundbar: 9999 });
    const b = reiheVoller(w, 100, 17);
    w.bad.platze(b[0], new Kette('muffin'));
    const e = laufe(w, 220);
    expect(e.filter((x) => x.art === 'futter')).toHaveLength(5);
    const arten = futter.stufen.map((s) => s.art);
    expect(new Set([...w.beute.futter.map((f) => f.art), ...e.flatMap((x) => (x.art === 'nimmt' ? [x.was] : []))])).toEqual(new Set(arten));
    for (let i = 1; i < futter.stufen.length; i++) expect(futter.stufen[i].punkte).toBeGreaterThan(futter.stufen[i - 1].punkte);
  });
});

describe('Doppelplatzer', () => {
  const zuZweit = (warte: number): { w: Welt; doppelt: boolean } => {
    const w = fuenf(['muffin', 'brownie']);
    const [a] = reiheVoller(w, 80, 17, 0, 1);
    const [b] = reiheVoller(w, 220, 17, 1, 2, 'brownie');
    w.bad.platze(a, new Kette('muffin'));
    const e = [...laufe(w, warte)];
    w.bad.platze(b, new Kette('brownie'));
    e.push(...w.nimmEreignisse());
    return { w, doppelt: e.some((x) => x.art === 'doppelplatzer') };
  };

  test('innerhalb einer halben Sekunde zählt alles doppelt, auch das Gemüse', () => {
    const { w, doppelt } = zuZweit(20);
    expect(doppelt).toBe(true);
    expect(w.punkte).toEqual({ muffin: 200, brownie: 200 });
    for (const f of w.figuren) f.unverwundbar = 9999;
    laufe(w, 150);
    expect(w.beute.futter.map((f) => f.punkte)).toEqual([100, 100]);
  });

  test('später nicht mehr', () => {
    const { w, doppelt } = zuZweit(40);
    expect(doppelt).toBe(false);
    expect(w.summe).toBe(200);
  });
});
