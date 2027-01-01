import type * as Phaser from 'phaser';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import type { Pose, Wer, Ziel } from '../welt/typen';
import type { Welt } from '../welt/Welt';
import { figurbild, gibtEs, schattenfarbe, teil } from './laden';

export const BILD = { breite: 320, hoehe: 150 };

/** Ebene der Raumdaten mal zehn, die Figuren stehen auf zehn. */
const TIEFE = { figur: 100, glitzer: 160, noten: 170, ecken: 180 };
/** So hoch ist eine Figur ungefähr, für Eckerl und Sprechblasen. */
const FIGURKASTEN = { breite: 26, hoehe: 28 };
/** Dinge, die selber leuchten und im Finstern nicht zum Schatten werden */
const LEUCHTET = new Set(['birne-glanz']);
/** Dinge, die in jedem Zustand selber leuchten */
const LEUCHTET_IMMER = new Set(['sterne', 'sterne-luke', 'zzz']);

export type Kasten = [number, number, number, number];

/** Der Raum mit allem, was darin steht. Liest die Welt, ändert nichts. */
export class Raumbild {
  private readonly hinten: Phaser.GameObjects.Image;
  private readonly dinge = new Map<string, Phaser.GameObjects.Image>();
  private readonly figuren: Record<Wer, Phaser.GameObjects.Image>;
  private readonly noten: Phaser.GameObjects.Image[] = [];
  private readonly ecken: Phaser.GameObjects.Image[];
  private readonly glitzer: Phaser.GameObjects.Graphics;
  private readonly druecken: Pixeltext;
  /** Zwei Pfeile neben den Eckerln: Hier steht man bei mehr als einem Ding. */
  private readonly auswahl: Phaser.GameObjects.Graphics;
  /** Wo die Kamera ungerundet steht, und bis zu welchem Schritt sie nachgezogen ist */
  private sicht = 0;
  private zuletzt = 0;
  private raum = '';

  constructor(private readonly szene: Phaser.Scene) {
    const leer = teil(szene, 'ecke', 'lo');
    this.hinten = szene.add.image(0, 0, leer.textur, leer.rahmen).setOrigin(0).setDepth(0);
    const figur = (): Phaser.GameObjects.Image => szene.add.image(0, 0, leer.textur, leer.rahmen).setOrigin(0.5, 1).setVisible(false);
    this.figuren = { muffin: figur(), brownie: figur() };
    this.ecken = (['lo', 'ro', 'lu', 'ru'] as const).map((art) => {
      const t = teil(szene, 'ecke', art);
      return szene.add.image(0, 0, t.textur, t.rahmen).setDepth(TIEFE.ecken).setOrigin(art[0] === 'r' ? 1 : 0, art[1] === 'u' ? 1 : 0);
    });
    this.glitzer = szene.add.graphics().setDepth(TIEFE.glitzer);
    this.druecken = new Pixeltext(szene, 0, 0, ' ', 0xfffadc).setDepth(TIEFE.ecken);
    this.auswahl = szene.add.graphics().setDepth(TIEFE.ecken);
  }

  /** Hintergrund des Raums, als Platzhalter eine Wand mit Boden und dem Namen */
  private kulisse(w: Welt): string {
    const name = w.raum.kulisse?.(w) ?? w.raum.id;
    const schluessel = `pk-${name}`;
    if (this.szene.textures.exists(schluessel)) return schluessel;
    const { breite, boden } = w.raum.daten;
    const textur = this.szene.textures.createCanvas(schluessel, breite, BILD.hoehe)!;
    const s = textur.context;
    const dunkel = name.includes('finster');
    s.fillStyle = dunkel ? '#1c1a2c' : '#6d5a70';
    s.fillRect(0, 0, breite, BILD.hoehe);
    s.fillStyle = dunkel ? '#2a2640' : '#8a6e58';
    s.fillRect(0, boden - 16, breite, BILD.hoehe - boden + 16);
    s.fillStyle = dunkel ? '#242036' : '#77647a';
    for (let x = 0; x < breite; x += 40) s.fillRect(x, 0, 2, boden - 16);
    textur.refresh();
    return schluessel;
  }

  /** Wo die Kamera hinschaut. Sie zieht je Schritt der Welt nach, nicht je Bild: gleich schnell an jedem Schirm. */
  private folge(w: Welt, sofort: boolean): void {
    const soll = Math.max(0, Math.min(w.raum.daten.breite - BILD.breite, (w.blick ?? w.x) - BILD.breite / 2));
    const schritte = Math.min(30, Math.max(0, w.t - this.zuletzt));
    this.zuletzt = w.t;
    if (sofort) this.sicht = soll;
    for (let i = 0; i < schritte; i++) {
      this.sicht += (soll - this.sicht) * 0.15 + Math.sign(soll - this.sicht) * 0.4;
      if (Math.abs(this.sicht - soll) < 1) this.sicht = soll;
    }
    this.szene.cameras.main.scrollX = Math.round(this.sicht);
  }

