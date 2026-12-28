import { mitteX, unten } from '../src/welt/geometrie';
import type { Welt } from '../src/welt/Welt';
import { kopiere } from '../tests/Erkunder';
import { eingabe, spalte, zeile } from './Hand';
import type { Vorschlag } from './rat/typen';
import { RATGEBER } from './rat';
import { erreiche, lage } from './Suche';
import { frissAuf, hole, nach, stueck } from './Teilziele';

export interface Loesung {
  /** Die Welt am Ziel, oder nichts. */
  am?: Welt;
  /** Was der Reihe nach getan wurde. */
  weg: string[];
  /** Die Lagen dazwischen, mit dem Anfang. */
  ueber: Welt[];
  versuche: number;
}

/** Wartet, bis aufgefressenes Futter wieder daliegt und alles Bewegte ruht. */
function beruhige(w: Welt): Welt {
  const v = kopiere(w);
  const ruhe = eingabe([]);
  for (let i = 0; i < 240; i++) {
    const { versunken } = v as unknown as { versunken: unknown[] };
    const unruhig = versunken.length > 0 || v.brocken.some((b) => !b.weg && (b.vx !== 0 || (!b.haengt && !b.steckt && !b.schwimmt && !b.aufBoden))) || v.figuren.some((f) => f.gefangen > 0 || !f.aufBoden || f.kauZeit > 0);
    if (!unruhig || v.fertig) break;
    v.schritt(v.zuZweit ? { muffin: ruhe, brownie: ruhe } : ruhe);
    v.ereignisse = [];
  }
  return v;
}

/** Umwege, auf die man kommt, wenn der gerade Weg versperrt ist: woanders hingehen, Futter erneuern, etwas herunterholen. */
function umwege(w: Welt): Vorschlag[] {
  const orte = RATGEBER[w.level.id].orte;
  const futter = w.brocken.filter((b) => !b.weg && b.werte.nachschub && !b.steckt).map((b) => {
    const { herkunft } = w as unknown as { herkunft: Map<object, { spalte: number }> };
    const { spalte: s } = herkunft.get(b)!;
    return { b, s: stueck(b.art, s, s) };
  });
  return [
    ...futter.filter(({ b }) => b.haengt).map(({ s }) => [hole(s)]),
    ...w.figuren.flatMap((f) => [
      ...orte.filter(({ x, y }) => Math.abs(spalte(w, f.wer) - x) > 3 || Math.abs(zeile(w, f.wer) - y) > 1).map(({ x, y }) => [nach(f.wer, x, { y, runden: 250 })]),
      ...futter.map(({ s }) => [{ ...frissAuf(w, f.wer, s), runden: 250 }]),
    ]),
  ];
}

/**
 * Versucht, das Level aus dieser Lage zu schaffen. Zuerst nach dem Rat für das Level, Schritt für Schritt und
 * mit Umkehren, wenn eine Lage schon da war. Führt das nirgends hin, kommen Umwege dazu.
 * `spur` bekommt jeden Versuch als Zeile, zum Nachsehen, woran es hakt.
 */
export function loese(start: Welt, hoechstens = 90, spur?: (zeile: string) => void): Loesung {
  const { rat } = RATGEBER[start.level.id];
  const gesehen = new Set<string>();
  let versuche = 0;
  let saat = 1;
  const alle: { w: Welt; weg: string[]; ueber: Welt[] }[] = [];

  const folge = (w: Welt, v: Vorschlag): Welt | undefined => {
    let jetzt: Welt | undefined = w;
    for (const t of v) {
      jetzt = jetzt && erreiche(jetzt, t, saat++);
      if (jetzt) jetzt = beruhige(jetzt);
    }
    return jetzt;
  };

  const steige = (w: Welt, weg: string[], ueber: Welt[]): Loesung | undefined => {
    if (w.fertig) return { am: w, weg, ueber, versuche };
    const k = lage(w, ['muffin', 'brownie'], 16);
    if (gesehen.has(k)) return undefined;
    gesehen.add(k);
    alle.push({ w, weg, ueber });
    for (const v of rat(w)) {
      if (versuche >= hoechstens) return undefined;
      versuche++;
      const danach = folge(w, v);
      spur?.(`${'  '.repeat(weg.length)}${v.map((t) => `${t.wer} ${t.was}`).join(', ')}: ${danach ? beschreibe(danach) : '-'}`);
      const fertig = danach && steige(danach, [...weg, v.map((t) => `${t.wer} ${t.was}`).join(', ')], [...ueber, w]);
      if (fertig) return fertig;
    }
    return undefined;
  };

  let loesung = steige(beruhige(start), [], []);
  for (let tiefe = 0; !loesung && tiefe < 2; tiefe++) {
    hoechstens += 60;
    for (const { w, weg, ueber } of [...alle].slice(0, 12)) {
      for (const v of umwege(w)) {
        if (loesung || versuche >= hoechstens) break;
        versuche++;
        const danach = folge(w, v);
        if (danach) loesung = steige(danach, [...weg, `UMWEG ${v.map((t) => `${t.wer} ${t.was}`).join(', ')}`], [...ueber, w]);
      }
    }
  }
  return loesung ?? { weg: alle.slice(0, 6).map(({ weg }) => weg.join(' > ')), ueber: [], versuche };
}

export function beschreibe(w: Welt): string {
  return [
    ...w.figuren.map((f) => `${f.wer} ${spalte(w, f.wer).toFixed(1)}/${zeile(w, f.wer).toFixed(1)}`),
    ...w.brocken.filter((b) => !b.weg && b.art !== 'heupfropf').map((b) => `${b.art}${b.stufe}${b.haengt ? '(hängt)' : b.steckt ? '(steckt)' : ''} ${(mitteX(b) / 16 - 0.5).toFixed(1)}/${(unten(b) / 16).toFixed(1)}`),
    w.schalter.map((s) => s.zeichen + (s.an ? '+' : '-')).join(' '),
  ].join(' | ');
}
