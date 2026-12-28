import type { Wer } from '../../src/welt/typen';
import type { Welt } from '../../src/welt/Welt';
import { spalte, zeile } from '../Hand';
import { an, beisse, beschwere, beschwert, frissAuf, futterX, futterY, hole, leiter, nach, schafft, schiebe, stueck } from '../Teilziele';
import { BEIDE, boot, bootZurueck, gurke, heim, klotz, ueberMauer } from './gemeinsam';
import type { Ratgeber, Vorschlag } from './typen';

export const ueberschwemmung: Ratgeber = (w) => {
  const x = { muffin: spalte(w, 'muffin'), brownie: spalte(w, 'brownie') };
  const rat = boot(w, { ab: 0, von: 13, bis: 33, hebel: 22, bis2: 35.5 });
  if (!an(w, 'h')) return rat;
  const da = BEIDE.filter((wer) => x[wer] > 33);
  if (!an(w, 't')) return [...gurke(w, da, 58), ...da.map((wer) => [nach(wer, 43)]), ...rat];
  if (rat.length && BEIDE.some((wer) => x[wer] < 34)) return rat;
  return [...ueberMauer(w, 66.6, { von: 68, bis: 69, y: 6 }), ...da.filter((wer) => x[wer] < 62).map((wer) => [nach(wer, 64)]), ...heim(w, 91)];
};

/** Die Stationen am Kistenturm von unten nach oben, Spalte und Zeile der Füße. */
const TURM: [number, number][] = [[11, 19], [15, 17], [25, 16], [28, 13], [20, 11], [21, 7], [28, 5]];

export const kistenturm: Ratgeber = (w) => {
  const zucchini = stueck('zucchini');
  const karotte = stueck('karotte');
  const steckt = w.brocken.some((b) => b.steckt && !b.weg);
  const ort = (wer: Wer): { x: number; y: number } => ({ x: spalte(w, wer), y: zeile(w, wer) });
  const m = ort('muffin');
  const rat: Vorschlag[] = [];
  const auf = (y: number) => (v: Welt): boolean => zeile(v, 'muffin') < y + 0.2 && v.hole('muffin')!.aufBoden;
  const z = zucchini(w);
  const liegt = (v: Welt): boolean => {
    const b = zucchini(v);
    return b !== undefined && b.stufe === 0 && b.aufBoden && Math.abs(futterY(b) - 17) < 0.2 && futterX(b) > 19.5 && futterX(b) < 20.5;
  };
  const bruecke = (): void => {
    if (liegt(w)) return;
    for (const wer of BEIDE) if (z && z.stufe === 0 && Math.abs(futterY(z) - 17) < 0.2) rat.push([schiebe(wer, zucchini, 20, 'die Zucchini über die Lücke', liegt)]);
    for (const wer of BEIDE) if (z) rat.push([frissAuf(w, wer, zucchini)]);
  };
  // Muffins nächster Schritt nach oben.
  if (m.y > 19.5) rat.push(leiter(m.x < 11 ? 8.7 : 13.8, 22, 'auf die Kiste', auf(19), { x: 11, y: 19 }));
  else if (m.y > 16.5 && m.x < 19) {
    if (m.y > 17.5) rat.push([nach('muffin', 14.5, { y: 17 })]);
    bruecke();
    if (liegt(w)) rat.push([nach('muffin', 25, { y: 16 })]);
  } else if (m.y > 13.5 && m.x > 21) {
    rat.push(leiter(25.2, 16, 'auf das Bord', auf(13), { x: 28, y: 13 }), [nach('muffin', 25, { y: 16 })]);
  } else if (m.y > 11.5) rat.push([schafft('muffin', 'springt hinüber', auf(11), 22, 11)]);
  else if (m.y > 7.5) rat.push(leiter(24, 11, 'auf das mittlere Bord', auf(7), { x: 21.6, y: 7 }, true), leiter(22, 11, 'auf das mittlere Bord', auf(7), { x: 21.6, y: 7 }, true));
  else if (!steckt) {
    const c = karotte(w);
    if (c && c.stufe === 0 && futterY(c) < 7.2) rat.push([schiebe('muffin', karotte, 14, 'die Karotte ins Loch', (v) => v.brocken.some((b) => b.steckt && !b.weg))]);
    for (const wer of BEIDE) rat.push([frissAuf(w, wer, karotte)]);
  } else rat.push(...heim(w, 28, BEIDE.filter((wer) => zeile(w, wer) < 7.3)));
  // Ist Brownie zu weit unten, steigt sie ein Stück nach.
  const b = ort('brownie');
  if (steckt && b.y > 7.3 && b.y < 11.3) rat.push([schafft('brownie', 'steigt auf die Karotte', (v) => zeile(v, 'brownie') < 8.5 && v.hole('brownie')!.aufBoden, 16.5, 8), nach('brownie', 19, { y: 7, genau: 1.5 })]);
  for (const [x, y] of TURM) if (y < b.y - 0.5 && y > 10) rat.push([nach('brownie', x, { y, genau: 1.5 })]);
  if (b.y > 16.5) bruecke();
  return rat;
};

