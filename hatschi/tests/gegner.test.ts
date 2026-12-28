import { describe, expect, test } from 'vitest';
import { Einzelsocke } from '../src/welt/gegner/Einzelsocke';
import { Flankerl } from '../src/welt/gegner/Flankerl';
import { Kluppe } from '../src/welt/gegner/Kluppe';
import { Sockenkoenig } from '../src/welt/gegner/Sockenkoenig';
import { Kette } from '../src/welt/blasen/Kette';
import type { Welt } from '../src/welt/Welt';
import { BREIT, FELD, WERTE } from '../src/welt/werte';
import { bad, druck, laufe, neueWelt, reihe, tipp } from './hilfen';

/** Niest so lange, bis so viele Blasen am König kleben. Er bleibt dabei stehen. */
function klebeVoll(w: Welt, k: Sockenkoenig, anzahl: number): void {
  const f = w.figuren[0];
  for (let i = 0; i < anzahl; i++) {
    Object.assign(f, { x: k.x - 60, y: 168, blick: 1, niespause: 0, unverwundbar: 999 });
    laufe(w, 1, { [f.wer]: tipp('niesen') });
    laufe(w, 24, () => {
      Object.assign(k, { x: 200, lage: 'geht', uhr: 0 });
      return {};
    });
  }
}

describe('Flankerl', () => {
  test('prallt überall ab und kommt in jede Ecke seines Raums', () => {
    const w = neueWelt(bad({ 6: reihe(1, '='.repeat(38)), 10: reihe(20, 'f') }));
    const g = w.gegner[0] as Flankerl;
    w.figuren[0].unverwundbar = 99999;
    const [xs, ys]: [number[], number[]] = [[], []];
    laufe(w, 3000, () => {
      xs.push(g.x);
      ys.push(g.y);
      return {};
    });
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(7 * FELD);
    expect(Math.max(...ys)).toBeLessThanOrEqual(21 * FELD);
    expect(Math.min(...xs)).toBeLessThan(20);
    expect(Math.max(...xs)).toBeGreaterThan(BREIT - 20);
  });

  test('bricht er mitten in einem Brett aus, fliegt er trotzdem weiter', () => {
    const w = neueWelt(bad({ 10: reihe(1, '='.repeat(38)), 15: reihe(20, 'f') }));
    const g = w.gegner[0];
    g.brichAus(100, 10 * FELD + 2, w.karte);
    const [x, y] = [g.x, g.y];
    laufe(w, 120);
    expect(Math.hypot(g.x - x, g.y - y)).toBeGreaterThan(5);
  });
});

describe('Einzelsocke', () => {
  const welt = (): Welt => neueWelt(bad({ 16: reihe(20, '='.repeat(10)), 15: reihe(28, 's') }));

  test('schläft, solange niemand auf gleicher Höhe ist', () => {
    const w = welt();
    laufe(w, 400);
    expect((w.gegner[0] as Einzelsocke).lage).toBe('schlaeft');
    expect(w.gegner[0].x).toBe(28.5 * FELD);
  });

  test('sieht sie jemanden, warnt sie zuerst und rennt dann los, aber langsamer als jede Figur', () => {
    const w = welt();
    laufe(w, WERTE.gegner.startPause + 1);
    Object.assign(w.figuren[0], { x: 21 * FELD, y: 16 * FELD, unverwundbar: 999 });
    const e = laufe(w, 3);
    const s = w.gegner[0] as Einzelsocke;
    expect(e.some((x) => x.art === 'warnt')).toBe(true);
    expect(s.lage).toBe('warnt');
    expect(s.x).toBe(28.5 * FELD);
    laufe(w, WERTE.gegner.einzelsocke.warnzeit + 10);
    expect(s.lage).toBe('rennt');
    expect(s.x).toBeLessThan(28.5 * FELD);
    expect(WERTE.gegner.einzelsocke.tempo).toBeLessThan(WERTE.figur.muffin.tempo);
  });
});

