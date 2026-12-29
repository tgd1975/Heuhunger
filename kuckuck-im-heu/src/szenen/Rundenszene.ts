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
import { Satz } from '../regeln/Satz';
import type { Stufe } from '../regeln/typen';
import { bestleistung, gewaehlterSatz, istErklaert, merkeErklaerung, merkeRunde, vorwissen, willLeertaste } from '../spielstand';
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
  private satz!: Satz;
  private kennung = '';
  private zustand: 'wartet' | 'laeuft' | 'pause' | 'aus' = 'wartet';
  private loecher: Loch[] = [];
  private leiste!: Leiste;
  private effekte!: Effekte;
  private eingabe!: Tasteneingabe;

  constructor() {
    super('runde');
  }

  init(daten: { stufe: string }): void {
    this.satz = new Satz(gewaehlterSatz(), willLeertaste());
    this.kennung = this.satz.kennung(daten.stufe);
    this.stufe = stufen.find((s) => s.id === daten.stufe) as Stufe;
    this.zustand = 'wartet';
  }

  preload(): void {
    ladeBilder(this);
  }

  create(): void {
    starteMusik('auslauf');
    stelleKulisseAuf(this, this.satz);
    this.runde = new Runde(this.stufe, this.satz, Math.random, vorwissen(this.kennung, this.satz.tasten));
    this.loecher = this.satz.tasten.map((t) => new Loch(this, t, this.satz.angaben[t], this.stufe.id === stufen[0].id));
    this.leiste = new Leiste(this, () => this.pausiere());
    this.effekte = new Effekte(this);
    this.eingabe = new Tasteneingabe(
      this,
      this.satz,
      (t) => this.zustand === 'laeuft' && this.runde.druecke(t),
      (t) => this.runde.lasse(t),
    );
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => e.code === 'Escape' && this.pausiere());
    const beiWeg = (): void => this.pausiere();
    for (const art of ['blur', 'hidden']) this.game.events.on(art, beiWeg);
    this.events.once('shutdown', () => ['blur', 'hidden'].forEach((art) => this.game.events.off(art, beiWeg)));

    const los = (): void => {
      merkeErklaerung(this.kennung);
      this.zaehleAn(TOUCH ? texte.bereit_touch : texte.saetze[this.satz.id as keyof typeof texte.saetze].bereit);
    };
    if (istErklaert(this.kennung)) los();
    else zeigeErklaerung(this, this.stufe.id, this.satz, los, () => this.insMenue());
  }

  update(_zeit: number, delta: number): void {
    const ms = Math.min(delta, LAENGSTER_SCHRITT);
    const { runde } = this;
    if (this.zustand === 'laeuft') runde.schritt(ms);
    for (const e of runde.nimmEreignisse()) {
      if (e.art === 'ende') this.beende();
      else reagiere(e, this.effekte, (t) => this.loecher[this.satz.tasten.indexOf(t)]);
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
    for (const loch of this.loecher) if (this.satz.grundstellung.includes(loch.taste)) loch.kappe.zeigHer(ansicht.bereitMs * 3);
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
      hilfe: () => zeigeErklaerung(this, this.stufe.id, this.satz, weiter, weiter),
      neu: () => this.scene.restart({ stufe: this.stufe.id }),
      aufhoeren: () => this.insMenue(),
    });
  }

  private beende(): void {
    this.zustand = 'aus';
    geraeusch('fertig');
    schreibeGross(this, 160, 82, texte.aus, 3).setDepth(ansicht.ebenen.zahlen);
    const ergebnis = werteAus(this.runde);
    // Die allererste Runde ist immer ein Rekord. Gelobt wird sie dafür noch nicht.
    const uebertroffen = bestleistung(this.kennung) > 0;
    const rekord = merkeRunde(this.kennung, ergebnis.punkte, this.runde.stand);
    this.time.delayedCall(ansicht.schlussMs, () => this.scene.start('ergebnis', { stufe: this.stufe.id, ergebnis, rekord, uebertroffen: rekord && uebertroffen }));
  }

  private insMenue(): void {
    this.scene.start('menue', { stufe: this.stufe.id });
  }
}
