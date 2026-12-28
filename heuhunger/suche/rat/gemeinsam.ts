import type { Wer } from '../../src/welt/typen';
import type { Welt } from '../../src/welt/Welt';
import { spalte, zeile } from '../Hand';
import { an, beisse, frissAuf, futterX, futterY, hole, leiter, nach, schafft, schiebe, stueck, type Stueck } from '../Teilziele';
import type { Vorschlag } from './typen';

/** Was in mehreren Leveln vorkommt: Mauern, Klötze, Boote, Gurken. */

export const BEIDE: Wer[] = ['muffin', 'brownie'];

/** Wer noch nicht dort ist, geht zum Heu. */
export const heim = (w: Welt, x: number, dieHier = BEIDE): Vorschlag[] =>
  dieHier.filter((wer) => Math.abs(spalte(w, wer) - x) > 0.9).map((wer) => [schafft(wer, 'geht zum Heu', (v) => v.fertig || (Math.abs(spalte(v, wer) - x) < 0.8 && v.hole(wer)!.aufBoden), x)]);

/** Eine Mauer, drei Kacheln hoch: Brownie springt hinauf, Muffin steigt über sie. `fuss`: dort steht Brownie. */
export function ueberMauer(w: Welt, fuss: number, mauer: { von: number; bis: number; y: number }): Vorschlag[] {
  const rat: Vorschlag[] = [];
  const m = spalte(w, 'muffin');
  const oben = zeile(w, 'muffin') < mauer.y + 0.2 && m > mauer.von - 1 && m < mauer.bis + 1;
  if (oben) rat.push([nach('muffin', mauer.bis + 2.5)]);
  else if (m < mauer.von) {
    rat.push(leiter(fuss, 9, 'auf die Mauer', (v) => zeile(v, 'muffin') < mauer.y + 0.2 && spalte(v, 'muffin') > mauer.von - 1 && v.hole('muffin')!.aufBoden, { x: mauer.von + 0.5, y: mauer.y }));
  }
  if (m > mauer.von - 1 && spalte(w, 'brownie') < mauer.bis + 1) rat.push([nach('brownie', mauer.bis + 2.5)]);
  return rat;
}

/** Die Gurke wird angebissen, passt dann durch den Spalt und rollt in die Glocke. */
export function gurke(w: Welt, helfer: Wer[], glocke: number): Vorschlag[] {
  const g = stueck('gurke');
  return helfer.flatMap((wer) => [
    ...(g(w)?.stufe === 1 ? [[schiebe(wer, g, glocke, 'die Gurke in die Glocke', (v) => an(v, 't'))]] : g(w) ? [[beisse(wer, g, 1)]] : []),
    [frissAuf(w, wer, g)],
  ]);
}

export interface Klotz {
  /** Linker und rechter Rand der Fläche oben, Zeile der Füße 4. */
  von: number;
  bis: number;
  /** So weit nach links reicht der Abschnitt davor. */
  ab: number;
  /** Ab hier ist man wieder unten auf der rechten Seite. */
  rechts: number;
}

/**
 * Der hohe Klotz: Die Süßkartoffel und Brownie heben Muffin hinauf, er schickt die Karotte zurück,
 * über sie kommt Brownie nach. Von rechts geht es jederzeit allein wieder hinauf.
 */
