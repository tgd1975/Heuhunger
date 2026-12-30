import * as Phaser from 'phaser';
import { Figur } from '../../../gemeinsam/figuren/Figur';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { maleHolz } from '../../../gemeinsam/oberflaeche/Holztafel';
import { BREITE } from '../../../gemeinsam/rahmen/spiel';
import { lesezeitMs } from '../../../gemeinsam/schrift/lesezeit';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import { geraeusch, klick, knabbere, starteMusik } from '../../../gemeinsam/ton';
import buehne from '../../daten/buehne.json';
import { Salatblatt } from '../darstellung/Salatblatt';
import { hoere } from '../eingabe/ohr';
import { Kopfzeile } from '../oberflaeche/Kopfzeile';
import { t } from '../oberflaeche/texte';
import type { Blattregen, Regenereignis } from '../uebung/Blattregen';
import { hinweisZuFehler } from './hinweise';

const { boden: BODEN, plusAb: PLUS_AB } = buehne.regen;
/** Ruckelt der Rechner, fällt nichts auf einmal zu Boden. */
const HOECHSTENS = 60;

/** Salatblätter fangen. Was landet, frisst Muffin. Welcher Regen und was danach kommt, sagen die Unterklassen. */
export abstract class Blattszene extends Phaser.Scene {
  protected regen!: Blattregen;
  protected abstract readonly name: string;
  /** Was oben steht, sobald das Blatt mit dieser Nummer kommt. */
  protected abstract readonly hinweise: Readonly<Record<number, string>>;
  protected abstract readonly ende: string;
  private muffin!: Figur;
  private brownie!: Figur;
  private kopf!: Kopfzeile;
  private punkte!: Pixeltext;
  private readonly bilder = new Map<number, Salatblatt>();
  private vorbei = false;
  /** So lange braucht man noch zum Lesen, was oben steht. */
  private liestMs = 0;
  /** Der Name der Übung soll wieder hin, sobald man fertig gelesen hat. */
  private nameFehlt = false;

  protected abstract neuerRegen(): Blattregen;
  protected abstract zurueck(): void;
  /** Speichert das Ergebnis und liefert, wie es weitergeht. */
  protected abstract schliesse(): () => void;

  create(): void {
    this.vorbei = false;
    this.liestMs = 0;
    this.nameFehlt = false;
    this.bilder.clear();
    starteMusik('garten');
    this.add.image(-60, -40, 'hintergrund-garten').setOrigin(0);
    this.muffin = new Figur(this, 'muffin', 40, BODEN).setDepth(20);
    this.brownie = new Figur(this, 'brownie', 230, BODEN).setDepth(21).setFlipX(true);
    const zurueck = (): void => this.zurueck();
    maleHolz(this.add.graphics().setDepth(400), 0, -2, BREITE, 22);
    this.kopf = new Kopfzeile(this, zurueck);
    this.punkte = new Pixeltext(this, 34, 6, '0', FARBE.schrift).setDepth(500);
    this.regen = this.neuerRegen();
    hoere(this, {
      zeichen: (z, fest) => this.tippe(z, fest),
      steuer: (s) => {
        if (s === 'zurueck') zurueck();
        if (s === 'rueck') this.lassLos();
      },
    });
    this.zeigePunkte();
  }

  override update(_zeit: number, ms: number): void {
    if (this.vorbei) return;
    this.liestMs = Math.max(0, this.liestMs - ms);
    if (this.nameFehlt && !this.liestMs) this.zeigeName();
    for (const e of this.regen.aktualisiere(Math.min(HOECHSTENS, ms))) this.beiEreignis(e);
    for (const bild of this.bilder.values()) bild.bewege();
    if (this.regen.fertig) this.fertig();
  }

  /** Schreibt oben etwas hin, das mindestens so lange dasteht, wie man zum Lesen braucht. */
  private sage(text: string): void {
    this.kopf.schreibe(text);
    this.liestMs = lesezeitMs(text);
    this.nameFehlt = false;
  }