export const dreiGaenge: Ratgeber = (w) => {
  const rat: Vorschlag[] = [];
  const m = spalte(w, 'muffin');
  if (!an(w, 'r')) {
    rat.push([schafft('muffin', 'kriecht zum Riegel', (v) => an(v, 'r'), 38, 9)]);
    for (const [x, y] of [[30, 9], [29.5, 5], [23.5, 5], [22.5, 7], [16, 7]] as const) if (m < x - 1 || m > 30) rat.push([nach('muffin', x, { y, genau: 1 })]);
    return rat;
  }
  const links = BEIDE.filter((wer) => spalte(w, wer) < 36.5);
  if (links.includes('brownie')) rat.push([nach('brownie', 12.5, { y: 3 }), nach('brownie', 38)], [nach('brownie', 38)]);
  if (links.includes('muffin')) {
    rat.push([nach('muffin', 38)]);
    for (const [x, y] of [[30, 9], [29.5, 5], [23.5, 5], [22.5, 7], [16, 7], [12, 3]] as const) rat.push([nach('muffin', x, { y, genau: 1 })]);
  }
  if (!an(w, 'h')) rat.push([schafft('brownie', 'zieht den Hebel', (v) => an(v, 'h'), 68, 9, { runden: 1500 })]);
  if (links.length) return rat;
  const vor = BEIDE.filter((wer) => spalte(w, wer) < 66);
  return [...rat, ...vor.map((wer) => [nach(wer, 72, { runden: 1500 })]), ...ueberMauer(w, 73.6, { von: 75, bis: 77, y: 6 }), ...heim(w, 90)];
};

const FLUSS = { ab: 41, von: 61, bis: 78, hebel: 70, bis2: 80 };

export const heusack: Ratgeber = (w) => {
  const k = stueck('kohlrabi');
  const x = { muffin: spalte(w, 'muffin'), brownie: spalte(w, 'brownie') };
  const vorn = BEIDE.filter((wer) => x[wer] < 26);
  const rat: Vorschlag[] = [];
  if (vorn.length) {
    const b = k(w);
    if (w.gatter[0].rastet || beschwert(w, k, 'a')) rat.push(...vorn.map((wer) => [nach(wer, 28)]));
    if (!vorn.includes('muffin')) {
      // Brownie kommt mit dem Kohlrabi nicht durch den Gang: Sie hält Muffin das Gatter auf, er schiebt.
      if (x.muffin > 60.5) return [bootZurueck('muffin', FLUSS), ...rat];
      if (x.muffin >= 40) return [[nach('muffin', 30)], [nach('muffin', 47, { y: 4, genau: 2 }), nach('muffin', 30)], ...rat];
      return [...rat, [nach('brownie', 22, { genau: 0.5 }), nach('muffin', 18)]];
    }
    if (b?.haengt) rat.push([vorn.includes('brownie') ? hole(k) : frissAuf(w, 'muffin', k)]);
    else if (b) {
      if (b.stufe === 0) for (const wer of vorn) rat.push([beisse(wer, k, 1)]);
      else rat.push([beschwere('muffin', k, 'a', 22)]);
      for (const wer of vorn) rat.push([frissAuf(w, wer, k)]);
    }
    return rat;
  }
  const klettern = klotz(w, { von: 42, bis: 50, ab: 26, rechts: 53 });
  if (klettern.length) return [...BEIDE.filter((wer) => x[wer] > 60.5).map((wer) => bootZurueck(wer, FLUSS)), ...klettern];
  const mitte = BEIDE.filter((wer) => x[wer] < 60.5);
  if (!an(w, 'h') || BEIDE.some((wer) => x[wer] < 78.5)) rat.push(...boot(w, FLUSS));
  if (mitte.length) rat.push(...mitte.map((wer) => [nach(wer, 56)]));
  if (rat.length && BEIDE.some((wer) => x[wer] < 78.5)) return rat;
  const garten = BEIDE.flatMap((wer) => [106, 96, 91, 84].filter((ziel) => x[wer] < ziel - 1).map((ziel) => [nach(wer, ziel, { genau: 1.2 })]));
  return [...heim(w, 112), ...garten, ...rat];
};
