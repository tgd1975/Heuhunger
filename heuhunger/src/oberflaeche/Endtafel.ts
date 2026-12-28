import type * as Phaser from 'phaser';
import { neuesBild } from '../../../gemeinsam/grafik/bilder';
import { leveltext, platzVon } from '../leveldaten';
import type { Auszeichnungen } from '../spielstand';
import { geraeusch } from '../../../gemeinsam/ton';
import { Auswahlliste, type Listenpunkt } from './Auswahlliste';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import { t } from './texte';

const B = 208;
const SPALTE = 64;
/** Hier beginnen die Punktezeilen unter den drei Orden. */
const OBEN = 71;
const ORDEN: { art: keyof Auszeichnungen; bild: string }[] = [
  { art: 'leckerli', bild: 'symbol_leckerli' },
  { art: 'teller', bild: 'symbol_teller' },
  { art: 'unerwischt', bild: 'symbol_unerwischt' },
];

/** Nach dem Level: die drei Auszeichnungen klappen nacheinander auf. */
export class Endtafel {
  private readonly tafel: Holztafel;
  private readonly liste: Auswahlliste;

  constructor(szene: Phaser.Scene, id: string, geholt: Auszeichnungen, zahlen: Record<keyof Auszeichnungen, string>, zeilen: string[], wege: Listenpunkt[]) {
    this.tafel = new Holztafel(szene, B, OBEN + zeilen.length * 10 + 8 + Auswahlliste.hoehe(wege.length));
    this.tafel.schreibe(6, `${platzVon(id)}  ${leveltext(id).name}`);
    ORDEN.forEach(({ art, bild }, i) => {
      const x = Math.round(B / 2 + (i - 1) * SPALTE);
      this.tafel.grund.fillStyle(FARBE.holzDunkel).fillRect(x - 15, 21, 30, 26);
      this.tafel.grund.fillStyle(geholt[art] ? FARBE.auswahl : FARBE.tafel).fillRect(x - 14, 22, 28, 24);
      const orden = neuesBild(szene, x, 34, bild).setScrollFactor(0);
      if (!geholt[art]) orden.setTint(0x4a2e1c).setAlpha(0.45);
      this.tafel.add(orden);
      if (geholt[art]) {
        orden.setScale(0);
        szene.tweens.add({ targets: orden, scale: 2, delay: 250 + i * 280, duration: 160, ease: 'Back.easeOut', onStart: () => geraeusch('leckerli') });
      } else orden.setScale(2);
      this.tafel.schreibe(50, [t(art), zahlen[art]], geholt[art] ? FARBE.schrift : FARBE.gesperrt).zentriere(x);
    });
    zeilen.forEach((z, i) => this.tafel.schreibe(OBEN + i * 10, z));
    this.liste = new Auswahlliste(this.tafel, OBEN + zeilen.length * 10 + 3, wege);
  }

  aktualisiere(): void {
    this.liste.aktualisiere();
  }

  ordne(): void {
    this.tafel.mittig();
  }
}
