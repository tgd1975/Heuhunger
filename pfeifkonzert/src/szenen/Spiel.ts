import * as Phaser from 'phaser';
import { Auswahl } from '../../../gemeinsam/oberflaeche/Auswahl';
import { zeigePause } from '../../../gemeinsam/oberflaeche/Pausentafel';
import { imSpiel } from '../../../gemeinsam/rahmen/imSpiel';
import ALLGEMEIN from '../../daten/texte/allgemein.json';
import WERTE from '../../daten/werte.json';
import { Blase } from '../darstellung/Blase';
import { BILD, Raumbild } from '../darstellung/Raumbild';
import { frischeSteuerung, menuesteuerung } from '../eingabe/menue';
import { Spieleingabe } from '../eingabe/Spieleingabe';
import { NachDemLoslassen } from '../eingabe/tipp';
import { geraeusch, haltMusikVorAntwort, musik, schieferTon, stabton } from '../klang';
import { Heft, HEFTFELDER } from '../oberflaeche/Heft';
import { LEISTE, Leiste } from '../oberflaeche/Leiste';
import { frage, type Frage } from '../oberflaeche/Rueckfrage';
import { loesche, merkeDurch, neueSaat, speichere } from '../spielstand';
import { neuerStand, type Stand } from '../welt/stand';
import type { Ereignis, Wer } from '../welt/typen';
import { SCHRITT, Welt } from '../welt/Welt';

const SCHRITT_MS = SCHRITT * 1000;

/** Die eine Spielszene: füttert die Welt mit Eingaben und zeigt, was in ihr passiert. */
export class Spiel extends Phaser.Scene {
  welt!: Welt;
  eingabe!: Spieleingabe;
  private raumbild!: Raumbild;
  private leiste!: Leiste;
  private heftbild!: Heft;
  private blase!: Blase;
  private schwarz!: Phaser.GameObjects.Rectangle;
  private rest = 0;
  /** Bis wann ein Klangstab leuchtet, in Schritten */
  private angeschlagen: number[] = [];
  private heftNeu = false;
  private pausentafel?: Auswahl;
  private rueckfrage?: Frage;
  private pausiert = false;
  /** Zum Abspann oder zur Wahl erst, wenn der Finger vom letzten Gesprächstipp wieder oben ist */
  private wechsel = new NachDemLoslassen();

  constructor() {
    super('spiel');
  }

