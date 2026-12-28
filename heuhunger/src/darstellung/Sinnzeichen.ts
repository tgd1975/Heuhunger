import type * as Phaser from 'phaser';
import knoepfe from '../../daten/knoepfe.json';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import type { Figurkoerper } from '../welt/Figurkoerper';
import { mitteX, unten } from '../welt/geometrie';
import type { Wer } from '../welt/typen';
import type { Welt } from '../welt/Welt';
import { EBENE } from './ebenen';

const BILD = { muffin: knoepfe.bilder.auge, brownie: knoepfe.bilder.nase };
/** So lange muss man stehen, bis das Zeichen erscheint. */
const NACH_S = 0.35;
const HALTEN_S = 0.5;

/**
 * Auge bei Muffin oder Nase bei Brownie: Hier kann man schauen oder schnuppern.
 * Beim Halten füllt sich ein Balken. Nach dem ersten Mal im Level bleibt das Zeichen weg, außer man hält die Taste.
 */
export class Sinnzeichen {
  private readonly stift: Phaser.GameObjects.Graphics;
  private readonly kann = { muffin: false, brownie: false };
  private readonly steht = { muffin: 0, brownie: 0 };

  constructor(
    szene: Phaser.Scene,
    private readonly welt: Welt,
  ) {
    this.stift = szene.add.graphics().setDepth(EBENE.zeichen + 1);
  }

  bei(art: string): void {
    if (art === 'sondiert') this.kann.muffin = true;
    if (art === 'geschnuppert' || art === 'riecht_nichts' || art === 'fenchelnase') this.kann.brownie = true;
  }

  zeichne(dt: number): void {
    this.stift.clear();
    for (const f of this.welt.figuren) {
      if (this.welt.gespielte.includes(f)) this.zeige(f, dt);
      else this.steht[f.wer] = 0;
    }
  }

  private zeige(f: Figurkoerper, dt: number): void {
    this.steht[f.wer] = f.aufBoden && Math.abs(f.vx) < 1 && f.haltung === 'normal' ? this.steht[f.wer] + dt : 0;
    const haelt = f.sinnZeit > 0;
    const verboten = haelt && f.wer === 'muffin' && !f.deckung;
    const bereit = this.steht[f.wer] > NACH_S && !this.kann[f.wer] && (f.wer === 'brownie' || f.deckung) && this.lohntSich(f.wer);
    if (!verboten && !bereit && !(haelt && f.sinnZeit < HALTEN_S)) return;
    // Vor der Schnauze statt über dem Kopf, dort sitzen Sprechblasen.
    this.male(Math.round(mitteX(f)) - 9 + f.blick * 27, Math.round(unten(f)) - 29, BILD[f.wer], verboten, haelt ? Math.min(1, f.sinnZeit / HALTEN_S) : 0);
  }

  /** In Leveln, in denen es nichts zu entdecken gibt, soll das Zeichen nicht ablenken. */
  private lohntSich(wer: Wer): boolean {
    const { karte, level, roboter, duftmarken } = this.welt;
    if (wer === 'brownie') return duftmarken.length > 0 || level.zeit === undefined;
    return level.erstSchauen !== undefined || level.blickNoetig !== undefined || level.verbindungen !== undefined || roboter.length > 0 || karte.enthaelt('f');
  }

  private male(x: number, y: number, muster: string[], verboten: boolean, fortschritt: number): void {
    const g = this.stift;
    g.fillStyle(FARBE.blaseRand).fillRect(x, y + 1, 18, 14).fillRect(x + 1, y, 16, 16);
    g.fillStyle(verboten ? FARBE.warnung : FARBE.blase).fillRect(x + 1, y + 1, 16, 14);
    g.fillStyle(FARBE.blaseRand).fillRect(x + 7, y + 16, 4, 1).fillRect(x + 8, y + 17, 2, 1);
    const oben = y + 3 + Math.floor((10 - muster.length) / 2);
    muster.forEach((zeile, dy) => [...zeile].forEach((z, dx) => z === '#' && g.fillRect(x + 3 + dx, oben + dy, 1, 1)));
    if (verboten) for (let i = 0; i < 12; i++) g.fillStyle(FARBE.hell).fillRect(x + 3 + i, y + 2 + i, 2, 1);
    else if (fortschritt > 0) g.fillStyle(FARBE.salatDunkel).fillRect(x + 1, y + 13, Math.round(16 * fortschritt), 2);
  }
}
