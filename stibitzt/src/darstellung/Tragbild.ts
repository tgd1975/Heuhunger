import type * as Phaser from 'phaser';
import ansicht from '../../daten/ansicht.json';
import regeln from '../../daten/regeln.json';
import { Figur } from '../../../gemeinsam/figuren/Figur';
import type { Pose } from '../../../gemeinsam/figuren/posen';
import type { Wer } from '../../../gemeinsam/figuren/wer';
import { neuesBild } from '../../../gemeinsam/grafik/bilder';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import type { Tragen } from '../regeln/Tragen';
import type { Ereignis } from '../regeln/typen';
import { Geschirr } from './Geschirr';
import type { Griffbild } from './Griffbild';

const E = ansicht.ebenen;
const BLASE = { b: 36, h: 28, y: 117 };
const SITZT = { neben: 46, y: 170 };
const POSE_MS = 700;

interface Platz {
  figur: Figur;
  blaseX: number;
  wunsch: string;
  bild?: Phaser.GameObjects.Image;
  poseMs: number;
}

/** Gemüse, Gläser und die zwei an ihren Schüsseln. Was sie wollen, steht in der Blase. */
export class Tragbild implements Griffbild {
  private readonly stuecke = new Map<number, Phaser.GameObjects.Image>();
  private readonly plaetze: Platz[];
  private readonly geschirr: Geschirr;
  private stand: unknown;

  constructor(
    private readonly szene: Phaser.Scene,
    private readonly griff: Tragen,
  ) {
    this.geschirr = new Geschirr(szene);
    const g = szene.add.graphics().setDepth(E.gaeste);
    this.plaetze = griff.schuesseln.map((s, i) => {
      const seite = i === 0 ? -1 : 1;
      szene.add.image(s.x, s.y + 2, 'stibitzt-schuessel').setDepth(E.geschirr);
      const x = s.x + seite * SITZT.neben;
      const figur = new Figur(szene, s.wer as Wer, x, SITZT.y).setFlipX(seite > 0).setDepth(E.gaeste);
      const blaseX = i === 0 ? 4 + BLASE.b / 2 : regeln.feld.rechts + 12 - BLASE.b / 2;
      maleBlase(g, blaseX);
      return { figur, blaseX, wunsch: '', poseMs: 0 };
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
      if (!bild) this.stuecke.set(s.nr, (bild = neuesBild(szene, s.x, s.y, s.beute.bild)));
      const dabei = griff.getragen === s;
      bild.setDepth(dabei ? E.getragen : E.beute).setPosition(dabei ? x : s.x, dabei ? y : s.y);
    }
    this.plaetze.forEach((p, i) => this.zeigeWunsch(p, griff.schuesseln[i].wunsch, ms));
  }

  reagiere(e: Ereignis): void {
    if (e.art === 'klirr') this.geschirr.wackle({ x: Math.round(e.ort.x), y: Math.round(e.ort.y) });
    if (e.art === 'gelungen') this.posiere(e.ort.x, 'fressen');
    if (e.art === 'mag_nicht') this.posiere(e.ort.x, 'schreck');
  }

  private posiere(x: number, pose: Pose): void {
    const platz = this.plaetze[this.griff.schuesseln.findIndex((s) => s.x === x)];
    platz.figur.pose(pose);
    platz.poseMs = POSE_MS;
  }

  private zeigeWunsch(p: Platz, wunsch: string, ms: number): void {
    p.poseMs -= ms;
    if (p.poseMs <= 0) p.figur.pose('stehen');
    if (p.wunsch === wunsch) return;
    p.wunsch = wunsch;
    p.bild?.destroy();
    p.bild = neuesBild(this.szene, p.blaseX, BLASE.y, wunsch).setDepth(E.gaeste + 1);
  }
}

function maleBlase(g: Phaser.GameObjects.Graphics, x: number): void {
  const [links, oben] = [x - BLASE.b / 2, BLASE.y - BLASE.h / 2];
  g.fillStyle(FARBE.blaseRand).fillRect(links + 1, oben, BLASE.b - 2, BLASE.h).fillRect(links, oben + 1, BLASE.b, BLASE.h - 2);
  g.fillRect(x - 2, oben + BLASE.h, 5, 2).fillRect(x - 1, oben + BLASE.h + 2, 3, 1);
  g.fillStyle(FARBE.blase).fillRect(links + 1, oben + 1, BLASE.b - 2, BLASE.h - 2).fillRect(x - 1, oben + BLASE.h - 1, 3, 2);
}
