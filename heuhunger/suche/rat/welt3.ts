import { spalte, zeile } from '../Hand';
import { an, beschwere, beschwert, frissAuf, futterX, futterY, hole, leiter, nach, schafft, schiebe, stueck } from '../Teilziele';
import { BEIDE, heim, klotz, ueberMauer } from './gemeinsam';
import type { Ratgeber, Vorschlag } from './typen';

export const parkett: Ratgeber = (w) => {
  const k = stueck('kohlrabi');
  const hinten = BEIDE.filter((wer) => spalte(w, wer) < 80);
  const rat: Vorschlag[] = [];
  if (!hinten.length) return [...ueberMauer(w, 87, { von: 88, bis: 90, y: 6 }), ...heim(w, 94)];
  const b = k(w);
  if (beschwert(w, k, 'a')) return [...hinten.map((wer) => [nach(wer, 85)]), ...hinten.map((wer) => [nach(wer, 61)]), ...hinten.map((wer) => [frissAuf(w, wer, k)])];
  // Allein beißt Muffin ihn im Sprung herunter. Bis dorthin geht er von Deckung zu Deckung.
  if (b?.haengt) {
    const etappen = [47, 26].filter((x) => spalte(w, 'muffin') > x + 2).map((x) => nach('muffin', x));
    rat.push(...hinten.map((wer) => (wer === 'brownie' ? [hole(k)] : [...etappen, frissAuf(w, 'muffin', k)])));
  }
  else if (b && futterX(b) < 2) rat.push(...hinten.map((wer) => [frissAuf(w, wer, k)]));
  else if (b) {
    // In Etappen von Deckung zu Deckung, dazwischen kommen die Füße.
    for (const x of [26, 47, 61, 76].filter((ziel) => futterX(b) < ziel - 1).slice(0, 2)) {
      for (const wer of hinten) rat.push([x === 76 ? beschwere(wer, k, 'a', 76) : schiebe(wer, k, x, `Kohlrabi bis ${x}`, (v) => k(v) !== undefined && futterX(k(v)!) > x - 1)]);
    }
    for (const wer of hinten) rat.push([frissAuf(w, wer, k)]);
    for (const wer of hinten) for (const x of [61, 38, 26, 6]) rat.push([nach(wer, x)]);
  }
  for (const wer of hinten) rat.push([frissAuf(w, wer, k)]);
  return rat;
};

export const rutsche: Ratgeber = (w) => {
  const rat = klotz(w, { von: 26, bis: 38, ab: 0, rechts: 45 });
  if (an(w, 'r')) return [...rat, ...heim(w, 67)];
  if (spalte(w, 'muffin') > 25.5) rat.unshift([schafft('muffin', 'kriecht zum Riegel', (v) => an(v, 'r'), 54, 9)]);
  return [...rat, [nach('muffin', 47)]];
};

export const saugroboter: Ratgeber = (w) => {
  const u = stueck('altheu');
  if (an(w, 'D')) {
    const links = BEIDE.filter((wer) => spalte(w, wer) < 55.5);
    // Neben der Station steht ein Kasten, drei Kacheln hoch: Auch hier braucht Muffin Brownies Rücken.
    const inDerStation = spalte(w, 'muffin') > 46 && spalte(w, 'muffin') < 51 && zeile(w, 'muffin') > 8;
    if (inDerStation) return [[nach('muffin', 44)]];
    if (links.length) return [...ueberMauer(w, 45.4, { von: 47, bis: 50, y: 6 }), ...links.map((wer) => [nach(wer, 58)])];
    return [...ueberMauer(w, 60.6, { von: 62, bis: 63, y: 6 }), ...heim(w, 73)];
  }
  const rat: Vorschlag[] = [];
  // Hinter dem Kasten neben der Station kommt Muffin nur über Brownie zurück.
  if (spalte(w, 'muffin') > 50.5) rat.push([...leiter(52, 9, 'zurück auf den Kasten', (v) => zeile(v, 'muffin') < 6.2 && v.hole('muffin')!.aufBoden, { x: 50, y: 6 }), nach('muffin', 44)]);
  rat.push([schafft('muffin', 'legt den Saugroboter still', (v) => an(v, 'D'), 47, 9, { runden: 500 })]);
  if (u(w) && futterY(u(w)!) < 8.5) for (const wer of BEIDE) rat.push([schiebe(wer, u, 13, 'altes Heu hinunter', (v) => u(v) !== undefined && futterY(u(v)!) > 8.5)]);
  else for (const wer of BEIDE) rat.push([frissAuf(w, wer, u)]);
  for (const x of [13, 38, 3]) rat.push([nach('muffin', x)]);
  return rat;
};
