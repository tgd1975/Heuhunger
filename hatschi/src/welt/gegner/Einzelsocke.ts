import type { Karte } from '../Karte';
import { bewegeX, bewegeY, laufeUm } from '../koerper';
import type { Spielfigur } from '../Spielfigur';
import type { Welt } from '../Welt';
import { FELD, WERTE } from '../werte';
import { Gegner } from './Gegner';

const W = WERTE.gegner.einzelsocke;

/** Schläft. Ist jemand auf gleicher Höhe, fährt sie auf und rennt los, bis sie niemanden mehr sieht. */
export class Einzelsocke extends Gegner {
  readonly art = 'einzelsocke';
  lage: 'schlaeft' | 'warnt' | 'rennt' = 'schlaeft';
  /** Schritte in dieser Lage. Beim Rennen: seit sie zuletzt jemanden gesehen hat. */
  uhr = 0;

  protected handle(welt: Welt): void {
    const { karte } = welt;
    const ziel = welt.figuren.find((f) => f.zustand === 'frei' && this.sieht(karte, f));
    this.uhr++;
    if (this.lage === 'schlaeft' && ziel && this.amBoden) this.wechsle('warnt', welt);
    else if (this.lage === 'warnt' && this.uhr >= W.warnzeit) {
      this.wechsle('rennt', welt);
      if (ziel) this.richtung = ziel.x < this.x ? -1 : 1;
    } else if (this.lage === 'rennt' && ziel) this.uhr = 0;
    else if (this.lage === 'rennt' && this.uhr >= W.sucht && this.amBoden && !this.gereizt) this.wechsle('schlaeft', welt);

    if (this.lage === 'rennt') this.vx = this.richtung * W.tempo * this.eile * (this.amBoden ? 1 : 0.4);
    // Geworfene Socken behalten ihren Schwung, bis sie liegen.
    else if (this.amBoden) this.vx = 0;
    this.vy = Math.min(WERTE.gegner.fallTempo, this.vy + WERTE.gegner.schwerkraft);
    const seite = this.vx;
    if (bewegeX(this, karte)) this.richtung = seite > 0 ? -1 : 1;
    bewegeY(this, karte);
    laufeUm(this);
  }

  /** Im Bogen geworfen. */
  wirf(vx: number, vy: number): this {
    Object.assign(this, { vx, vy, amBoden: false });
    this.pause = 0;
    return this;
  }

  override brichAus(x: number, y: number, karte: Karte): void {
    super.brichAus(x, y, karte);
    this.lage = 'rennt';
    this.uhr = 0;
  }

  private wechsle(lage: Einzelsocke['lage'], welt: Welt): void {
    this.lage = lage;
    this.uhr = 0;
    if (lage === 'warnt') welt.melde({ art: 'warnt', wen: this.art, x: this.x, y: this.y });
  }

  /** Gleiche Höhe und keine Mauer dazwischen. */
  private sieht(karte: Karte, f: Spielfigur): boolean {
    if (Math.abs(f.y - this.y) > W.gleicheHoehe || Math.abs(f.x - this.x) > W.sichtweite) return false;
    const zeile = Math.floor((this.y - 5) / FELD);
    const [von, bis] = [this.x, f.x].map((x) => Math.floor(x / FELD)).sort((a, b) => a - b);
    for (let s = von; s <= bis; s++) if (karte.fest(s, zeile)) return false;
    return true;
  }
}
