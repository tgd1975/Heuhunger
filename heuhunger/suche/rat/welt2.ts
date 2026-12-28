import { spalte, zeile } from '../Hand';
import { an, beisse, beschwere, beschwert, frissAuf, futterX, hole, leiter, nach, schafft, schiebe, stueck, type Stueck } from '../Teilziele';
import { BEIDE, gurke, heim } from './gemeinsam';
import type { Ratgeber, Vorschlag } from './typen';

export const hausTreffen: Ratgeber = (w) => {
  if (w.getrennt) return [[schafft('brownie', 'trifft Muffin', (v) => !v.getrennt, 20)]];
  const [m, b] = BEIDE.map((wer) => spalte(w, wer));
  const rat: Vorschlag[] = [];
  if (!an(w, 'r')) return [[schafft('muffin', 'kriecht zum Riegel', (v) => an(v, 'r'), 34)]];
  if (m > 43.4 && b > 43.4) return heim(w, 61);
  if (m < 43.4) rat.push(leiter(38.7, 9, 'hinüber', (v) => spalte(v, 'muffin') > 40 && zeile(v, 'muffin') < 6.1 && v.hole('muffin')!.aufBoden, { x: 41, y: 6 }));
  if (m > 39.6 && m < 43.4 && zeile(w, 'muffin') < 6.1) rat.unshift([nach('muffin', 45)]);
  if (b < 43.4 && m > 43.4) rat.push([nach('brownie', 45)]);
  return rat;
};

/** 2-2: Abschnitte zwischen den Gattern. */
const abschnitt = (x: number): number => (x < 22 ? 0 : x < 37 ? 1 : x < 55 ? 2 : 3);

export const zweiPlatten: Ratgeber = (w) => {
  const k1 = stueck('kohlrabi', 0, 20);
  const k2 = stueck('kohlrabi', 40, 50);
  const wo = { muffin: abschnitt(spalte(w, 'muffin')), brownie: abschnitt(spalte(w, 'brownie')) };
  const rat: Vorschlag[] = [];
  if (wo.muffin === 3 && wo.brownie === 3) return heim(w, 67);
  const in_ = (s: Stueck): number => (s(w) ? abschnitt(futterX(s(w)!)) : -1);

  // Hinter Gatter 2 fehlt noch jemand.
  const hinten = BEIDE.filter((wer) => wo[wer] < 2);
  if (hinten.length) {
    if (w.gatter[1].rastet || beschwert(w, k1, 'b')) for (const wer of hinten.filter((x) => wo[x] === 1)) rat.push([nach(wer, 39.5)]);
    if ((w.gatter[0].rastet || beschwert(w, k1, 'a')) && wo.brownie === 0) rat.push([nach('brownie', 24)]);
    const k = k1(w);
    if (k && in_(k1) === 0) {
      const da = hinten.filter((wer) => wo[wer] === 0);
      if (k.haengt && wo.brownie === 0) rat.push([hole(k1)]);
      else if (k.haengt && wo.muffin === 0) rat.push([frissAuf(w, 'muffin', k1)]);
      else {
        for (const wer of da) if (k.stufe === 0) rat.push([beisse(wer, k1, 1)]);
        if (wo.brownie === 0) for (const wer of da) rat.push([beschwere(wer, k1, 'a', 18)]);
        if (wo.brownie !== 0 && wo.muffin === 0) rat.push([schiebe('muffin', k1, 24, 'durch den Spalt', (v) => k1(v) !== undefined && futterX(k1(v)!) > 23)]);
        for (const wer of da) rat.push([frissAuf(w, wer, k1)]);
      }
    }
    if (k && in_(k1) === 1 && wo.muffin <= 1) {
      if (wo.brownie !== 0) rat.push([beschwere('muffin', k1, 'b', 33)]);
      rat.push([frissAuf(w, 'muffin', k1)]);
    }
    if (wo.muffin === 1) rat.push([nach('muffin', 18)]);
    if (wo.muffin === 0 && wo.brownie === 0 && !k) rat.push([nach('muffin', 18), nach('brownie', 24)]);
    // Muffin ist vorausgegangen: Brownie hält ihm das Gatter auf, damit er mit dem Kohlrabi nachhelfen kann.
    if (wo.muffin === 2 && wo.brownie === 1) rat.push([nach('brownie', 33, { genau: 0.5 }), nach('muffin', 28)]);
    if (wo.muffin === 3) rat.push([nach('muffin', 45)]);
  }
  // Gatter 3 braucht den ganzen Kohlrabi.
  const mitte = BEIDE.filter((wer) => wo[wer] === 2);
  if (mitte.length) {
    if (w.gatter[2].rastet || beschwert(w, k2, 'c')) for (const wer of mitte) rat.push([nach(wer, 57)]);
    const k = k2(w);
    if (k?.haengt) rat.push(wo.brownie === 2 ? [hole(k2)] : [frissAuf(w, 'muffin', k2)]);
    else if (k) {
      if (k.stufe === 0) for (const wer of mitte) rat.push([beschwere(wer, k2, 'c', 51)]);
      for (const wer of mitte) rat.push([frissAuf(w, wer, k2)]);
    }
  }
  return rat;
};

export const gurkenrennen: Ratgeber = (w) => {
  const links = BEIDE.filter((wer) => spalte(w, wer) < 27);
  if (!an(w, 't')) return gurke(w, links, 25);
  const rat: Vorschlag[] = an(w, 'h') ? [] : [[schafft('brownie', 'zieht den Hebel', (v) => an(v, 'h'), 56, 9, { runden: 1500 })]];
  return [...rat, ...heim(w, 75), ...links.map((wer) => [nach(wer, 32)])];
};
