import * as Phaser from 'phaser';
import garten from '../../daten/garten.json';
import { BREITE } from '../anzeige';
import { leveltext, reihenfolge } from '../leveldaten';
import type { Eintrag } from '../rangliste';
import { gesamtrekorde, rekorde, type Listenart } from '../spielstand';
import { istNurAllein } from '../zugang';
import zuZweit from '../../daten/texte/zuzweit.json';
import { klick } from '../../../gemeinsam/ton';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { maleHolz } from '../../../gemeinsam/oberflaeche/Holztafel';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import { t } from './texte';

const B = 288;
const H = 92;
const JE_SEITE = 3;
const SPALTE = B / JE_SEITE;
const GESAMT = 'gesamt';

/** Zuerst alles zusammen, dann Welt für Welt mit ihrem Garten. */
const ALLE = [GESAMT, ...reihenfolge.geschichte.flatMap((id) => [id, ...garten.level.filter((l) => l.nach === id).map((l) => l.id)])];
const SPALTEN: Record<Listenart, string[]> = { allein: ALLE, zuzweit: ALLE.filter((id) => id === GESAMT || !istNurAllein(id)) };

/** Bestenlisten zum Blättern, eine Spalte pro Level. Allein und zu zweit sind zwei getrennte Hefte. */
export class Rekordtafel extends Phaser.GameObjects.Container {
  private seite = 0;
  private readonly neueArt: Listenart;
  private inhalt: Phaser.GameObjects.GameObject[] = [];

  /** `neu`: Level und Platz (ab 1) eines frischen Eintrags, der hervorgehoben wird. */
  constructor(
    szene: Phaser.Scene,
    beiSchliessen: () => void,
    private readonly neu?: { level: string; platz: number },
    private art: Listenart = 'allein',
  ) {
    super(szene, (BREITE - B) / 2, 58);
    this.neueArt = art;
    if (neu) this.seite = Math.max(0, Math.floor(this.spalten.indexOf(neu.level) / JE_SEITE));
    const g = szene.add.graphics();
    maleHolz(g, 0, 0, B, H);
    this.add(g);
    g.setInteractive(new Phaser.Geom.Rectangle(0, 0, B, H), Phaser.Geom.Rectangle.Contains);
    g.on('pointerup', (zeiger: Phaser.Input.Pointer) => {
      const x = zeiger.worldX - this.x;
      if (zeiger.worldY - this.y < 16) this.wechsleListe();
      else if (x < B / 4) this.blaettere(-1);
      else if (x > (B * 3) / 4) this.blaettere(1);
      else beiSchliessen();
    });
    this.setDepth(40);
    szene.add.existing(this);
    this.zeichne();
  }

  private get spalten(): string[] {
    return SPALTEN[this.art];
  }

  private get seiten(): number {
    return Math.ceil(this.spalten.length / JE_SEITE);
  }

  /** Wechselt zwischen den Listen für eine Person und für zwei, möglichst beim selben Level. */
  wechsleListe(): void {
    const erstes = this.spalten[this.seite * JE_SEITE];
    this.art = this.art === 'allein' ? 'zuzweit' : 'allein';
    this.seite = Math.max(0, Math.floor(this.spalten.indexOf(erstes) / JE_SEITE));
    klick();
    this.zeichne();
  }

  blaettere(weite: number): void {
    this.seite = (this.seite + weite + this.seiten) % this.seiten;
    klick();
    this.zeichne();
  }

  private zeichne(): void {
    this.inhalt.forEach((o) => o.destroy());
    const g = this.scene.add.graphics();
    this.inhalt = [g];
    this.spalten.slice(this.seite * JE_SEITE, (this.seite + 1) * JE_SEITE).forEach((id, i) => this.spalte(g, id, i));
    this.text(0, 4, this.art === 'allein' ? zuZweit.liste_allein : zuZweit.liste_zuzweit).zentriere(B / 2);
    this.text(0, H - 12, t('zurueck')).zentriere(B / 2);
    this.text(8, H - 12, '◀');
    this.text(B - 14, H - 12, '▶');
    this.text(0, 4, `${this.seite + 1}/${this.seiten}`, FARBE.tafel).setX(B - 24);
    this.add(this.inhalt);
  }

  private spalte(g: Phaser.GameObjects.Graphics, id: string, i: number): void {
    const mitte = SPALTE * (i + 0.5);
    const liste: Eintrag[] = id === GESAMT ? gesamtrekorde(this.art) : rekorde(id, this.art);
    this.text(0, 18, id === GESAMT ? t(GESAMT) : garten.level.some((l) => l.id === id) ? leveltext(id).name : `LEVEL ${id}`).zentriere(mitte);
    g.fillStyle(FARBE.holzDunkel).fillRect(mitte - 40, 28, 80, 1);
    if (liste.length === 0) this.text(0, 42, t('rekorde_leer'), FARBE.gesperrt).zentriere(mitte);
    liste.forEach((e, platz) => {
      const y = 31 + platz * 9;
      if (this.art === this.neueArt && this.neu?.level === id && this.neu.platz === platz + 1) g.fillStyle(FARBE.auswahl).fillRect(mitte - 45, y, 90, 9);
      this.text(Math.round(mitte - 43), y, `${platz + 1}. ${e.name}`);
      const punkte = this.text(0, y, String(e.punkte));
      punkte.setX(Math.round(mitte + 43 - punkte.breite));
    });
  }

  private text(x: number, y: number, text: string, farbe: number = FARBE.schrift): Pixeltext {
    const zeile = new Pixeltext(this.scene, x, y, text, farbe);
    this.inhalt.push(zeile);
    return zeile;
  }
}