export function klotz(w: Welt, k: Klotz): Vorschlag[] {
  const kartoffel = stueck('suesskartoffel');
  const karotte = stueck('karotte');
  const rat: Vorschlag[] = [];
  const steckt = w.brocken.some((b) => b.steckt && !b.weg);
  const links = BEIDE.filter((wer) => spalte(w, wer) > k.ab && spalte(w, wer) < k.von + 0.2 && zeile(w, wer) > 5);
  const drueber = BEIDE.filter((wer) => spalte(w, wer) > k.ab && !links.includes(wer));
  if (!links.length) return [];
  if (steckt) {
    if (links.includes('brownie')) rat.push([schafft('brownie', 'steigt über die Karotte', (v) => zeile(v, 'brownie') < 4.2 && spalte(v, 'brownie') > k.von - 0.8, k.von + 2, 4)]);
    if (links.includes('muffin')) {
      const hinauf = { x: k.von + 2, y: 4 };
      const oben = (v: Welt): boolean => zeile(v, 'muffin') < 4.2 && spalte(v, 'muffin') > k.von - 0.8 && v.hole('muffin')!.aufBoden;
      rat.unshift([schafft('muffin', 'steigt über die Karotte', oben, hinauf.x, 4, { runden: 250 })], leiter(k.von - 1.8, 9, 'auf den Klotz', oben, hinauf));
      // Liegt noch ein Rest Süßkartoffel an der Wand, steht Brownie eben darauf.
      if (kartoffel(w)?.stufe === 1) rat.push(leiter(k.von - 1.8, 8.45, 'auf den Klotz', oben, hinauf));
      if (kartoffel(w)) rat.push([frissAuf(w, 'muffin', kartoffel)]);
    }
    return rat;
  }
  const c = karotte(w);
  if (c) {
    const gut = c.stufe === 0 && futterY(c) < 4.2;
    for (const wer of drueber) {
      if (gut) rat.push([schiebe(wer, karotte, k.von - 3, 'die Karotte ins Loch', (v) => v.brocken.some((b) => b.steckt && !b.weg))]);
      rat.push([frissAuf(w, wer, karotte)]);
    }
    if (!gut && futterX(c) < k.von) for (const wer of links) rat.push([frissAuf(w, wer, karotte)]);
  }
  if (links.length === 2 && kartoffel(w)) {
    const s = kartoffel(w)!;
    const da = futterX(s) > k.von - 1.62 && s.stufe === 0;
    const oben = (v: Welt): boolean => zeile(v, 'muffin') < 4.2 && spalte(v, 'muffin') > k.von - 0.8 && v.hole('muffin')!.aufBoden;
    if (da) {
      rat.push([
        nach('brownie', k.von - 1.6, { y: 8, genau: 0.6 }),
        { wer: 'muffin', was: 'steigt auf Brownie', ziel: (v) => v.hole('muffin')!.traeger === v.hole('brownie'), zu: () => ({ x: k.von - 1.6, y: 7.2 }), runden: 400 },
        { wer: 'muffin', was: 'springt auf den Klotz', ziel: oben, zu: () => ({ x: k.von + 0.5, y: 4 }), mit: 'maennchen', runden: 400 },
      ]);
    }
    if (s.stufe === 0 && !da) {
      for (const wer of BEIDE) rat.push([nach(wer === 'muffin' ? 'brownie' : 'muffin', futterX(s) - 4, { genau: 1 }), { ...schiebe(wer, kartoffel, k.von - 0.9, 'gemeinsam die Süßkartoffel', (v) => kartoffel(v) !== undefined && futterX(kartoffel(v)!) > k.von - 1.62, 'folgt'), schub: k.von }]);
    }
    for (const wer of links) rat.push([frissAuf(w, wer, kartoffel)]);
  }
  // Fehlt der Kartoffel eine helfende Pfote, muss die andere Figur zurück.
  if (links.length === 1) for (const wer of drueber) rat.push([nach(wer, k.von - 4, { y: 9 })]);
  return rat;
}

export interface Fluss {
  ab: number;
  von: number;
  bis: number;
  hebel: number;
  bis2: number;
}

/** Paprika holen, anbeißen, ins Wasser schieben, und dann fährt eine Figur nach der anderen hinüber. */
export function boot(w: Welt, f: Fluss): Vorschlag[] {
  const p: Stueck = stueck('paprika');
  const b = p(w);
  const rat: Vorschlag[] = [];
  const x = { muffin: spalte(w, 'muffin'), brownie: spalte(w, 'brownie') };
  const links = BEIDE.filter((wer) => x[wer] > f.ab && x[wer] < f.von + 0.3);
  const faehrt = (wer: Wer): boolean => x[wer] > f.von - 0.5 && x[wer] < f.bis + 0.5;
  if (b && !b.boot) {
    if (b.haengt && links.includes('brownie')) rat.push([hole(p)]);
    for (const wer of links) {
      if (b.stufe === 0 && !(b.haengt && links.includes('brownie'))) rat.push([beisse(wer, p, 1)]);
      if (b.stufe === 1) rat.push([schiebe(wer, p, f.von + 1.5, 'das Boot ins Wasser', (v) => p(v)?.boot === true)]);
      if (!b.schwimmt) rat.push([frissAuf(w, wer, p)]);
    }
  }
  if (b?.boot) {
    if (!an(w, 'h')) {
      rat.push([schafft('brownie', 'steigt ins Boot', (v) => v.hole('brownie')!.traeger === p(v), futterX(b), undefined, { zu: (v) => ({ x: p(v) ? futterX(p(v)!) : f.von }), runden: 400 }), schafft('brownie', 'fährt zum Hebel und zieht', (v) => an(v, 'h'), f.hebel)]);
    }
    for (const wer of BEIDE.filter((n) => links.includes(n) || faehrt(n))) rat.push([...(faehrt(wer) ? [] : steigeEin(wer, f.von - 1, 1)), nach(wer, f.bis2)]);
  }
  return rat;
}

/** Am Ufer warten, bis das leere Boot kommt, und einsteigen. */
function steigeEin(wer: Wer, ufer: number, richtung: 1 | -1): Vorschlag {
  const p: Stueck = stueck('paprika');
  return [
    nach(wer, ufer, { genau: 1 }),
    { wer, was: 'wartet auf das Boot', wartet: true, ziel: (v) => p(v) !== undefined && Math.abs(futterX(p(v)!) - ufer) < 3 },
    { wer, was: 'steigt ein', ziel: (v) => p(v) !== undefined && v.hole(wer)!.traeger === p(v), zu: (v) => ({ x: p(v) ? futterX(p(v)!) : ufer + richtung * 2 }), runden: 300 },
  ];
}

/** Wer schon drüben ist und gebraucht wird, fährt mit dem Boot wieder zurück. */
export const bootZurueck = (wer: Wer, f: Fluss): Vorschlag => [...steigeEin(wer, f.bis + 1.6, -1), nach(wer, f.von - 2)];
