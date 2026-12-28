import { describe, expect, test } from 'vitest';
import { Blase } from '../src/welt/blasen/Blase';
import type { Wer } from '../src/welt/typen';
import type { Welt } from '../src/welt/Welt';
import { FELD, HOCH, WERTE } from '../src/welt/werte';
import { bad, druck, laufe, neueWelt, reihe, tipp } from './hilfen';

const BEIDE: Wer[] = ['muffin', 'brownie'];

/** Springt mit gehaltener Taste und liefert, wie viele Pixel es hinaufging. */
function sprunghoehe(welt: Welt, wer: Wer, halten = 60): number {
  const f = welt.figur(wer)!;
  const boden = f.y;
  let hoch = 0;
  laufe(welt, 70, (i) => {
    hoch = Math.max(hoch, boden - f.y);
    return { [wer]: i === 0 ? tipp('sprung') : i < halten ? druck('sprung') : druck() };
  });
  return hoch;
}

/** Legt eine ruhige Blase in die Welt. */
function lege(welt: Welt, x: number, y: number, wer: Wer = 'muffin'): Blase {
  const b = new Blase(100 + welt.bad.blasen.length, wer, wer === 'muffin' ? 'klein' : 'gross', x, y, 1);
  b.fliegt = false;
  b.vx = 0;
  welt.bad.blasen.push(b);
  return b;
}

describe('Springen', () => {
  test('Muffin schafft fünf Felder, Brownie sechs, keiner mehr', () => {
    const [m, b] = BEIDE.map((wer) => sprunghoehe(neueWelt(bad(), [wer]), wer) / FELD);
    expect(m).toBeGreaterThan(5.2);
    expect(m).toBeLessThan(6);
    expect(b).toBeGreaterThan(6.2);
    expect(b).toBeLessThan(7);
  });

  test('kurz gedrückt springt man niedriger', () => {
    expect(sprunghoehe(neueWelt(bad()), 'muffin', 4)).toBeLessThan(26);
  });

  test('knapp nach der Kante geht der Sprung noch, später nicht mehr', () => {
    const springt = (spaet: number): boolean => {
      const welt = neueWelt(bad({ 20: reihe(5, 'M'), 21: `${'#'.repeat(10)}${'.'.repeat(20)}${'#'.repeat(10)}`, 0: `${'#'.repeat(10)}${'.'.repeat(20)}${'#'.repeat(10)}` }));
      const f = welt.figuren[0];
      let weg = 0;
      const e = laufe(welt, 120, () => {
        if (!f.amBoden && !weg) weg = welt.zeit;
        return { muffin: weg && welt.zeit === weg + spaet ? tipp('rechts', 'sprung') : druck('rechts') };
      });
      return e.some((x) => x.art === 'springt');
    };
    expect(springt(WERTE.figur.koyoteZeit - 3)).toBe(true);
    expect(springt(WERTE.figur.koyoteZeit + 4)).toBe(false);
  });

  test('ein bisschen zu früh gedrückt zählt bei der Landung', () => {
    const welt = neueWelt(bad());
    const f = welt.figuren[0];
    f.y = 150;
    f.amBoden = false;
    let gedrueckt = false;
    const e = laufe(welt, 40, () => {
      const jetzt = !gedrueckt && f.y > 158;
      gedrueckt ||= jetzt;
      return { muffin: jetzt ? tipp('sprung') : druck() };
    });
    expect(e.filter((x) => x.art === 'springt')).toHaveLength(1);
  });
});

describe('Bretter und Mauern', () => {
  test('durch ein Brett springt man von unten durch und steht dann darauf', () => {
    const welt = neueWelt(bad({ 16: reihe(1, '========') }));
    laufe(welt, 80, (i) => ({ muffin: i === 0 ? tipp('sprung') : druck('sprung') }));
    expect(welt.figuren[0].y).toBe(16 * FELD);
    expect(welt.figuren[0].amBoden).toBe(true);
  });

  test('eine Mauer hält von unten und von der Seite auf', () => {
    const welt = neueWelt(bad({ 17: reihe(1, '######'), 20: reihe(3, 'M', 12, '#') }));
    laufe(welt, 60, (i) => ({ muffin: i === 0 ? tipp('sprung') : druck('sprung') }));
    expect(welt.figuren[0].y).toBe(21 * FELD);
    laufe(welt, 200, { muffin: druck('rechts') });
    expect(welt.figuren[0].x).toBe(12 * FELD - 6);
  });

  test('nur Muffin kriecht durch einen ein Feld hohen Gang und bleibt drinnen flach', () => {
    const ziel = BEIDE.map((wer) => {
      const welt = neueWelt(bad({ 19: reihe(10, '########'), 20: reihe(3, wer === 'muffin' ? 'M' : 'B') }), [wer]);
      const f = welt.figuren[0];
      laufe(welt, 110, { [wer]: druck('rechts', 'runter') });
      laufe(welt, 30, {});
      const drin = f.kriecht;
      laufe(welt, 200, { [wer]: druck('rechts') });
      return { x: f.x, drin, kriecht: f.kriecht };
    });
    expect(ziel[0].x).toBeGreaterThan(18 * FELD);
    expect(ziel[0]).toMatchObject({ drin: true, kriecht: false });
    expect(ziel[1].x).toBeLessThan(10 * FELD);
  });
});

