import type * as Phaser from 'phaser';
import ansicht from '../../daten/ansicht.json';
import regeln from '../../daten/regeln.json';
import { Figur } from '../../../gemeinsam/figuren/Figur';
import type { Pose } from '../../../gemeinsam/figuren/posen';
import type { Wer } from '../../../gemeinsam/figuren/wer';
import { neuesBild } from '../../../gemeinsam/grafik/bilder';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import type { Schuessel, Tragen } from '../regeln/Tragen';
import type { Ereignis } from '../regeln/typen';
import { Ablage } from './Ablage';
import { Geschirr } from './Geschirr';
import type { Griffbild } from './Griffbild';

const E = ansicht.ebenen;
const BLASE = { b: 36, h: 28, y: 117 };
const SITZT = { neben: 46, y: 170 };
const POSE_MS = 700;
/** So schnell zappelt, wem es bald zu lange dauert */
const ZAPPELT_MS = 180;

interface Platz {
  figur: Figur;
  blaseX: number;
  wunsch: string;
  bild?: Phaser.GameObjects.Image;
  poseMs: number;
  zappeltMs: number;
}

/** Gemüse, Gläser und die zwei an ihren Schüsseln. Was sie wollen, steht in der Blase. */
export class Tragbild implements Griffbild {
  private readonly stuecke = new Map<number, Phaser.GameObjects.Image>();
  private readonly plaetze: Platz[];
  private readonly geschirr: Geschirr;
  private readonly ablage: Ablage;
  private stand: unknown;

  constructor(
    private readonly szene: Phaser.Scene,
    private readonly griff: Tragen,
  ) {
    const ablage = (this.ablage = new Ablage(szene));
    this.geschirr = new Geschirr(szene, ablage);
    const g = ablage.lege(szene.add.graphics()).setDepth(E.gaeste);
    this.plaetze = griff.schuesseln.map((s, i) => {
      const seite = i === 0 ? -1 : 1;
      ablage.lege(szene.add.image(s.x, s.y + 2, 'stibitzt-schuessel')).setDepth(E.geschirr);
      const x = s.x + seite * SITZT.neben;
      const figur = ablage.lege(new Figur(szene, s.wer as Wer, x, SITZT.y)).setFlipX(seite > 0).setDepth(E.gaeste);
      const blaseX = i === 0 ? 4 + BLASE.b / 2 : regeln.feld.rechts + 12 - BLASE.b / 2;
      maleBlase(g, blaseX);
      return { figur, blaseX, wunsch: '', poseMs: 0, zappeltMs: 0 };
    });
  }

  aktualisiere(ms: number): void {
    const { griff, szene } = this;
    if (this.stand !== griff.glaeser) {
      this.geschirr.stelle(griff.glaeser);
      this.stand = griff.glaeser;
    }
    const da = new Set(griff.stuecke.map((s) => s.nr));
    for (const [nr, bild] of this.stuecke) if (!da.has(nr) && this.stuecke.delete(nr)) bild.destroy();
    const { x, y } = szene.input.activePointer;
    for (const s of griff.stuecke) {
      let bild = this.stuecke.get(s.nr);
      if (!bild) this.stuecke.set(s.nr, (bild = this.ablage.lege(neuesBild(szene, s.x, s.y, s.beute.bild))));
      const dabei = griff.getragen === s;
      bild.setDepth(dabei ? E.getragen : E.beute).setPosition(dabei ? x : s.x, dabei ? y : s.y);
    }
    this.plaetze.forEach((p, i) => this.zeigeWunsch(p, griff.schuesseln[i], ms));
  }

  reagiere(e: Ereignis): void {
    if (e.art === 'klirr') this.geschirr.wackle({ x: Math.round(e.ort.x), y: Math.round(e.ort.y) });
    if (e.art === 'gelungen') this.posiere(e.ort.x, 'fressen');
    if (e.art === 'mag_nicht') this.posiere(e.ort.x, 'schreck');
    if (e.art === 'fiept') this.posiere(e.ort.x, 'maennchen').pfeif(1);
  }

  raeume(): void {
    this.ablage.raeume();
  }

  private posiere(x: number, pose: Pose): Figur {
    const platz = this.plaetze[this.griff.schuesseln.findIndex((s) => s.x === x)];
    platz.poseMs = POSE_MS;
    return platz.figur.pose(pose);
  }

  private zeigeWunsch(p: Platz, schuessel: Schuessel, ms: number): void {
    const { wunsch } = schuessel;
    p.poseMs -= ms;
    p.zappeltMs = this.griff.unruhig(schuessel) ? p.zappeltMs + ms : 0;
    const hoch = Math.floor(p.zappeltMs / ZAPPELT_MS) % 2 === 1;
    if (p.poseMs <= 0) p.figur.pose(hoch ? 'maennchen' : 'stehen');
    p.bild?.setY(BLASE.y - (hoch ? 2 : 0));
    if (p.wunsch === wunsch) return;
    p.wunsch = wunsch;
    p.bild?.destroy();
    p.bild = this.ablage.lege(neuesBild(this.szene, p.blaseX, BLASE.y, wunsch)).setDepth(E.gaeste + 1);
  }
}

function maleBlase(g: Phaser.GameObjects.Graphics, x: number): void {
  const [links, oben] = [x - BLASE.b / 2, BLASE.y - BLASE.h / 2];
  g.fillStyle(FARBE.blaseRand).fillRect(links + 1, oben, BLASE.b - 2, BLASE.h).fillRect(links, oben + 1, BLASE.b, BLASE.h - 2);
  g.fillRect(x - 2, oben + BLASE.h, 5, 2).fillRect(x - 1, oben + BLASE.h + 2, 3, 1);
  g.fillStyle(FARBE.blase).fillRect(links + 1, oben + 1, BLASE.b - 2, BLASE.h - 2).fillRect(x - 1, oben + BLASE.h - 1, 3, 2);
}
