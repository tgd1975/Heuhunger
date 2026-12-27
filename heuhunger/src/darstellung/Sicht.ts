import type * as Phaser from 'phaser';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import type { Gatter, Roboter, Schalter } from '../welt/Dinge';
import { KACHEL, mitteX, unten } from '../welt/geometrie';
import type { Welt } from '../welt/Welt';
import { EBENE } from './ebenen';
import { verteileMarken } from './marken';
import type { Stempel } from './Stempel';

type Punkt = { x: number; y: number };

/** Was nur Muffin beim Sondieren und nur Brownie beim Schnuppern merkt. */
export class Sicht {
  private uhr = 0;
  private readonly stift: Phaser.GameObjects.Graphics;
  private readonly marken: Map<string, number>;
  private routen: { von: number; bis: number; y: number }[] = [];
  private routenAlter = Infinity;

  constructor(
    szene: Phaser.Scene,
    private readonly welt: Welt,
    private readonly stempel: Stempel,
  ) {
    this.marken = verteileMarken(welt.level);
    this.stift = szene.add.graphics().setDepth(EBENE.sicht);
  }

  zeichne(dt: number): void {
    this.uhr += dt;
    this.stift.clear();
    if (this.welt.sondiert > 0) {
      this.stift.setAlpha(ausklang(this.welt.sondiert, this.uhr));
      this.verbindungen();
      this.roboterrouten(dt);
    } else this.routenAlter = Infinity;
    if (this.welt.geschnuppert > 0) this.duft(ausklang(this.welt.geschnuppert, this.uhr));
  }

  // --- Muffin ------------------------------------------------------------------

  private verbindungen(): void {
    for (const [zeichen, ziele] of Object.entries(this.welt.level.verbindungen ?? {})) {
      const quellen = this.welt.schalter.filter((s) => s.zeichen === zeichen);
      for (const ziffer of ziele) {
        const farbe = FARBE.marken[(this.marken.get(ziffer) ?? 1) - 1];
        for (const q of quellen) for (const z of this.ziele(ziffer)) this.strich(mitteSchalter(q), z, farbe);
      }
    }
  }

  private ziele(ziffer: string): Punkt[] {
    const gatter = this.welt.gatter.filter((g) => g.ziffer === ziffer).map(mitteGatter);
    const stege = this.welt.stege.filter((s) => s.ziffer === ziffer);
    if (stege.length === 0) return gatter;
    const mitte = { x: stege.reduce((n, s) => n + mitteX(s), 0) / stege.length, y: stege[0].y + 2 };
    if (!stege[0].da) {
      // Wo der Steg erscheinen wird.
      this.stift.fillStyle(FARBE.marken[(this.marken.get(ziffer) ?? 1) - 1], 0.6);
      for (const s of stege) for (let x = 0; x < s.b; x += 4) this.stift.fillRect(s.x + x, s.y, 2, 1).fillRect(s.x + x + 2, s.y + 3, 2, 1);
    }
    return [...gatter, mitte];
  }

  /** Wandernde Striche, damit man die Richtung vom Schalter zum Ziel sieht. */
  private strich(a: Punkt, b: Punkt, farbe: number): void {
    const weite = Math.hypot(b.x - a.x, b.y - a.y);
    const versatz = (this.uhr * 14) % 8;
    for (let d = versatz; d < weite; d += 1) {
      if ((d - versatz) % 8 >= 4) continue;
      const x = Math.round(a.x + ((b.x - a.x) * d) / weite);
      const y = Math.round(a.y + ((b.y - a.y) * d) / weite);
      this.stift.fillStyle(FARBE.dunkel, 0.7).fillRect(x, y + 1, 1, 1).fillStyle(farbe).fillRect(x, y, 1, 1);
    }
  }