  create(daten: { wer: Wer; stand?: Stand }): void {
    imSpiel(true);
    this.welt = new Welt({ wer: daten.wer, stand: daten.stand ?? neuerStand(neueSaat()) });
    this.eingabe = new Spieleingabe();
    this.raumbild = new Raumbild(this);
    this.leiste = new Leiste(this);
    this.heftbild = new Heft(this);
    this.blase = new Blase(this);
    this.schwarz = this.add.rectangle(0, 0, BILD.breite, 180, 0x000000).setOrigin(0).setScrollFactor(0).setDepth(800).setAlpha(0);
    this.rest = 0;
    this.angeschlagen = [];
    this.heftNeu = false;
    this.pausiert = false;
    this.pausentafel = undefined;
    this.rueckfrage = undefined;
    this.wechsel = new NachDemLoslassen();
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.tippe(p.x, p.y));
    // Fenster gewechselt, Hilfe offen, Handy hochkant: Pause.
    const weg = (): void => this.pause();
    for (const art of ['blur', 'hidden']) this.game.events.on(art, weg);
    this.events.once('shutdown', () => {
      for (const art of ['blur', 'hidden']) this.game.events.off(art, weg);
      this.eingabe.ende();
      musik.loese();
      imSpiel(false);
    });
    this.verarbeite(this.welt.schritt());
    this.zeichne();
  }

  override update(_zeit: number, delta: number): void {
    const menue = menuesteuerung();
    menue.lies();
    this.eingabe.lies();
    if (this.pausiert) {
      (this.rueckfrage?.auswahl ?? this.pausentafel)?.lies(menue);
      return;
    }
    // Beim Spielen zählen nur die Tasten des Spiels.
    menue.leere();
    this.eingabe.heftOffen = this.welt.heft.offen;
    if (this.eingabe.nimmPause()) return this.pause();
    // Ein Ruckler holt höchstens ein paar Schritte nach.
    this.rest = Math.min(this.rest + delta, SCHRITT_MS * 6);
    while (this.rest >= SCHRITT_MS) {
      this.rest -= SCHRITT_MS;
      this.verarbeite(this.welt.schritt(this.eingabe.naechste()));
    }
    musik.spiele(this.welt.musik());
    musik.stimme(this.welt.tonzahl);
    musik.stelle(this.time.now, this.welt.vorsummen.quelle !== undefined);
    this.zeichne();
    this.wechsel.pruefe(this.input.activePointer.isDown);
  }

  private zeichne(): void {
    const w = this.welt;
    this.raumbild.zeichne(w, w.ziel, ALLGEMEIN.druecken[this.eingabe.geraet], this.eingabe.geraet !== 'touch');
    this.blase.zeichne(w, this.cameras.main.scrollX);
    this.leiste.zeichne(w, {
      angeschlagen: (ton) => w.t < (this.angeschlagen[ton] ?? 0),
      schulter: this.eingabe.schulter,
      neu: this.heftNeu,
      taste: ALLGEMEIN.heft.taste[this.eingabe.geraet],
    });
    this.heftbild.zeichne(w, w.heft.offen && w.heft.loesung ? w.hinweise.loesung() : undefined);
    if (w.heft.offen) this.heftNeu = false;
  }

  private verarbeite(ereignisse: Ereignis[]): void {
    for (const e of ereignisse) {
      if (e.art === 'ton' || e.art === 'summ') {
        stabton(e.nr, e.art === 'summ' ? WERTE.summen.je_ton : WERTE.ton);
        this.angeschlagen[e.nr] = this.welt.t + Math.round(WERTE.ton * 60);
        if (e.art === 'ton') musik.gepfiffen(this.time.now);
      } else if (e.art === 'schief') schieferTon();
      else if (e.art === 'klang') geraeusch(e.name);
      else if (e.art === 'musikHalt') {
        musik.angehalten();
        void haltMusikVorAntwort().then((s) => this.eingabe.gib({ musikDauer: s }));
      } else if (e.art === 'gespeichert') speichere(this.welt.wer, e.stand);
      else if (e.art === 'gelernt' || e.art === 'heftwink') this.heftNeu = true;
      else if (e.art === 'schnitt') {
        this.schwarz.setAlpha(1);
        this.tweens.add({ targets: this.schwarz, alpha: 0, delay: 350, duration: 300 });
      } else if (e.art === 'durch') {
        merkeDurch(this.welt.wer);
        this.wechsel.merke(() => this.scene.start('abspann', { wer: this.welt.wer }));
      } else if (e.art === 'hinaus') this.wechsel.merke(() => this.scene.start(e.nach));
      else if (e.art === 'anschluss' && import.meta.env.DEV) console.info(`Den Raum „${e.raum}“ gibt es noch nicht.`);
    }
  }

  /** Maus und Finger: auf die Leiste, ins Heft oder in den Raum */
  private tippe(x: number, y: number): void {
    if (this.pausiert) return;
    const w = this.welt;
    this.eingabe.geraet = 'touch';
    const { pause } = LEISTE;
    const in_ = (f: readonly number[]) => x >= f[0] && x < f[0] + f[2] && y >= f[1] && y < f[1] + f[3];
    if (x >= pause.x - 3 && y < pause.y + pause.groesse) return this.pause();
    if (y >= LEISTE.greifen) {
      if (x < LEISTE.staebe) this.eingabe.gib({ ton: Math.floor(x / LEISTE.feld) });
      else if (x < LEISTE.kasterl.bis) this.eingabe.gib({ zurueck: true });
      else if (w.hatHeft) this.eingabe.gib({ heft: true });
      return;
    }
    if (w.wartetAufWeiter) return this.eingabe.gib({ weiter: true });
    if (w.heft.offen) {
      if (in_(HEFTFELDER.weiter)) this.eingabe.gib({ blaettern: w.heft.seite ? -1 : 1 });
      else if (in_(HEFTFELDER.loesung) || w.heft.loesung) this.eingabe.gib({ loesung: true });
      return;
    }
    const raumX = x + this.cameras.main.scrollX;
    const getroffen = this.zielBei(raumX, y);
    if (!getroffen) return this.eingabe.gib({ gehZu: raumX });
    // Das erste Mal geht man hin, auf den goldenen Eckerln wird gestupst.
    if (w.ziel?.id === getroffen) this.eingabe.gib({ stupsen: true });
    else this.eingabe.gib({ ziel: getroffen });
  }

  /** Das Ziel unter dem Finger: am liebsten das mit den Eckerln, sonst das kleinste */
  private zielBei(x: number, y: number): string | undefined {
    const w = this.welt;
    const trifft = w.alleZiele().flatMap((z) => {
      const k = this.raumbild.kasten(w, z);
      if (!k) return [];
      // Kleines ist mit dem Finger schwer zu treffen.
      const b = Math.max(k[2], 22);
      const h = Math.max(k[3], 22);
      const links = k[0] - (b - k[2]) / 2;
      const oben = k[1] - (h - k[3]) / 2;
      return x >= links && x <= links + b && y >= oben && y <= oben + h ? [{ id: z.id, flaeche: b * h }] : [];
    });
    if (trifft.some((t) => t.id === w.ziel?.id)) return w.ziel!.id;
    return trifft.sort((a, b) => a.flaeche - b.flaeche)[0]?.id;
  }

  private pause(): void {
    if (this.pausiert || !this.sys.isActive()) return;
    this.pausiert = true;
    frischeSteuerung();
    this.eingabe.leere();
    imSpiel(false);
    this.zeigePausentafel();
  }

  private zeigePausentafel(): void {
    this.rueckfrage = undefined;
    this.pausentafel = zeigePause(this, ALLGEMEIN.menue.pause, [], {
      weiter: () => this.weiter(),
      // In einem Raum zum Anschauen heißt das: noch einmal anschauen. Gelöscht wird dort nichts.
      neu: () => (this.welt.raum.nieSpeichern ? this.scene.restart({ wer: this.welt.wer, stand: { ...neuerStand(neueSaat()), raum: this.welt.raum.id } }) : this.fragVonVorn()),
      menue: () => this.scene.start('wahl'),
    });
  }

  private weiter(): void {
    this.pausiert = false;
    this.pausentafel = undefined;
    this.eingabe.leere();
    this.rest = 0;
    imSpiel(true);
  }

  private fragVonVorn(): void {
    const wer = this.welt.wer;
    this.pausentafel = undefined;
    this.rueckfrage = frage(this, ALLGEMEIN.menue.frage[wer], ALLGEMEIN.menue.frage.ja, {
      ja: () => {
        loesche(wer);
        this.scene.restart({ wer, stand: neuerStand(neueSaat()) });
      },
      nein: () => this.zeigePausentafel(),
    });
  }
}