  private zeigeName(): void {
    this.kopf.schreibe(this.name);
    this.nameFehlt = false;
  }

  private tippe(z: string, feststell: boolean): void {
    if (this.vorbei) return;
    const soll = this.regen.ziel?.zeile.soll;
    const { antwort, ereignis } = this.regen.tippe(z, performance.now());
    if (antwort === 'egal') return;
    if (antwort === 'falsch') {
      geraeusch('mutlos');
      const hinweis = hinweisZuFehler(soll, z, feststell);
      if (hinweis) this.sage(hinweis);
      const { muffin } = this;
      if (muffin.angle === 0) this.tweens.add({ targets: muffin, angle: { from: -6, to: 6 }, duration: 70, yoyo: true, repeat: 1, onComplete: () => muffin.setAngle(0) });
      return;
    }
    klick();
    if (ereignis) this.beiEreignis(ereignis);
    const { ziel } = this.regen;
    if (ziel) {
      const bild = this.bilder.get(ziel.nr);
      bild?.setDepth(30).schreibe();
    }
  }

  private lassLos(): void {
    this.regen.lassLos();
    for (const bild of this.bilder.values()) bild.setDepth(10);
  }

  private beiEreignis(e: Regenereignis): void {
    const { blatt } = e;
    if (e.art === 'blatt') {
      this.bilder.set(blatt.nr, new Salatblatt(this, blatt).setDepth(10));
      const hinweis = this.hinweise[blatt.nr];
      if (hinweis) this.sage(hinweis);
      return;
    }
    const bild = this.bilder.get(blatt.nr);
    this.bilder.delete(blatt.nr);
    if (e.art === 'gefangen') {
      this.fange(bild, e.punkte);
      this.nameFehlt = true;
    } else {
      this.friss(bild);
      // Ein Hinweis, den man gerade liest, geht vor.
      if (!this.liestMs) this.sage(t('regen_muffin'));
    }
    this.zeigePunkte();
  }

  /** Brownie springt zum Blatt und nimmt es mit hinunter. */
  private fange(bild: Salatblatt | undefined, punkte: number): void {
    if (!bild) return;
    geraeusch('salat');
    const x = Phaser.Math.Clamp(bild.x, 24, BREITE - 24);
    // Auch ganz oben Gefangenes zeigt seine Punkte unter dem Brett.
    const y = Math.max(PLUS_AB, bild.y);
    const plus = new Pixeltext(this, 0, y, `+${punkte}`, FARBE.schrift).setDepth(300).zentriere(bild.x);
    this.tweens.add({ targets: plus, y: y - 16, alpha: 0, duration: 800, onComplete: () => plus.destroy() });
    const { brownie } = this;
    this.tweens.killTweensOf(brownie);
    const hoch = Math.max(8, BODEN - (bild.y + 40));
    brownie.setY(BODEN);
    void brownie.springeNach(x, BODEN, hoch, 420).then(() => brownie.pose('fressen'));
    bild.verschwinde(x, Math.min(BODEN - 30, bild.y + 20), 260);
  }

  /** Muffin kriecht hin und erledigt das. */
  private friss(bild: Salatblatt | undefined): void {
    if (!bild) return;
    geraeusch('landet');
    const { muffin } = this;
    this.tweens.killTweensOf(muffin);
    muffin.setAngle(0).setY(BODEN);
    const x = Phaser.Math.Clamp(bild.x, 24, BREITE - 24);
    void muffin.geheZu(x, 130, 'kriechen').then(() => {
      muffin.pose('fressen');
      knabbere();
      bild.verschwinde(x, BODEN - 14, 500);
    });
  }

  private zeigePunkte(): void {
    const { regen } = this;
    this.punkte.setze(t('regen_punkte', { punkte: regen.punkte }));
    this.kopf.zeigeFortschritt(regen.anteil);
  }

  private fertig(): void {
    this.vorbei = true;
    const weiter = this.schliesse();
    geraeusch('fertig');
    this.kopf.schreibe(this.ende);
    this.time.delayedCall(1500, weiter);
  }
}