  /** `blaettert`: Man sucht sich das Ziel mit Tasten aus und tippt es nicht an. */
  zeichne(w: Welt, ziel: Ziel | undefined, hinweistaste: string, blaettert: boolean): void {
    const neu = w.raum.id !== this.raum;
    if (neu) {
      this.raum = w.raum.id;
      for (const bild of this.dinge.values()) bild.destroy();
      this.dinge.clear();
    }
    this.hinten.setTexture(this.kulisse(w));
    this.folge(w, neu);
    const finster = w.raum.finster?.(w) ?? false;
    const schatten = schattenfarbe(w.raum.id);

    const da = new Set<string>();
    for (const d of w.dinge()) {
      da.add(d.name);
      const t = teil(this.szene, d.bild, d.zustand);
      let bild = this.dinge.get(d.name);
      if (!bild) {
        bild = this.szene.add.image(d.x, d.y, t.textur, t.rahmen).setOrigin(0.5, 1);
        this.dinge.set(d.name, bild);
      }
      bild.setTexture(t.textur, t.rahmen).setPosition(Math.round(d.x), Math.round(d.y)).setDepth(d.ebene * 10).setVisible(true);
      if (finster && !LEUCHTET.has(`${d.bild}-${d.zustand}`) && !LEUCHTET_IMMER.has(d.bild)) bild.setTint(schatten);
      else bild.clearTint();
    }
    for (const [name, bild] of this.dinge) if (!da.has(name)) bild.setVisible(false);

    for (const wer of ['muffin', 'brownie'] as const) this.figur(w, wer, finster ? schatten : undefined);
    this.zeigeGlitzer(w);
    this.zeigeNoten(w);
    this.zeigeEcken(w, ziel, hinweistaste, blaettert);
  }

  private pose(w: Welt, wer: Wer): string {
    const f = w.figuren[wer];
    const pose: Pose = f.kurz && w.t < f.kurz.bis ? f.kurz.pose : f.geht ? 'gehen' : (f.dauer ?? 'stehen');
    let name: string = pose;
    if (pose === 'gehen') name = `gehen${1 + (Math.floor(w.t / 8) % 3)}`;
    if (pose === 'pfeifen') name = `pfeifen${1 + (Math.floor(w.t / 8) % 2)}`;
    // Vor dem Hut und Helm, und Muffin wieder, nachdem er seinen hergegeben hat
    if (!w.geloest('hut') || (wer === 'muffin' && w.gemerkt('hut-ab'))) name = `ohne-${name}`;
    return name;
  }

  private figur(w: Welt, wer: Wer, schatten: number | undefined): void {
    const f = w.figuren[wer];
    const bild = this.figuren[wer];
    bild.setVisible(f.da);
    if (!f.da) return;
    const t = figurbild(this.szene, wer, this.pose(w, wer));
    bild.setTexture(t.textur, t.nr).setPosition(Math.round(f.x), Math.round(w.fuss(wer))).setFlipX(f.blick < 0);
    bild.setDepth(TIEFE.figur + (wer === w.wer ? 1 : 0));
    if (schatten === undefined) bild.clearTint();
    else bild.setTint(schatten);
  }

  /** Grenzen eines gezeichneten Dings in Raumkoordinaten */
  private grenzen(name: string): Kasten | undefined {
    const bild = this.dinge.get(name);
    if (!bild?.visible) return undefined;
    return [bild.x - bild.width / 2, bild.y - bild.height, bild.width, bild.height];
  }

  /** Der Kasten um ein Ziel, für die Eckerl und zum Antippen */
  kasten(w: Welt, ziel: Ziel): Kasten | undefined {
    if (ziel.kasten) return ziel.kasten;
    if (ziel.id === 'begleiter' || ziel.id === 'selbst') {
      const wer = ziel.id === 'selbst' ? w.wer : w.andere;
      return [w.figuren[wer].x - FIGURKASTEN.breite / 2, w.fuss(wer) - FIGURKASTEN.hoehe, FIGURKASTEN.breite, FIGURKASTEN.hoehe];
    }
    const teile = (ziel.dinge ?? [ziel.id]).map((n) => this.grenzen(n)).filter((k): k is Kasten => !!k);
    if (!teile.length) return undefined;
    const links = Math.min(...teile.map((k) => k[0]));
    const oben = Math.min(...teile.map((k) => k[1]));
    return [links, oben, Math.max(...teile.map((k) => k[0] + k[2])) - links, Math.max(...teile.map((k) => k[1] + k[3])) - oben];
  }

