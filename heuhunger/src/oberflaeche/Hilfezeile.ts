import type * as Phaser from 'phaser';
import { raender } from '../anzeige';
import { EBENE } from '../darstellung/ebenen';
import { mitTasten } from '../eingabe';
import { KACHEL, mitteX } from '../welt/geometrie';
import type { Welt } from '../welt/Welt';
import daten from '../../daten/gespraech.json';
import hinweise from '../../daten/texte/hinweise.json';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Pixeltext, ZEILENHOEHE } from '../../../gemeinsam/schrift/Pixeltext';
import { umbrich } from '../../../gemeinsam/schrift/schrift';

const HOECHSTBREITE = 270;

/** Kurze Bedienhinweise am unteren Rand, mit den Tasten des zuletzt benutzten Geräts. */
export class Hilfezeile {
  private readonly grund: Phaser.GameObjects.Graphics;
  private readonly text: Pixeltext;
  private jetzt = '';
  private hinweis = '';
  private hinweisBis = 0;
  /** Der letzte Satz zum Ort: Er bleibt noch stehen, wenn man rasch weiterläuft. */
  private satz = '';
  private satzBis = 0;
  private erklaert = false;

  constructor(
    private readonly szene: Phaser.Scene,
    private readonly welt: Welt,
  ) {
    this.grund = szene.add.graphics().setScrollFactor(0).setDepth(EBENE.anzeige);
    this.text = new Pixeltext(szene, 0, 0, ' ', FARBE.hell).fest().setDepth(EBENE.anzeige + 1);
  }

  /** Erzwingt den Neuaufbau, etwa nach einer Änderung der Bildgröße. */
  ordne(): void {
    this.jetzt = '\n';
  }

  /** Zeigt für ein paar Sekunden den Hinweis zu einem Ereignis, falls es einen gibt. */
  bei(ereignis: string): void {
    const text = ereignis === 'sondiert' ? this.gesehen() : (hinweise as Record<string, string>)[ereignis];
    if (!text) return;
    this.hinweis = text;
    this.hinweisBis = this.welt.zeit + daten.hinweis.sekunden;
  }

  /** Beim ersten Schauen im Level: was die Farben und Linien bedeuten. */
  private gesehen(): string {
    if (this.erklaert) return '';
    this.erklaert = true;
    const { karte, level, roboter, funde } = this.welt;
    return [
      karte.enthaelt('f') && hinweise.gesehen_hohl,
      level.verbindungen && hinweise.gesehen_linien,
      roboter.some((r) => r.an) && hinweise.gesehen_roboter,
      funde.some((d) => d.art === 'leckerli' && !d.weg) && hinweise.gesehen_leckerli,
    ].filter(Boolean).join('. ');
  }

  zeichne(): void {
    const { figur, level } = this.welt;
    const spalte = mitteX(figur) / KACHEL;
    const treffer = (level.hilfe ?? []).filter((h) => spalte >= h.von && spalte <= h.bis + 1 && (!h.wer || h.wer === figur.wer));
    const hier = treffer.map((h) => h.text).join('\n');
    if (hier && hier !== this.satz) this.satzBis = this.welt.zeit + daten.hinweis.mindestens;
    if (hier || this.welt.zeit >= this.satzBis) this.satz = hier;
    const saetze = (this.welt.zeit < this.hinweisBis ? this.hinweis : this.satz).split('\n').filter(Boolean);
    const text = saetze.map((h) => mitTasten(h).replace(/ {2,}/g, ' - ')).join('\n');
    if (text === this.jetzt) return;
    this.jetzt = text;
    this.grund.clear();
    this.text.setVisible(text !== '');
    if (!text) return;
    const { unten } = raender();
    const { width, height } = this.szene.scale;
    const links = unten.links + 4;
    const platz = width - links - unten.rechts - 4;
    const zeilen = text.split('\n').flatMap((z) => umbrich(z, Math.min(HOECHSTBREITE, platz - 10)));
    const h = zeilen.length * ZEILENHOEHE + 5;
    const y = height - h - 2;
    this.text.setze(zeilen, FARBE.hell, true).zentriere(links + platz / 2).setY(y + 2);
    const b = this.text.breite + 12;
    this.grund.fillStyle(FARBE.dunkel, 0.82).fillRect(this.text.x - 6, y, b, h).fillRect(this.text.x - 7, y + 1, b + 2, h - 2);
  }
}