describe('Kluppe', () => {
  const welt = (): Welt => neueWelt(bad({ 5: reihe(15, '~~~~~k~~~~') }));

  test('schnalzt nach der Ankündigung gerade herunter und zieht sich wieder hinauf', () => {
    const w = welt();
    const k = w.gegner[0] as Kluppe;
    Object.assign(w.figuren[0], { x: 20.5 * FELD, unverwundbar: 9999 });
    const e = laufe(w, WERTE.gegner.startPause + WERTE.gegner.kluppe.ruhe + 5);
    expect(e.some((x) => x.art === 'warnt')).toBe(true);
    expect(k.y).toBe(k.daheim.y);
    laufe(w, 80);
    expect(k.x).toBe(20.5 * FELD);
    expect(k.lage).toBe('liegt');
    expect(k.y).toBe(21 * FELD);
    w.figuren[0].x = 40;
    laufe(w, 300);
    expect(k).toMatchObject({ lage: 'haengt', y: k.daheim.y });
  });

  test('ist niemand darunter, bleibt sie hängen', () => {
    const w = welt();
    laufe(w, 400);
    expect((w.gegner[0] as Kluppe).lage).toBe('haengt');
  });
});

describe('Sockenkönig', () => {
  const welt = (): { w: Welt; k: Sockenkoenig } => {
    const w = neueWelt(bad({ 20: reihe(5, 'M', 25, 'K') }));
    return { w, k: w.gegner[0] as Sockenkoenig };
  };

  test('passt in keine Blase, aber sie bleiben an ihm kleben und wandern mit', () => {
    const { w, k } = welt();
    klebeVoll(w, k, 4);
    expect(k.gefangen).toBe(false);
    expect(k.kleben).toBe(4);
    const [b] = w.bad.blasen.filter((x) => x.haftet);
    const versatz = b.x - k.x;
    laufe(w, 1);
    expect(b.x - k.x).toBeCloseTo(versatz);
  });

  test('in einer Kette tut jede Blase mehr weh, einzeln immer gleich', () => {
    const schaden = (zusammen: boolean): number => {
      const { w, k } = welt();
      klebeVoll(w, k, 6);
      const blasen = w.bad.blasen.filter((x) => x.haftet);
      if (zusammen) w.bad.platze(blasen[0], new Kette('muffin'));
      // Einzeln: jede mit ihrer eigenen Kette, ohne dass die Nachbarinnen zünden
      else blasen.forEach(() => k.verletze(w, new Kette('muffin').zaehleSchlag(WERTE.grosse.schadenKlein), new Kette('muffin')));
      laufe(w, 60);
      return k.voll - k.leben;
    };
    expect(schaden(false)).toBe(6 * WERTE.grosse.schadenKlein);
    expect(schaden(true)).toBeGreaterThan(1.5 * schaden(false));
  });

  test('kündigt Sprung und Wurf lange genug an und landet, wo der Schatten war', () => {
    const { w, k } = welt();
    w.figuren[0].unverwundbar = 99999;
    const lagen: string[] = [];
    let ziel = 0;
    laufe(w, 1500, () => {
      if (lagen.at(-1) !== k.lage) {
        if (k.lage === 'landet') expect(Math.abs(k.x - ziel)).toBeLessThan(3);
        lagen.push(k.lage);
      }
      if (k.lage === 'duckt') ziel = k.zielX;
      return {};
    });
    expect(lagen.join()).toContain('duckt,springt,landet');
    expect(lagen.join()).toContain('holt,wirft');
    expect(WERTE.sockenkoenig.duckZeit / WERTE.sockenkoenig.wuetendFaktor).toBeGreaterThan(30);
    expect(w.gegner.filter((g) => g.art === 'einzelsocke').length).toBeGreaterThan(0);
  });

  test('besiegt lässt er alles fliegen, und das Level ist geschafft', () => {
    const { w, k } = welt();
    k.leben = 1;
    const kette = new Kette('muffin');
    k.verletze(w, 5, kette);
    const e = laufe(w, 200);
    expect(e.some((x) => x.art === 'besiegt')).toBe(true);
    expect(w.gegner).toHaveLength(0);
    expect(e.filter((x) => x.art === 'futter').length).toBeGreaterThan(8);
    expect(w.punkte.muffin).toBeGreaterThanOrEqual(WERTE.grosse.siegpunkte);
  });

  test('erwischt er jemanden, geht er erst einmal weg', () => {
    const { w, k } = welt();
    Object.assign(k, { x: 60 });
    Object.assign(w.figuren[0], { x: 60, y: 168 });
    laufe(w, 200, { muffin: druck() });
    expect(w.figuren[0].herzen).toBe(2);
    expect(k.x).toBeGreaterThan(110);
  });
});
