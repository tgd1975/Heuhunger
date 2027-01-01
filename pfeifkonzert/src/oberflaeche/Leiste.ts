import type * as Phaser from 'phaser';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import { gibtEs, teil } from '../darstellung/laden';
import { BUCHSTABEN } from '../welt/melodien';
import type { Welt } from '../welt/Welt';

/** Maße der Leiste, dieselben wie beim Antippen */
export const LEISTE = {
  y: 150,
  /** Ab hier zählt ein Tipp schon zur Leiste. */
  greifen: 141,
  feld: 28,
  staebe: 224,
  kasterl: { x: 228, y: 157, schritt: 13, bis: 280 },
  heft: { x: 281, y: 152 },
  pause: { x: 302, y: 3, groesse: 15 },
} as const;

const TIEFE = 600;
const TOENE = ['c', 'd', 'e', 'f', 'g', 'a', 'h', 'c2'];
/** Was man am Gamepad drückt, während die Schultertaste hält, von C bis C */
const PADZEICHEN = ['kreuz-links', 'kreuz-oben', 'kreuz-rechts', 'kreuz-unten', 'knopf-x', 'knopf-y', 'knopf-b', 'knopf-a'];
const PADERSATZ = ['◀', '▲', '▶', '▼', 'X', 'Y', 'B', 'A'];

export interface Leistenlage {
  /** Stab gerade angeschlagen */
  angeschlagen: (ton: number) => boolean;
  schulter: boolean;
  /** Etwas Neues steht im Heft. */
  neu: boolean;
  /** Womit man das Heft aufmacht, leer beim Tippen */
  taste: string;
}

export class Leiste {
  private readonly staebe: (Phaser.GameObjects.Image | undefined)[] = [];
  private readonly ersatz: Phaser.GameObjects.Graphics;
  private readonly ersatzschrift: Pixeltext[] = [];
  private readonly kasterl: Phaser.GameObjects.Image[] = [];
  private readonly buchstaben: Pixeltext[] = [];
  private readonly name: Pixeltext;
  private readonly hefttaste: Pixeltext;
  private readonly heft: Phaser.GameObjects.Image;
  private readonly pause: Phaser.GameObjects.Image;
  private readonly pad: (Phaser.GameObjects.Image | Pixeltext)[] = [];
  private readonly echt: boolean;

  constructor(private readonly szene: Phaser.Scene) {
    const fest = <T extends Phaser.GameObjects.Image | Phaser.GameObjects.Graphics>(o: T, tiefe = TIEFE + 1): T => o.setScrollFactor(0).setDepth(tiefe) as T;
    if (szene.textures.exists('pk-leiste')) fest(szene.add.image(0, LEISTE.y, 'pk-leiste').setOrigin(0), TIEFE);
    else {
      const g = fest(szene.add.graphics(), TIEFE);
      g.fillStyle(0x281c28).fillRect(0, LEISTE.y, 320, 30).fillStyle(0x784e34).fillRect(0, LEISTE.y, 320, 4);
    }
    this.echt = gibtEs(szene, 'stange-c-gold');
    this.ersatz = fest(szene.add.graphics());
    for (let i = 0; i < 8; i++) {
      const x = i * LEISTE.feld + LEISTE.feld / 2;
      if (this.echt) this.staebe[i] = fest(szene.add.image(x, 180, ...this.rahmen(`stange-${TOENE[i]}`, 'gold')).setOrigin(0.5, 1));
      else this.ersatzschrift[i] = new Pixeltext(szene, x - 2, 160, BUCHSTABEN[i], FARBE.hell).fest().setDepth(TIEFE + 2);
      const da = gibtEs(szene, `${PADZEICHEN[i]}-an`);
      const zeichen = da
        ? fest(szene.add.image(x, 146, ...this.rahmen(PADZEICHEN[i], 'an')), TIEFE + 3)
        : new Pixeltext(szene, x - 3, 141, PADERSATZ[i], FARBE.hell).fest().setDepth(TIEFE + 3);
      this.pad.push(zeichen.setVisible(false));
    }
    for (let i = 0; i < 4; i++) {
      const x = LEISTE.kasterl.x + i * LEISTE.kasterl.schritt;
      this.kasterl.push(fest(szene.add.image(x, LEISTE.kasterl.y, ...this.rahmen('kasterl', 'leer')).setOrigin(0)));
      this.buchstaben.push(new Pixeltext(szene, x + 3, LEISTE.kasterl.y + 3, ' ', FARBE.schrift).fest().setDepth(TIEFE + 2));
    }
    this.name = new Pixeltext(szene, 0, 172, ' ', FARBE.hell).fest().setDepth(TIEFE + 2);
    this.heft = fest(szene.add.image(LEISTE.heft.x, LEISTE.heft.y, ...this.rahmen('heftknopf', 'zu')).setOrigin(0));
    this.hefttaste = new Pixeltext(szene, 0, 141, ' ', FARBE.hell).fest().setDepth(TIEFE + 2);
    this.pause = fest(szene.add.image(LEISTE.pause.x, LEISTE.pause.y, ...this.rahmen('pauseknopf', 'da')).setOrigin(0));
    if (!gibtEs(szene, 'pauseknopf-da')) {
      this.pause.setVisible(false);
      const g = fest(szene.add.graphics(), TIEFE);
      g.fillStyle(0x281c28, 0.7).fillRect(LEISTE.pause.x, LEISTE.pause.y, 13, 13);
      g.fillStyle(0xfffadc).fillRect(LEISTE.pause.x + 4, LEISTE.pause.y + 3, 2, 7).fillRect(LEISTE.pause.x + 8, LEISTE.pause.y + 3, 2, 7);
    }
  }