describe('Unten hinaus, oben herein', () => {
  const LOCH = `#${'.'.repeat(12)}${'#'.repeat(27)}`;
  const welt = (): Welt => neueWelt(bad({ 0: LOCH, 21: LOCH, 20: reihe(6, 'M') }));

  test('Figuren fallen im Kreis und nehmen ihre Spalte mit', () => {
    const w = welt();
    let oben = false;
    laufe(w, 200, () => {
      if (w.figuren[0].y < 20) oben = true;
      return {};
    });
    expect(oben).toBe(true);
    expect(w.figuren[0].x).toBe(6.5 * FELD);
  });

  test('Blasen, die eine Strömung hinunterdrückt, kommen oben wieder', () => {
    const strom = Object.fromEntries(Array.from({ length: 22 }, (_, z) => [z, 'v'.repeat(40)]));
    const w = neueWelt(bad({}, strom));
    const b = lege(w, 160, HOCH - 10);
    let sprung = false;
    let vorher = b.y;
    laufe(w, 200, () => {
      sprung ||= b.y < vorher - 100;
      vorher = b.y;
      return {};
    });
    expect(sprung).toBe(true);
  });
});

describe('Reiten', () => {
  test.each(BEIDE)('%s hüpft mit gehaltener Taste immer weiter, die Blase bleibt ganz', (wer) => {
    const w = neueWelt(bad(), [wer]);
    const b = lege(w, 160, 140);
    const f = w.figuren[0];
    f.x = 163;
    f.y = 100;
    f.amBoden = false;
    const e = laufe(w, 360, () => {
      // Festgehalten, damit nur das Hüpfen zählt
      Object.assign(b, { x: 160, y: 140, alter: 0 });
      return { [wer]: druck('sprung') };
    });
    expect(e.filter((x) => x.art === 'hupft').length).toBeGreaterThanOrEqual(4);
    expect(e.some((x) => x.art === 'platzt')).toBe(false);
    expect(w.bad.blasen).toContain(b);
  });

  test('losgelassen platzt sie beim Drauffallen', () => {
    const w = neueWelt(bad());
    lege(w, 160, 140);
    Object.assign(w.figuren[0], { x: 160, y: 110, amBoden: false });
    const e = laufe(w, 60);
    expect(e.find((x) => x.art === 'platzt')).toMatchObject({ wer: 'muffin', glied: 1 });
    expect(e.some((x) => x.art === 'hupft')).toBe(false);
  });

  test('ein Tipp genau im richtigen Moment reicht auch', () => {
    const w = neueWelt(bad());
    lege(w, 160, 140);
    const f = w.figuren[0];
    Object.assign(f, { x: 160, y: 110, amBoden: false });
    let getippt = false;
    const e = laufe(w, 40, () => {
      const jetzt = !getippt && f.y > 126;
      getippt ||= jetzt;
      return { muffin: jetzt ? tipp('sprung') : druck() };
    });
    expect(e.some((x) => x.art === 'hupft')).toBe(true);
  });

  test('verlässlich: von jeder Stelle über der Blase und aus jeder Höhe', () => {
    for (let dx = -10; dx <= 10; dx += 2) {
      for (let hoch = 20; hoch <= 60; hoch += 5) {
        const w = neueWelt(bad());
        lege(w, 160, 130);
        Object.assign(w.figuren[0], { x: 160 + dx, y: 122 - hoch, amBoden: false });
        const erstes = laufe(w, 60, { muffin: druck('sprung') }).find((x) => x.art === 'hupft' || x.art === 'platzt');
        expect(erstes?.art, `${dx} daneben, ${hoch} hoch`).toBe('hupft');
      }
    }
  });
});
