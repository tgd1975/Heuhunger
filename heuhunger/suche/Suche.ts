import { mitteX, unten } from '../src/welt/geometrie';
import type { Wer } from '../src/welt/typen';
import type { Welt } from '../src/welt/Welt';
import { kopiere, wuerfel } from '../tests/Erkunder';
import { friss, fuehre, halte, huepfe, laufe, nimm, spalte, zeile, type Handgriff, type Mithilfe } from './Hand';

/** Ein Teilziel, wie es sich ein Mensch vornimmt: Diese Figur soll das zustande bringen. */
export interface Teilziel {
  wer: Wer;
  was: string;
  ziel: (w: Welt) => boolean;
  /** Dorthin zieht es die Figur, als Spalte und auf Wunsch Zeile der Füße. */
  zu?: (w: Welt) => { x: number; y?: number };
  /** Je kleiner, desto näher am Ziel. Vorgabe ist der Abstand zu `zu`. */
  weite?: (w: Welt) => number;
  /** Beim Schieben: So weit läuft die Figur, sobald sie an der richtigen Seite steht. */
  schub?: number;
  /** Stillstehen und warten, bis es so weit ist, etwa bis das Boot kommt. */
  wartet?: boolean;
  mit?: Mithilfe;
  frisst?: boolean;
  runden?: number;
}

type Zufall = () => number;

/** Alles, was sich zwei Lagen unterscheidet und fürs Weiterkommen zählt. */
export function lage(w: Welt, wer: Wer[], raster = 8): string {
  const ort = (x: number, y: number): string => `${Math.round(x / raster)},${Math.round(y / raster)}`;
  return [
    ...wer.map((n) => w.hole(n)!).map((f) => `${ort(mitteX(f), unten(f))}${f.blatt ? 'B' : ''}${f.mutlos ? 'm' : ''}`),
    w.brocken.filter((b) => !b.weg).map((b) => `${b.art[0]}${b.stufe}${b.haengt ? 'h' : ''}${b.steckt ? 's' : ''}${ort(mitteX(b), unten(b))}`).sort().join(';'),
    w.schalter.map((s) => +s.an).join(''),
    w.gatter.map((g) => +(g.offen > 0)).join(''),
    w.level.gefahr && raster < 16 ? w.gefahren.phase : '',
  ].join('|');
}

export function gibGriff(wer: Wer, z: Zufall, frisst: boolean, holt: boolean): Handgriff {
  const wuerfle = (n: number): number => Math.floor(z() * n);
  const richtung = z() < 0.5 ? 1 : -1;
  const seite = richtung > 0 ? 'rechts' : 'links';
  const n = wuerfle(100);
  if (n < 24) return laufe({ richtung }, 10 + wuerfle(150), 'springt');
  if (n < 38) return laufe({ richtung }, 2 + wuerfle(24), 'geht');
  if (n < 46) return laufe({ richtung }, 20 + wuerfle(200), 'geht');
  if (n < 58) return wer === 'muffin' ? laufe({ richtung }, 10 + wuerfle(160), 'kriecht') : holt ? halte(['hoch'], 16) : laufe({ richtung }, 60, 'springt');
  if (n < 80) return huepfe(seite, [0, 0, 8, 14, 20][wuerfle(5)]);
  if (n < 85) return huepfe(undefined);
  if (n < 90) return halte([], 20 + wuerfle(70));
  if (!frisst) return laufe({ richtung }, 40 + wuerfle(100), 'springt');
  return n < 95 ? friss(wer === 'muffin' && z() < 0.4) : huepfe(z() < 0.5 ? undefined : seite, 0, 8 + wuerfle(20));
}

/** Führt einen Handgriff aus, bis er endet oder das Ziel erreicht ist. */
export function tue(w: Welt, wer: Wer, griff: Handgriff, mit: Mithilfe, ziel?: (w: Welt) => boolean): boolean {
  const zug = griff(w, w.hole(wer)!);
  for (let i = 0; i < 1200; i++) {
    const z = zug(i);
    if (!z) return false;
    fuehre(w, wer, z.tasten, z.neu ?? [], mit);
    if (ziel?.(w)) return true;
    if (w.hole(wer)!.gefangen > 0 && i > 60) return false;
  }
  return false;
}

/** Probiert mit einer Figur, bis das Teilziel erreicht ist. Zuerst geradewegs hin, dann planlos, aber gründlich. */
export function erreiche(start: Welt, t: Teilziel, saat = 1): Welt | undefined {
  if (t.ziel(start)) return start;
  const bereit = kopiere(start);
  if (!nimm(bereit, t.wer, t.mit)) return undefined;
  if (t.ziel(bereit)) return bereit;
  if (t.wartet) {
    for (let i = 0; i < 1800; i++) {
      fuehre(bereit, t.wer, [], [], t.mit);
      if (t.ziel(bereit)) return bereit;
    }
    return undefined;
  }
  const zufall = wuerfel(saat * 7919 + 13);
  if (t.zu) {
    for (const art of ['springt', 'geht', 'kriecht'] as const) {
      if (art === 'kriecht' && t.wer === 'brownie') continue;
      const w = kopiere(bereit);
      if (tue(w, t.wer, laufe({ spalte: t.zu(w).x }, 900, art), t.mit, t.ziel)) return w;
      if (t.schub !== undefined && tue(w, t.wer, laufe({ spalte: t.schub }, 1100, art === 'springt' ? 'geht' : art), t.mit, t.ziel)) return w;
    }
  }
  const weite = t.weite ?? ((w: Welt) => {
    if (!t.zu) return 0;
    const { x, y } = t.zu(w);
    return Math.abs(spalte(w, t.wer) - x) / 2 + (y === undefined ? 0 : Math.abs(zeile(w, t.wer) - y));
  });
  const lagen = [{ w: bereit, besuche: 0, weite: weite(bereit) }];
  const bekannt = new Set([lage(bereit, [t.wer])]);
  const zieht = t.zu;
  for (let runde = 0; runde < (t.runden ?? 700); runde++) {
    let wahl = lagen[Math.floor(zufall() * lagen.length)];
    for (let i = 0; i < 6; i++) {
      const o = lagen[Math.floor(zufall() * lagen.length)];
      if (o.besuche + o.weite < wahl.besuche + wahl.weite) wahl = o;
    }
    wahl.besuche++;
    const w = kopiere(wahl.w);
    for (let n = 0; n < 3; n++) {
      const griff = t.schub !== undefined && zufall() < 0.25 ? laufe({ spalte: t.schub }, 1100, t.wer === 'muffin' && zufall() < 0.5 ? 'kriecht' : 'geht')
        : zieht && zufall() < 0.15 ? laufe({ spalte: zieht(w).x }, 400, zufall() < 0.7 ? 'springt' : 'geht')
        : gibGriff(t.wer, zufall, t.frisst ?? false, true);
      if (tue(w, t.wer, griff, t.mit, t.ziel)) return w;
      const f = w.hole(t.wer)!;
      if (!f.aufBoden || f.gefangen > 0) continue;
      const k = lage(w, [t.wer]);
      if (bekannt.has(k)) continue;
      bekannt.add(k);
      lagen.push({ w: kopiere(w), besuche: 0, weite: weite(w) });
    }
  }
  return undefined;
}