  private zeigeEcken(w: Welt, ziel: Ziel | undefined, hinweistaste: string, blaettert: boolean): void {
    this.auswahl.clear();
    const k = ziel && !w.laeuftSzene && !w.wartetAufWeiter && !w.heft.offen ? this.kasten(w, ziel) : undefined;
    for (const e of this.ecken) e.setVisible(!!k);
    this.druecken.setVisible(false);
    if (!k) return;
    const sicht = this.szene.cameras.main.scrollX;
    const links = Math.round(Math.max(sicht + 1, k[0] - 2));
    const rechts = Math.round(Math.min(sicht + BILD.breite - 1, k[0] + k[2] + 2));
    const oben = Math.round(Math.max(1, k[1] - 2));
    const unten = Math.round(Math.min(BILD.hoehe - 1, k[1] + k[3] + 2));
    this.ecken.forEach((e, i) => e.setPosition(i % 2 ? rechts : links, i < 2 ? oben : unten));
    if (blaettert && w.zieleNahe().filter((z) => z.id !== 'selbst').length > 1) this.zeigeAuswahl(rechts + 7 < sicht + BILD.breite ? rechts + 2 : links - 7, Math.round((oben + unten) / 2));
    // Solange man das Heft noch nicht hat, steht dabei, was man drückt. Sich selbst stupst man nicht.
    if (!w.hatHeft && ziel?.id !== 'selbst') {
      this.druecken.setVisible(true).setze(hinweistaste);
      const mitte = Math.max(sicht + this.druecken.breite / 2 + 2, Math.min(sicht + BILD.breite - this.druecken.breite / 2 - 2, (links + rechts) / 2));
      this.druecken.zentriere(mitte).setY(oben > 11 ? oben - 10 : unten + 2);
    }
  }

  private zeigeAuswahl(x: number, mitte: number): void {
    const dreieck = (y: number, farbe: number): void => {
      this.auswahl.fillStyle(farbe);
      for (let i = 0; i < 3; i++) {
        this.auswahl.fillRect(x + 2 - i, mitte - 5 + i + y, 1 + 2 * i, 1);
        this.auswahl.fillRect(x + 2 - i, mitte + 4 - i + y, 1 + 2 * i, 1);
      }
    };
    dreieck(1, 0x281c28);
    dreieck(0, 0xffe88c);
  }

  private zeigeGlitzer(w: Welt): void {
    this.glitzer.clear();
    for (const name of w.raum.glaenzt?.(w) ?? []) {
      const k = this.grenzen(name);
      if (!k) continue;
      const nr = Math.floor(w.t / 14);
      for (let i = 0; i < 2; i++) {
        const x = Math.round(k[0] + 2 + (((nr + i) * 37) % Math.max(4, k[2] - 3)));
        const y = Math.round(k[1] + 1 + (((nr + i) * 23) % Math.max(3, k[3] - 2)));
        const lang = (w.t + i * 7) % 14 < 7 ? 3 : 1;
        this.glitzer.fillStyle(0xfae8b0).fillRect(x - lang, y, lang * 2 + 1, 1).fillRect(x, y - lang, 1, lang * 2 + 1);
        this.glitzer.fillStyle(0xffffff).fillRect(x, y, 1, 1);
      }
    }
  }

  private note(i: number): Phaser.GameObjects.Image {
    return (this.noten[i] ??= (() => {
      const t = teil(this.szene, gibtEs(this.szene, 'note1') ? 'note1' : 'note');
      return this.szene.add.image(0, 0, t.textur, t.rahmen).setDepth(TIEFE.noten);
    })());
  }

  private zeigeNoten(w: Welt): void {
    const quellen = w.raum.summen?.(w) ?? [];
    quellen.forEach((q, i) => {
      const note = this.note(i);
      const k = this.grenzen(q.ding);
      const x = k ? k[0] + k[2] / 2 : q.x;
      const y = k ? k[1] - 6 : 60;
      // Die Noten wippen, und beim Vorsummen hüpft sie bei jedem Ton.
      const summt = w.vorsummen.quelle?.ding === q.ding && w.vorsummen.nr >= 0;
      const hoch = summt ? (w.t % 36 < 8 ? 3 : 0) : Math.round(Math.sin(w.t / 14) * 2);
      note.setVisible(true).setPosition(Math.round(x + Math.sin(w.t / 33) * 3), Math.round(Math.max(6, y - hoch)));
    });
    // Noten ohne Melodie dahinter, die nur an ihrem Platz wippen (Stufen beim Pfeifkonzert)
    const fest = w.raum.notenbei?.(w) ?? [];
    fest.forEach((q, i) => this.note(quellen.length + i).setVisible(true).setPosition(q.x, Math.round(q.y + Math.sin(w.t / 14 + i) * 2)));
    this.noten.slice(quellen.length + fest.length).forEach((n) => n.setVisible(false));
  }
}
