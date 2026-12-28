import type * as Phaser from 'phaser';
import ansicht from '../../daten/ansicht.json';
import { Figur } from '../../../gemeinsam/figuren/Figur';
import { neuesBild } from '../../../gemeinsam/grafik/bilder';
import type { Leuchten } from '../regeln/Leuchten';
import { abstand, klemme } from '../regeln/rechnen';
import type { Ereignis, Ort } from '../regeln/typen';
import { Ablage } from './Ablage';
import type { Griffbild } from './Griffbild';

const E = ansicht.ebenen;
const L = ansicht.leuchten;
const FINSTER = Number(L.finsterFarbe);
const AUGEN = Number(L.augenFarbe);

/**
 * Finstere Küche mit einer Taschenlampe an der Maus. Von Muffin sieht man ohne Licht nur die Augen,
 * das Gemüse schimmert auch im Finstern ein wenig.
 */
export class Leuchtbild implements Griffbild {
  private readonly muffin: Figur;
  private readonly finster: Phaser.GameObjects.Graphics;
  private readonly augen: Phaser.GameObjects.Graphics;
  private readonly ablage: Ablage;
  private gemuese?: Phaser.GameObjects.Image;
  private schimmer?: Phaser.GameObjects.Image;
  private nr = 0;
  private zeit = 0;
  /** Wohin er schaut: 1 nach rechts, -1 nach links */
  private blick = 1;
  private vorher: Ort;
  private loch = '';
  /** Die Küchenlampe ist an */
  private hell = false;

  constructor(
    private readonly szene: Phaser.Scene,
    private readonly griff: Leuchten,
  ) {
    this.ablage = new Ablage(szene);
    this.muffin = this.ablage.lege(new Figur(szene, 'muffin', 0, 0)).setDepth(E.gaeste);
    this.finster = this.ablage.lege(szene.add.graphics()).setDepth(E.finster);
    this.augen = this.ablage.lege(szene.add.graphics()).setDepth(E.finster + 2);
    this.vorher = griff.muffin;
    this.blick = (griff.ziel?.x ?? 0) < griff.muffin.x ? -1 : 1;
  }

  aktualisiere(ms: number): void {
    this.zeit += ms;
    this.zeigeGemuese();
    this.zeigeMuffin();
    this.zeigeFinster();
    this.zeigeAugen();
  }

  reagiere(e: Ereignis): void {
    if (e.art === 'fiept') this.muffin.pfeif(1);
    if (e.art === 'licht_an') this.hell = true;
    // Endet die Runde bei Licht, kommt kein licht_aus mehr.
    if (e.art === 'licht_aus' || e.art === 'ende') this.hell = false;
  }

  raeume(): void {
    this.ablage.raeume();
  }

  private zeigeGemuese(): void {
    const { ziel } = this.griff;
    if ((ziel?.nr ?? 0) === this.nr) return;
    this.nr = ziel?.nr ?? 0;
    this.gemuese?.destroy();
    this.schimmer?.destroy();
    this.gemuese = this.schimmer = undefined;
    if (!ziel) return;
    const lege = (ebene: number): Phaser.GameObjects.Image => this.ablage.lege(neuesBild(this.szene, ziel.x, ziel.y, ziel.bild)).setDepth(ebene);
    this.gemuese = lege(E.gaeste + 1);
    // Dasselbe noch einmal schwach über dem Dunkel: Im Licht sieht man keinen Unterschied.
    this.schimmer = lege(E.finster + 1).setAlpha(L.schimmer);
  }

  private zeigeMuffin(): void {
    const { muffin: ort, kriecht, schmaust, s } = this.griff;
    // Bei fast senkrechtem Weg dreht er sich nicht hin und her.
    if (Math.abs(ort.x - this.vorher.x) > 0.15) this.blick = ort.x < this.vorher.x ? -1 : 1;
    this.vorher = ort;
    const schritt = Math.floor(s / L.schrittPixel) % 2 === 0;
    const pose = schmaust ? 'fressen' : !kriecht ? 'stehen' : schritt ? 'kriechen' : 'kriechen2';
    this.muffin.pose(pose).setFlipX(this.blick < 0).setPosition(Math.round(ort.x) - this.blick, Math.round(ort.y) + L.fuesseTiefer);
    // Wo kein Licht hinreicht, ist er ganz weg und nicht bloß dunkel.
    this.muffin.setVisible(this.hell || this.beruehrt());
  }

  /** Reicht der Lichtkreis irgendwo an seinen Umriss? */
  private beruehrt(): boolean {
    const { muffin, lampe, halbmesser } = this.griff;
    const { halbBreit, oben, unten } = L.umriss;
    const naechster = {
      x: klemme(lampe.x, muffin.x - halbBreit, muffin.x + halbBreit),
      y: klemme(lampe.y, muffin.y - oben, muffin.y + unten),
    };
    return abstand(lampe, naechster) <= halbmesser;
  }

  /** Alles finster bis auf ein rundes Loch aus ganzen Pixeln. */
  private zeigeFinster(): void {
    const { width, height } = this.szene.scale;
    const x = Math.round(this.griff.lampe.x);
    const y = Math.round(this.griff.lampe.y);
    const r = Math.round(this.griff.halbmesser);
    const loch = this.hell ? 'an' : `${x}/${y}/${r}`;
    if (loch === this.loch) return;
    this.loch = loch;
    this.finster.clear();
    if (this.hell) return;
    this.finster.fillStyle(FINSTER, L.finsterDeckt);
    for (let zeile = 0; zeile < height; zeile++) {
      const dy = zeile + 0.5 - y;
      const halb = Math.abs(dy) < r ? Math.round(Math.sqrt(r * r - dy * dy)) : 0;
      if (!halb) {
        this.finster.fillRect(0, zeile, width, 1);
        continue;
      }
      if (x - halb > 0) this.finster.fillRect(0, zeile, x - halb, 1);
      if (x + halb < width) this.finster.fillRect(x + halb, zeile, width - x - halb, 1);
    }
  }

  /** Sitzt sein Kopf im Finstern, leuchten dort zwei Augen und blinzeln manchmal. */
  private zeigeAugen(): void {
    this.augen.clear();
    if (this.hell || this.griff.imLicht) return;
    if (this.zeit % L.blinzelnAlleMs > L.blinzelnAlleMs - L.blinzelnMs) return;
    const { muffin, schmaust } = this.griff;
    const [x, y] = [Math.round(muffin.x), Math.round(muffin.y)];
    const hoch = schmaust ? L.augen.kriechtHoch : L.augen.sitztHoch;
    const kopf = { x: x + this.blick * L.augen.vorn, y: y - hoch };
    if (abstand(this.griff.lampe, kopf) <= this.griff.halbmesser) return;
    this.augen.fillStyle(AUGEN);
    for (const dx of [-L.augen.auseinander, L.augen.auseinander]) this.augen.fillRect(kopf.x + dx - 1, kopf.y - 1, 2, 2);
  }
}
