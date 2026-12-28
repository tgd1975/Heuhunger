import type { Karte } from '../src/welt/Karte';
import type { Wer } from '../src/welt/typen';
import { FELD, WERTE } from '../src/welt/werte';

/** Eine Fläche zum Stehen, Grenzen in Pixeln. */
export interface Flaeche {
  nr: number;
  zeile: number;
  y: number;
  von: number;
  bis: number;
}

export type Art = 'springen' | 'fallen' | 'reiten' | 'federn';
export interface Weg {
  ziel: Flaeche;
  art: Art;
  /** Beim Fallen: an welcher Kante es hinausgeht */
  kante?: 1 | -1;
  /** Beim Springen: von wo aus der Kopf frei ist */
  absprung?: number[];
  /** Beim Federn: wo die Feder steht */
  feder?: number;
}

const KOSTEN: Record<Art, number> = { springen: 1, fallen: 1.2, reiten: 4, federn: 1 };
/** So viele Felder hoch und weit schleudert eine Feder. */
const FEDER = { hoch: 11, weit: 7 };
const HOCH: Record<Wer, number> = { muffin: 5, brownie: 6 };
const REITHOEHE = 9;
const { spalten, zeilen } = WERTE.feld;

/** Kennt alle Flächen eines Levels und den Weg von einer zur anderen. */
export class Wegweiser {
  readonly flaechen: Flaeche[] = [];
  private readonly wege = new Map<number, Weg[]>();

  constructor(
    private readonly karte: Karte,
    wer: Wer,
  ) {
    for (let z = 1; z < zeilen; z++) this.sammle(z);
    for (const f of this.flaechen) this.wege.set(f.nr, [...this.spruenge(f, HOCH[wer]), ...this.faelle(f), ...this.federn(f)]);
  }

  /** Die Fläche unter einem Fußpunkt. */
  unter(x: number, y: number): Flaeche | undefined {
    return this.flaechen
      .filter((f) => f.y >= y - 2 && x > f.von - 6 && x < f.bis + 6)
      .sort((a, b) => a.y - b.y)[0];
  }

  /** Der erste Schritt auf dem kürzesten Weg. */
  naechster(von: Flaeche, nach: Flaeche): Weg | undefined {
    const kosten = new Map([[von.nr, 0]]);
    const erster = new Map<number, Weg | undefined>([[von.nr, undefined]]);
    const offen = [von];
    while (offen.length) {
      offen.sort((a, b) => kosten.get(a.nr)! - kosten.get(b.nr)!);
      const f = offen.shift()!;
      if (f === nach) return erster.get(f.nr);
      for (const w of this.wege.get(f.nr)!) {
        const k = kosten.get(f.nr)! + KOSTEN[w.art];
        if (k >= (kosten.get(w.ziel.nr) ?? Infinity)) continue;
        kosten.set(w.ziel.nr, k);
        erster.set(w.ziel.nr, f === von ? w : erster.get(f.nr));
        offen.push(w.ziel);
      }
    }
    return undefined;
  }

  private sammle(z: number): void {
    let von = -1;
    for (let s = 0; s <= spalten; s++) {
      const da = s < spalten && this.karte.traegt(s, z) && !this.karte.fest(s, z - 1) && !this.karte.fest(s, z - 2);
      if (da && von < 0) von = s;
      if (da || von < 0) continue;
      this.flaechen.push({ nr: this.flaechen.length, zeile: z, y: z * FELD, von: von * FELD, bis: s * FELD });
      von = -1;
    }
  }

  private federn(a: Flaeche): Weg[] {
    return this.karte.orte('F').filter((o) => o.y === a.y && o.x > a.von && o.x < a.bis).flatMap((o) =>
      this.flaechen.flatMap((b): Weg[] => {
        const hoch = a.zeile - b.zeile;
        const weit = Math.max(b.von - o.x, o.x - b.bis, 0) / FELD;
        return hoch > 0 && hoch <= FEDER.hoch && weit <= FEDER.weit && this.freiHinauf(o.x, a.y, b.y - 14) ? [{ ziel: b, art: 'federn', feder: o.x }] : [];
      }),
    );
  }

