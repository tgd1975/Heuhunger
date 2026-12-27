import { mitteX, unten } from '../welt/geometrie';
import type { Gatter, Schalter } from '../welt/Dinge';
import type { Welt } from '../welt/Welt';
import { EBENE } from './ebenen';
import { verteileMarken } from './marken';
import type { Stempel } from './Stempel';

const SCHALTERBILD: Record<Schalter['art'], string> = {
  platte: 'platte', riegel: 'riegel', hebel: 'hebel', ziel: 'glocke', station: 'station',
};

/** Alles Unbelebte: Futter, Gatter, Schalter, Häuschen, Fundstücke, Pflanzen. */
export class Dingbilder {
  private uhr = 0;
  private readonly marken: Map<string, number>;
  private readonly drehung = new Map<number, { x: number; winkel: number }>();

  constructor(
    private readonly welt: Welt,
    private readonly stempel: Stempel,
  ) {
    this.marken = verteileMarken(welt.level);
  }

  /** `kennt`: Muffin hat in diesem Level schon sondiert, die Farbmarken sind also kein Geheimnis mehr. */
  zeichne(dt: number, kennt: boolean): void {
    this.uhr += dt;
    this.umgebung();
    this.welt.schalter.forEach((s, i) => this.schalter(s, i, kennt));
    this.welt.gatter.forEach((g, i) => this.gatter(g, i, kennt));
    this.futter();
    this.funde();
    this.pflanzen();
  }

  private umgebung(): void {
    const { haeuser, ziel, stege, level } = this.welt;
    haeuser.forEach((h, i) => {
      this.stempel.setze(`haus-${i}`, 'haus', mitteX(h), unten(h), { ebene: EBENE.hausHinten });
      this.stempel.setze(`vorne-${i}`, 'haus_vorne', mitteX(h), unten(h), { ebene: EBENE.hausVorne });
    });
    if (ziel) {
      const art = level.id === '4-4' ? 'heusack' : 'ziel_heu';
      this.stempel.setze('ziel', art, mitteX(ziel), unten(ziel), { ebene: EBENE.hausHinten });
    }
    stege.forEach((s, i) => {
      if (s.da) this.stempel.setze(`steg-${i}`, `kachel:${level.welt}:14`, mitteX(s), s.y + 16, { ebene: EBENE.schalter });
    });
  }

  private schalter(s: Schalter, i: number, kennt: boolean): void {
    const name = `${SCHALTERBILD[s.art]}_${s.an ? 'an' : 'aus'}`;
    const hebel = s.art === 'hebel';
    this.stempel.setze(`schalter-${i}`, name, mitteX(s), hebel ? s.y + 12 : unten(s), { ebene: EBENE.schalter });
    if (!kennt) return;
    const ziele = this.welt.level.verbindungen?.[s.zeichen] ?? [];
    ziele.forEach((z, n) => {
      const x = mitteX(s) + (n - (ziele.length - 1) / 2) * 7;
      const y = hebel ? unten(s) + 10 : s.y - 4;
      this.stempel.setze(`schaltermarke-${i}-${n}`, `marke_${this.marken.get(z)}`, x, y, { ebene: EBENE.zeichen });
    });
  }

  /** Das Gitter rutscht nach oben in die Decke; was darüber hinausragt, wird abgeschnitten. */
  private gatter(g: Gatter, i: number, kennt: boolean): void {
    const laenge = g.unten - g.oben;
    const ende = g.unten - laenge * g.offen;
    const x = g.x + 5;
    let y = ende;
    let n = 0;
    while (y > g.oben + 0.5) {
      const fuss = n === 0 && laenge % 16 === 8;
      const hoehe = fuss ? 8 : 16;
      this.stempel.setze(`gatter-${i}-${n}`, fuss ? 'gatter_fuss' : 'gatter', x, y, {
        ebene: EBENE.schalter,
        abOben: Math.max(0, Math.round(g.oben - (y - hoehe))),
      });
      y -= hoehe;
      n++;
    }
    // Offen bleibt unten eine Schwelle stehen: Drüber geht es, Futter schiebt man aber nicht durch.
    if (g.offen > 0 && laenge % 16 === 0) this.stempel.setze(`schwelle-${i}`, 'gatter_fuss', x, g.unten, { ebene: EBENE.schalter, abOben: 4 });
    const marke = this.marken.get(g.ziffer);
    if (kennt && marke) this.stempel.setze(`gattermarke-${i}`, `marke_${marke}`, x, g.oben + Math.min(20, laenge / 2 + 3), { ebene: EBENE.zeichen });
  }

  private futter(): void {
    this.welt.brocken.forEach((b, i) => {
      if (b.weg) return;
      const name = b.steckt ? 'karotte_steckt' : `${b.art}_${Math.min(b.stufe, b.werte.stufen.length - 1)}`;
      const wippt = b.schwimmt ? Math.round(Math.sin(this.uhr * 3 + i)) : 0;
      const winkel = b.werte.rollt ? this.rolle(i, b.x, b.b) : undefined;
      this.stempel.setze(`futter-${i}`, name, mitteX(b), unten(b) + wippt, { ebene: EBENE.dinge, winkel });
    });
  }

  /** Runde Scheiben drehen sich beim Rollen in Viertelschritten, das bleibt pixelgenau. */
  private rolle(i: number, x: number, breite: number): number {
    const d = this.drehung.get(i) ?? { x, winkel: 0 };
    d.winkel += ((x - d.x) / (Math.PI * breite)) * 360;
    d.x = x;
    this.drehung.set(i, d);
    return Math.round(d.winkel / 90) * 90;
  }

  private funde(): void {
    this.welt.funde.forEach((d, i) => {
      if (d.weg) return;
      const schwebt = d.art === 'leckerli' ? Math.round(Math.sin(this.uhr * 4 + i)) : 0;
      this.stempel.setze(`fund-${i}`, d.art, mitteX(d), unten(d) + schwebt, { ebene: EBENE.dinge });
    });
  }

  private pflanzen(): void {
    const giftig = this.welt.geschnuppert > 0 ? this.welt.gerochen.filter((d) => d.art === 'gift') : [];
    this.welt.pflanzen.forEach((p, i) => {
      const erkannt = giftig.some((d) => Math.abs(d.x - mitteX(p)) < 1 && Math.abs(d.y - p.y) < 1);
      const name = p.nach > 0 ? 'stummel' : erkannt ? 'lorbeer_erkannt' : p.art;
      this.stempel.setze(`pflanze-${i}`, name, mitteX(p), unten(p), { ebene: EBENE.dinge });
    });
  }
}
