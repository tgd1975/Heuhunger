import * as Phaser from 'phaser';
import ansicht from '../../daten/ansicht.json';
import stufen from '../../daten/stufen.json';
import { geraeusch, starteMusik } from '../../../gemeinsam/ton';
import { Effekte } from '../darstellung/Effekte';
import { stelleKulisseAuf } from '../darstellung/Kulisse';
import { Leiste } from '../darstellung/Leiste';
import { Loch } from '../darstellung/Loch';
import { ladeBilder } from '../grafik';
import { zaehleAn } from '../oberflaeche/Anzaehltafel';
import { zeigeErklaerung } from '../oberflaeche/Erklaertafel';
import { zeigePause } from '../oberflaeche/Pausentafel';
import { schreibeGross } from '../oberflaeche/grossschrift';
import { werteAus } from '../regeln/auswertung';
import { Runde } from '../regeln/Runde';
import { TASTEN, type Stufe } from '../regeln/typen';
import { istErklaert, merkeErklaerung, merkeRunde, vorwissen } from '../spielstand';
import { TOUCH } from '../tasten';
import { texte } from '../texte';
import { reagiere } from './reaktionen';
import { Tasteneingabe } from './Tasteneingabe';

/** Nach einem Ruckler läuft das Spiel lieber kurz langsamer, als dass jemand unbemerkt verschwindet. */
const LAENGSTER_SCHRITT = 60;

/** Eine Runde am Bildschirm: Erklärung, Anzählen, sechzig Sekunden, Schluss. */
export class Rundenszene extends Phaser.Scene {
  runde!: Runde;
  private stufe!: Stufe;
  private zustand: 'wartet' | 'laeuft' | 'pause' | 'aus' = 'wartet';
  private loecher: Loch[] = [];
  private leiste!: Leiste;
  private effekte!: Effekte;
  private eingabe!: Tasteneingabe;

  constructor() {
    super('runde');
  }

  init(daten: { stufe: string }): void {
    this.stufe = stufen.find((s) => s.id === daten.stufe) as Stufe;
    this.zustand = 'wartet';
  }

  preload(): void {
    ladeBilder(this);
  }

  create(): void {
    starteMusik('auslauf');
    stelleKulisseAuf(this);
    this.add.image(0, 0, 'kuckuck-lippen').setOrigin(0).setDepth(ansicht.ebenen.lippen);
    this.runde = new Runde(this.stufe, Math.random, vorwissen());
    this.loecher = TASTEN.map((t) => new Loch(this, t, this.stufe.id === stufen[0].id));
    this.leiste = new Leiste(this, () => this.pausiere());
    this.effekte = new Effekte(this);
    this.eingabe = new Tasteneingabe(
      this,
      (t) => this.zustand === 'laeuft' && this.runde.druecke(t),
      (t) => this.runde.lasse(t),
    );
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => e.code === 'Escape' && this.pausiere());
    const beiWeg = (): void => this.pausiere();
    for (const art of ['blur', 'hidden']) this.game.events.on(art, beiWeg);
    this.events.once('shutdown', () => ['blur', 'hidden'].forEach((art) => this.game.events.off(art, beiWeg)));

    const los = (): void => {
      merkeErklaerung(this.stufe.id);
      this.zaehleAn(TOUCH ? texte.bereit_touch : texte.bereit);
    };
    if (istErklaert(this.stufe.id)) los();
    else zeigeErklaerung(this, this.stufe.id, los, () => this.insMenue());
  }

  update(_zeit: number, delta: number): void {
    const ms = Math.min(delta, LAENGSTER_SCHRITT);
    const { runde } = this;
    if (this.zustand === 'laeuft') runde.schritt(ms);
    for (const e of runde.nimmEreignisse()) {
      if (e.art === 'ende') this.beende();
      else reagiere(e, this.effekte, (t) => this.loecher[TASTEN.indexOf(t)].kappe);
    }
    this.leiste.zeige(runde.zeit, runde.punkte, runde.serie);
    if (this.zustand === 'pause') return;
    for (const loch of this.loecher) {
      const gast = this.zustand === 'aus' ? undefined : runde.gaeste.find((g) => g.taste === loch.taste);
      loch.aktualisiere(ms, gast, {
        gedrueckt: this.eingabe.gedrueckt.has(loch.taste),
        beschriftet: runde.buchstaben.sichtbar(loch.taste, runde.zeit),
      });
    }
  }

  // --- Ablauf ----------------------------------------------------------------

  /** Drei, zwei, eins, und erst dann läuft die Uhr. Inzwischen blinken die Tasten, auf denen die Finger warten. */
  private zaehleAn(text: string): void {
    for (const loch of this.loecher) if (ansicht.grundstellung.includes(loch.taste)) loch.kappe.zeigHer(ansicht.bereitMs * 3);
    zaehleAn(this, text, () => {
      geraeusch('wechsel');
      this.zustand = 'laeuft';
    });
  }

  private pausiere(): void {
    if (this.zustand !== 'laeuft') return;
    this.zustand = 'pause';
    this.eingabe.lasseAlles();
    const weiter = (): void => {
      this.zustand = 'wartet';
      this.zaehleAn(texte.weiter_gehts);
    };
    zeigePause(this, {
      weiter,
      hilfe: () => zeigeErklaerung(this, this.stufe.id, weiter, weiter),
      neu: () => this.scene.restart({ stufe: this.stufe.id }),
      aufhoeren: () => this.insMenue(),
    });
  }

  private beende(): void {
    this.zustand = 'aus';
    geraeusch('fertig');
    schreibeGross(this, 160, 82, texte.aus, 3).setDepth(ansicht.ebenen.zahlen);
    const ergebnis = werteAus(this.runde);
    const rekord = merkeRunde(this.stufe.id, ergebnis.punkte, this.runde.stand);
    this.time.delayedCall(ansicht.schlussMs, () => this.scene.start('ergebnis', { stufe: this.stufe.id, ergebnis, rekord }));
  }

  private insMenue(): void {
    this.scene.start('menue');
  }
}