  private spruenge(a: Flaeche, hoechstens: number): Weg[] {
    return this.flaechen.flatMap((b): Weg[] => {
      const hoch = a.zeile - b.zeile;
      const luecke = Math.max(b.von - a.bis, a.von - b.bis, 0) / FELD;
      if (a === b || hoch < -6 || this.mauerDazwischen(a, b) || (hoch < 0 && this.brettImBogen(a, b))) return [];
      const weite = hoch > 4 ? 4 : hoch > 2 ? 5 : hoch >= 0 ? 6 : 8;
      const absprung = this.absprungstellen(a, b, weite * FELD);
      if (hoch <= hoechstens && luecke <= weite && (hoch > 0 || luecke > 0) && absprung.length) return [{ ziel: b, art: 'springen', absprung }];
      return hoch > hoechstens && hoch <= REITHOEHE && luecke <= 2 ? [{ ziel: b, art: 'reiten' }] : [];
    });
  }

  /** Ist über einem Fußpunkt bis zu einer Zeile hinauf keine Mauer im Weg? */
  freiHinauf(x: number, vonY: number, bisY: number): boolean {
    const [l, r] = [x - 6, x + 5.9].map((v) => Math.floor(v / FELD));
    for (let z = Math.floor((vonY - 1) / FELD); z >= Math.max(1, Math.floor(bisY / FELD)); z--) for (let s = l; s <= r; s++) if (this.karte.fest(s, z)) return false;
    return true;
  }

  /** Stellen auf a, von denen man b erreicht, ohne sich den Kopf anzustoßen. */
  private absprungstellen(a: Flaeche, b: Flaeche, weit: number): number[] {
    const stellen: number[] = [];
    const [oben, tief] = [Math.min(a.y, b.y) - 14, Math.min(a.y, b.y) - 1];
    for (let x = a.von + 2; x <= a.bis - 2; x += 4) {
      const drin = Math.min(b.bis - 6, Math.max(b.von + 6, x));
      if (Math.abs(drin - x) > weit + 12 || !this.freiHinauf(x, a.y, oben)) continue;
      const [l, r] = [x, drin].sort((p, q) => p - q);
      let frei = true;
      for (let s = Math.floor(l / FELD); s <= Math.floor(r / FELD); s++) for (const y of [oben, tief]) if (this.karte.fest(s, Math.floor(y / FELD))) frei = false;
      if (frei) stellen.push(x);
    }
    return stellen;
  }

  /** Steht zwischen zwei Flächen eine Mauer, die höher ist als beide? */
  private mauerDazwischen(a: Flaeche, b: Flaeche): boolean {
    const [l, r] = a.von < b.von ? [a, b] : [b, a];
    if (r.von < l.bis) return false;
    const oben = Math.min(a.zeile, b.zeile);
    for (let s = l.bis / FELD; s < r.von / FELD; s++) if (this.karte.fest(s, oben - 2)) return true;
    return false;
  }

  /** Hinunter in weitem Bogen: Liegt dazwischen ein höheres Brett, landet man dort. */
  private brettImBogen(a: Flaeche, b: Flaeche): boolean {
    const [von, bis] = [Math.min(a.bis, b.bis), Math.max(a.von, b.von)];
    return this.flaechen.some((c) => c.y < a.y && c.y > a.y - 46 && c.von < bis && c.bis > von);
  }

  /** Über die Kante und im Fallen unter das eigene Brett zurücklenken. */
  private zurueckUnterDasBrett(a: Flaeche, kante: 1 | -1, gerade: Flaeche | undefined): Weg[] {
    const ab = kante < 0 ? a.von - 8 : a.bis + 8;
    return this.flaechen.filter((b) => b !== gerade && b.y > a.y + 30 && (kante < 0 ? b.von > ab && b.von < a.bis : b.bis < ab && b.bis > a.von)).flatMap((b): Weg[] => {
      const schritte = 19 + (b.y - a.y - 25) / WERTE.figur.fallTempo;
      const weit = kante < 0 ? b.von - ab : ab - b.bis;
      return weit < schritte * 1.1 && (!gerade || gerade.y >= b.y) ? [{ ziel: b, art: 'fallen', kante }] : [];
    });
  }

  private faelle(a: Flaeche): Weg[] {
    return ([-1, 1] as const).flatMap((kante): Weg[] => {
      const x = kante < 0 ? a.von - 8 : a.bis + 8;
      if ([a.zeile - 1, a.zeile - 2].some((z) => this.karte.fest(Math.floor((x - kante * 6) / FELD), z))) return [];
      const ziel = this.unter(x, a.y + 3) ?? this.unter(x, 0);
      const gerade: Weg[] = ziel && ziel !== a ? [{ ziel, art: 'fallen', kante }] : [];
      return [...gerade, ...this.zurueckUnterDasBrett(a, kante, ziel)];
    });
  }
}
