import type * as Phaser from 'phaser';
import texte from '../../daten/texte/zuzweit.json';
import { neuesBild } from '../../../gemeinsam/grafik/bilder';
import { posenbild } from '../../../gemeinsam/figuren/posen';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import { leveltext } from '../leveldaten';
import type { Wer } from '../welt/typen';
import { Auswahlliste, type Listenpunkt } from './Auswahlliste';

const B = 236;
const FUSS = 78;
const OBEN = 112;
const BEIDE: Wer[] = ['muffin', 'brownie'];

/** Nach dem Wettfressen: Wer mehr hat, hüpft. Die andere Figur sitzt satt und zufrieden daneben. */
export class Wetttafel {
  private readonly tafel: Holztafel;
  private readonly liste: Auswahlliste;

  constructor(szene: Phaser.Scene, id: string, ernte: Record<Wer, number>, wege: Listenpunkt[]) {
    this.tafel = new Holztafel(szene, B, OBEN + 6 + Auswahlliste.hoehe(wege.length));
    this.tafel.schreibe(6, `${leveltext(id).name}: ${texte.wett_titel}`);
    this.tafel.grund.fillStyle(FARBE.holzDunkel).fillRect(20, 17, B - 40, 1);
    const meiste = Math.max(ernte.muffin, ernte.brownie);
    const gleich = ernte.muffin === ernte.brownie;
    BEIDE.forEach((wer, i) => this.zeige(szene, wer, Math.round(B * (0.27 + i * 0.46)), ernte[wer], gleich || ernte[wer] === meiste, gleich));
    this.liste = new Auswahlliste(this.tafel, OBEN, wege);
  }

  private zeige(szene: Phaser.Scene, wer: Wer, x: number, punkte: number, vorne: boolean, gleich: boolean): void {
    const { grund } = this.tafel;
    grund.fillStyle(FARBE.holzDunkel).fillRect(x - 47, 23, 94, 58);
    grund.fillStyle(vorne ? FARBE.auswahl : FARBE.salatHell).fillRect(x - 46, 24, 92, 56);
    grund.fillStyle(FARBE.salatDunkel).fillRect(x - 46, FUSS - 2, 92, 4);
    const bild = szene.add.sprite(x, FUSS, wer, posenbild(vorne ? 'popcornen' : 'fressen')).setOrigin(0.5, 1).setScrollFactor(0).setFlipX(wer === 'brownie');
    this.tafel.add(bild);
    if (vorne) szene.tweens.add({ targets: bild, y: FUSS - 9, duration: 190, yoyo: true, repeat: -1, repeatDelay: 260, ease: 'Quad.easeOut' });
    for (const seite of [-1, 1]) {
      const zeichen = neuesBild(szene, x + seite * 32, vorne ? 36 : 50, vorne ? 'stern' : 'herz').setScrollFactor(0);
      this.tafel.add(zeichen);
      szene.tweens.add({ targets: zeichen, y: '-=4', duration: 700, yoyo: true, repeat: -1, delay: seite * 150 + 150, ease: 'Sine.easeInOut' });
    }
    this.tafel.schreibe(84, texte.bisse.replace('{n}', String(punkte))).zentriere(x);
    this.tafel.schreibe(95, gleich ? texte.gleich : vorne ? texte.mehr : texte.auch, FARBE.tafel).zentriere(x);
  }

  aktualisiere(): void {
    this.liste.aktualisiere();
  }

  ordne(): void {
    this.tafel.mittig();
  }
}
