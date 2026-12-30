import * as Phaser from 'phaser';
import ansicht from '../../daten/ansicht.json';
import { lesezeitMs } from '../../../gemeinsam/schrift/lesezeit';
import { geraeusch, starteMusik } from '../../../gemeinsam/ton';
import { Effekte } from '../darstellung/Effekte';
import type { Griffbild } from '../darstellung/Griffbild';
import { Knackbild } from '../darstellung/Knackbild';
import { Kurbelbild } from '../darstellung/Kurbelbild';
import { Leiste, LEISTE_UNTEN } from '../darstellung/Leiste';
import { Schleichbild } from '../darstellung/Schleichbild';
import { Schnappbild } from '../darstellung/Schnappbild';
import { Tisch } from '../darstellung/Tisch';
import { Leuchtbild } from '../darstellung/Leuchtbild';
import { Tragbild } from '../darstellung/Tragbild';
import { hoereRad, tasteVon } from '../eingabe/maus';
import { ladeBilder } from '../grafik';
import { sageAn } from '../oberflaeche/Ansage';
import { zaehleAn } from '../oberflaeche/Anzaehltafel';
import { zeigeErklaerung } from '../oberflaeche/Erklaertafel';
import { schreibeGross } from '../oberflaeche/grossschrift';
import { zeigePause } from '../oberflaeche/Pausentafel';
import { werteAus } from '../regeln/auswertung';
import type { Kurbeln } from '../regeln/Kurbeln';
import { eines } from '../regeln/rechnen';
import type { Knacken } from '../regeln/Knacken';
import type { Leuchten } from '../regeln/Leuchten';
import { Runde } from '../regeln/Runde';
import type { Schleichen } from '../regeln/Schleichen';
import type { Schnappen } from '../regeln/Schnappen';
import type { Tragen } from '../regeln/Tragen';
import type { Ereignis, Griff, Griffart, Ort, Rundenart } from '../regeln/typen';
import { istErklaert, koennen, merkeErklaerung, merkeRunde } from '../spielstand';
import { texte } from '../texte';
import { reagiere } from './reaktionen';

/** Nach einem Ruckler läuft das Spiel lieber kurz langsamer, als dass etwas unbemerkt verschwindet. */
const LAENGSTER_SCHRITT = 60;

type Zustand = 'wartet' | 'laeuft' | 'pause' | 'aus';

const MAC = /Mac/.test(navigator.userAgent);

const BILDER: Record<Griffart, (szene: Phaser.Scene, griff: Griff) => Griffbild> = {
  schnappen: (szene, griff) => new Schnappbild(szene, griff as Schnappen),
  schleichen: (szene, griff) => new Schleichbild(szene, griff as Schleichen),
  tragen: (szene, griff) => new Tragbild(szene, griff as Tragen),
  leuchten: (szene, griff) => new Leuchtbild(szene, griff as Leuchten),
  knacken: (szene, griff) => new Knackbild(szene, griff as Knacken),
  kurbeln: (szene, griff) => new Kurbelbild(szene, griff as Kurbeln),
};

/** Eine Runde am Bildschirm: Erklärung, Anzählen, sechzig Sekunden, Schluss. */
export class Rundenszene extends Phaser.Scene {
  runde!: Runde;
  private art!: Rundenart;
  /** Was gerade am Tisch liegt. Im Coup zieht das der Runde erst nach, wenn die Meldung da ist */
  private spielart!: Griffart;
  private zustand: Zustand = 'wartet';
  private tisch!: Tisch;
  private bild?: Griffbild;
  private ansage?: Phaser.GameObjects.Container;
  private leiste!: Leiste;
  private effekte!: Effekte;
  private ruf?: Phaser.GameObjects.Container;

  constructor() {
    super('runde');
  }

  init(daten: { griff: Rundenart }): void {
    this.art = daten.griff;
    this.werde('wartet');
    this.ruf = undefined;
    this.bild = undefined;
    this.ansage = undefined;
  }

  preload(): void {
    ladeBilder(this);
  }

  create(): void {
    starteMusik('auslauf');
    this.tisch = new Tisch(this);
    this.runde = new Runde(this.art, Math.random, koennen(this.art), this.zeigerort(), this.lesezeiten());
    this.spielart = this.runde.spielart;
    // Im Coup kommt das erste Bild wie jedes weitere: mit seiner Ansage.
    if (this.art !== 'coup') this.stelleAuf(this.spielart);
    this.leiste = new Leiste(this, () => this.pausiere());
    this.effekte = new Effekte(this);
    this.richteEingabeEin();
    const los = (): void => {
      merkeErklaerung(this.art);
      this.zaehleAn(texte.bereit);
    };
    if (istErklaert(this.art)) los();
    else zeigeErklaerung(this, this.art, los, () => this.insMenue());
  }

  update(_zeit: number, delta: number): void {
    const ms = Math.min(delta, LAENGSTER_SCHRITT);
    if (this.zustand === 'laeuft') this.runde.schritt(ms);
    for (const e of this.runde.nimmEreignisse()) this.verarbeite(e);
    this.leiste.zeige(this.runde);
    this.tisch.aktualisiere();
    if (this.zustand !== 'pause') this.bild?.aktualisiere(ms);
    this.zeigeAnsage();
  }