  private rahmen(bild: string, zustand: string): [string, string | undefined] {
    const t = teil(this.szene, bild, zustand);
    return [t.textur, t.rahmen];
  }

  private stab(i: number, art: 'gold' | 'grau' | 'leuchtet' | 'schein'): void {
    const bild = this.staebe[i];
    if (bild) {
      bild.setTexture(...this.rahmen(`stange-${TOENE[i]}`, art));
      return;
    }
    const x = i * LEISTE.feld + 9;
    const lang = 24 - i;
    const farbe = { gold: 0xc8922c, grau: 0x5c5668, leuchtet: 0xffe88c, schein: 0xffffff }[art];
    this.ersatz.fillStyle(farbe).fillRect(x, 154, 10, lang);
    this.ersatzschrift[i].setze(BUCHSTABEN[i], art === 'gold' || art === 'grau' ? FARBE.hell : FARBE.schrift);
  }

  zeichne(w: Welt, lage: Leistenlage): void {
    this.ersatz.clear();
    const leuchtet = w.leuchtet();
    for (let i = 0; i < 8; i++) {
      let art: 'gold' | 'grau' | 'leuchtet' | 'schein' = 'gold';
      if (!w.hatTon(i)) art = 'grau';
      else if (lage.angeschlagen(i)) art = 'leuchtet';
      // Auf den wartet jemand. Wer länger nichts pfeift, bei dem blinkt er.
      else if (w.erwartet === i) art = w.fluechtig.has('stab-stark') && Math.floor(w.t / 16) % 2 ? 'schein' : 'leuchtet';
      else if (leuchtet === i) art = 'leuchtet';
      this.stab(i, art);
      this.pad[i].setVisible(lage.schulter);
      if ('setTexture' in this.pad[i] && gibtEs(this.szene, `${PADZEICHEN[i]}-grau`)) {
        (this.pad[i] as Phaser.GameObjects.Image).setTexture(...this.rahmen(PADZEICHEN[i], w.hatTon(i) ? 'an' : 'grau'));
      }
    }
    const { toene, name } = w.kasterl;
    this.kasterl.forEach((bild, i) => {
      const ton = toene[i];
      bild.setTexture(...this.rahmen('kasterl', ton === undefined ? 'leer' : 'voll'));
      this.buchstaben[i].setVisible(ton !== undefined).setze(ton === undefined ? ' ' : BUCHSTABEN[ton]);
    });
    this.name.setVisible(!!name);
    if (name) this.name.setze(name).zentriere(LEISTE.kasterl.x + 25);
    this.heft.setVisible(w.hatHeft);
    // Glänzt es, steht dabei, womit man es aufmacht.
    const zeigeTaste = w.hatHeft && lage.neu && !w.heft.offen && lage.taste !== '' && !w.laeuftSzene;
    this.hefttaste.setVisible(zeigeTaste);
    if (zeigeTaste) this.hefttaste.setze(lage.taste).zentriere(LEISTE.heft.x + 18);
    this.heft.setTexture(...this.rahmen('heftknopf', w.heft.offen ? 'offen' : lage.neu ? 'glanz' : 'zu'));
  }
}