  private roboterrouten(dt: number): void {
    this.routenAlter += dt;
    if (this.routenAlter > 0.5) {
      this.routenAlter = 0;
      this.routen = this.welt.roboter.filter((r) => r.an).map((r) => this.route(r));
    }
    this.stift.fillStyle(FARBE.warnung);
    for (const { von, bis, y } of this.routen) {
      for (let x = von + (Math.floor(this.uhr * 10) % 6); x < bis; x += 6) this.stift.fillRect(x, y, 3, 1);
      for (let i = 0; i < 4; i++) this.stift.fillRect(von + i, y - i, 1, i * 2 + 1).fillRect(bis - i, y - i, 1, i * 2 + 1);
    }
  }

  /** Tastet den Boden in beide Richtungen ab, so wie der Roboter selbst fährt. */
  private route(r: Roboter): { von: number; bis: number; y: number } {
    const { physik, karte } = this.welt;
    const geht = (x: number): boolean => {
      const koerper = { x: x - 1, y: r.y, b: r.b + 2, h: r.h };
      const traegt = [x, x + r.b - 4].every((k) => karte.feste({ x: k, y: unten(r) + 1, b: 4, h: 4 }).length > 0);
      return traegt && physik.feste(undefined, koerper).length === 0;
    };
    let von = r.x;
    let bis = r.x;
    while (von > r.x - 100 * KACHEL && geht(von - 4)) von -= 4;
    while (bis < r.x + 100 * KACHEL && geht(bis + 4)) bis += 4;
    return { von: Math.round(von), bis: Math.round(bis + r.b), y: Math.round(unten(r)) - 4 };
  }

  // --- Brownie -----------------------------------------------------------------

  private duft(alpha: number): void {
    const nase = this.welt.hole('brownie');
    if (!nase) return;
    const quelle = { x: mitteX(nase) + nase.blick * 14, y: nase.y + 4 };
    const { gerochen } = this.welt;
    gerochen.forEach((d, i) => {
      for (let n = 0; n < 4; n++) {
        const t = this.uhr * 1.3 + i * 1.7 + (n * Math.PI) / 2;
        const steigt = (this.uhr * 9 + n * 5) % 20;
        this.stempel.setze(`duft-${i}-${n}`, `duft_${d.art}`, d.x + Math.sin(t) * 5, d.y - steigt + 5, {
          ebene: EBENE.sicht, alpha: alpha * (1 - steigt / 24),
        });
      }
    });
    // Zum jeweils nächsten Duft jeder Sorte zieht eine Punktspur von der Nase weg.
    for (const art of ['spur', 'leckerli', 'gift']) {
      const ziel = gerochen
        .filter((d) => d.art === art)
        .sort((a, b) => Math.hypot(a.x - quelle.x, a.y - quelle.y) - Math.hypot(b.x - quelle.x, b.y - quelle.y))[0];
      if (ziel) this.spur(quelle, ziel, art, alpha);
    }
  }

  private spur(a: Punkt, b: Punkt, art: string, alpha: number): void {
    const weite = Math.hypot(b.x - a.x, b.y - a.y);
    const sichtbar = Math.min(weite - 6, 84);
    let n = 0;
    for (let d = (this.uhr * 16) % 12; d < sichtbar; d += 12) {
      const q = d / weite;
      const y = a.y + (b.y - a.y) * q + Math.sin(d / 9 + this.uhr * 2) * 3;
      this.stempel.setze(`spur-${art}-${n++}`, `duft_${art}`, a.x + (b.x - a.x) * q, y + 2, {
        ebene: EBENE.sicht, alpha: alpha * (1 - d / 110),
      });
    }
  }
}

/** Blinkt in den letzten beiden Sekunden, damit das Ende nicht überrascht. */
function ausklang(rest: number, uhr: number): number {
  return rest > 2 ? 1 : Math.floor(uhr * 6) % 2 ? 0.75 : 0.35;
}

const mitteSchalter = (s: Schalter): Punkt => ({ x: mitteX(s), y: s.y + s.h / 2 });
const mitteGatter = (g: Gatter): Punkt => ({ x: g.x + 5, y: (g.oben + g.unten) / 2 });