  /** Wie lange man für die Ansage einer Spielart braucht, die man allein noch nie gespielt hat. */
  private lesezeiten(): Partial<Record<Griffart, number>> {
    const neue = (Object.keys(BILDER) as Griffart[]).filter((art) => !istErklaert(art));
    return Object.fromEntries(neue.map((art) => [art, lesezeitMs(texte.griffe[art].text)]));
  }

  private stelleAuf(spielart: Griffart): void {
    this.spielart = spielart;
    this.bild = BILDER[spielart](this, this.runde.griff);
  }

  private wechsle(spielart: Griffart): void {
    this.bild?.raeume();
    this.effekte.wechsle();
    this.stelleAuf(spielart);
    this.ansage?.destroy();
    this.ansage = sageAn(this, spielart);
  }

  /** Beim Anzählen und in der Pause steht sie nicht im Weg. */
  private zeigeAnsage(): void {
    if (!this.ansage) return;
    this.ansage.setVisible(this.zustand === 'laeuft');
    if (this.runde.ansageMs > 0) return;
    this.ansage.destroy();
    this.ansage = undefined;
  }

  /** Wo die Maus gerade steht. Fehlt, solange sie sich noch nie gerührt hat. */
  private zeigerort(): Ort | undefined {
    const p = this.input.activePointer;
    return !p.wasTouch && (p.moveTime || p.downTime) ? { x: p.x, y: p.y } : undefined;
  }

  private richteEingabeEin(): void {
    const { input } = this;
    input.mouse?.disableContextMenu();
    // Finger zählen hier nicht. Bewegungen gehen auch vor dem Start hinein, damit die Runde weiß, wo der Zeiger ist.
    input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (p.wasTouch) return;
      if (this.zustand === 'laeuft') this.runde.bewege({ x: p.x, y: p.y });
      else this.runde.zeiger = { x: p.x, y: p.y };
    });
    input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (p.wasTouch || p.y < LEISTE_UNTEN || this.zustand !== 'laeuft') return;
      const taste = tasteVon(p.button, (p.event as MouseEvent).ctrlKey, MAC);
      if (taste === 'links') this.runde.druecke({ x: p.x, y: p.y });
      if (taste === 'rechts') this.runde.drueckeRechts({ x: p.x, y: p.y });
    });
    for (const art of ['pointerup', 'pointerupoutside']) {
      input.on(art, (p: Phaser.Input.Pointer) => !p.wasTouch && p.button === 0 && this.zustand === 'laeuft' && this.runde.lasse({ x: p.x, y: p.y }));
    }
    const beiRad = (n: number): void => {
      if (this.zustand === 'laeuft') this.runde.drehe(n);
    };
    const radAus = hoereRad(this.game.canvas.parentElement ?? this.game.canvas, beiRad, MAC);
    this.events.once('shutdown', radAus);
    input.keyboard?.on('keydown', (e: KeyboardEvent) => e.code === 'Escape' && this.pausiere());
    const beiWeg = (): void => this.pausiere();
    for (const art of ['blur', 'hidden']) this.game.events.on(art, beiWeg);
    this.events.once('shutdown', () => ['blur', 'hidden'].forEach((art) => this.game.events.off(art, beiWeg)));
  }

  private verarbeite(e: Ereignis): void {
    // Alles davor gehört noch zum alten Bild, alles danach zum neuen.
    if (e.art === 'wechsel') this.wechsle(e.spielart);
    this.bild?.reagiere(e);
    reagiere(e, this.spielart, this.effekte);
    if (e.art === 'licht_an') {
      this.tisch.beleuchte(true);
      this.ruf = schreibeGross(this, 160, 84, eines(texte.licht, Math.random), 2).setDepth(ansicht.ebenen.zahlen);
    }
    if (e.art === 'licht_aus' || e.art === 'ende') {
      this.tisch.beleuchte(false);
      this.ruf?.destroy();
    }
    if (e.art === 'ende') this.beende();
  }

  // --- Ablauf ----------------------------------------------------------------

  /** Die Knöpfe am Rand sind nur da, wenn gerade nicht gespielt wird. */
  private werde(zustand: Zustand): void {
    this.zustand = zustand;
    document.documentElement.classList.toggle('imspiel', zustand === 'laeuft');
  }

  private zaehleAn(text: string): void {
    zaehleAn(this, text, () => {
      geraeusch('wechsel');
      this.werde('laeuft');
      // Beim Anzählen in ein anderes Fenster gewechselt: nicht ohne Hand losspielen.
      if (!document.hasFocus()) this.pausiere();
    });
  }

  private pausiere(): void {
    if (this.zustand !== 'laeuft') return;
    this.werde('pause');
    this.runde.griff.unterbrich();
    const weiter = (): void => {
      this.werde('wartet');
      this.zaehleAn(texte.weiter_gehts);
    };
    zeigePause(this, {
      weiter,
      hilfe: () => zeigeErklaerung(this, this.art, weiter, weiter),
      neu: () => this.scene.restart({ griff: this.art }),
      aufhoeren: () => this.insMenue(),
    });
  }

  private beende(): void {
    this.werde('aus');
    geraeusch('fertig');
    schreibeGross(this, 160, 82, texte.aus, 2).setDepth(ansicht.ebenen.zahlen);
    const ergebnis = werteAus(this.runde);
    const rekord = merkeRunde(ergebnis);
    this.time.delayedCall(ansicht.schlussMs, () => this.scene.start('ergebnis', { ergebnis, rekord }));
  }

  private insMenue(): void {
    this.scene.start('menue', { griff: this.art });
  }
}
