import * as Phaser from 'phaser';
import { zeigePause } from '../../../gemeinsam/oberflaeche/Pausentafel';
import { geraeusch, starteMusik } from '../../../gemeinsam/ton';
import { ANSICHT } from '../ansicht';
import { Effekte } from '../darstellung/Effekte';
import { Einrichtungsbild } from '../darstellung/Einrichtungsbild';
import { Finsternis } from '../darstellung/Finsternis';
import { baueLevelbild } from '../darstellung/Levelbild';
import { Stroemungsbild } from '../darstellung/Stroemungsbild';
import { Weltbild } from '../darstellung/Weltbild';
import belegung from '../../daten/belegung.json';
import { beruehrung, plaetze, steuerung, TOUCH } from '../eingabe';
import type { Steuerung } from '../eingabe/Steuerung';
import { BONUS, LEVEL } from '../leveldaten';
import type { Auswahl } from '../../../gemeinsam/oberflaeche/Auswahl';
import { Hinweise } from '../oberflaeche/Hinweise';
import { Kopfzeile } from '../oberflaeche/Kopfzeile';
import { sitzordnung } from '../spielstand';
import { mit, texte } from '../texte';
import { musikFuer } from '../zimmer';
import type { Eingaben, Wer } from '../welt/typen';
import { Welt } from '../welt/Welt';
import { WERTE } from '../welt/werte';
import { zufallAus } from '../../../gemeinsam/zufall';
import { imSpiel } from './rahmen';
import { Reaktionen } from './reaktionen';
import { Vorhang } from './Vorhang';
import { geheWeiter, type Spieldaten } from './wege';

const { bildMs, einrastenMs, hoechstens } = ANSICHT.schrittweite;

/** Ein Level am Bildschirm: rechnet in festen Schritten, zeichnet, reagiert auf Ereignisse. */
export class Spielszene extends Phaser.Scene {
  welt!: Welt;
  private daten!: Spieldaten;
  private weltbild!: Weltbild;
  private stroemung!: Stroemungsbild;
  private einrichtung!: Einrichtungsbild;
  private finsternis?: Finsternis;
  private effekte!: Effekte;
  private kopf!: Kopfzeile;
  private hinweise!: Hinweise;
  private reaktionen!: Reaktionen;
  private sitze: [Wer, Steuerung][] = [];
  private pause?: Auswahl;
  /** Angesammelte Zeit in Millisekunden */
  private vorrat = 0;
  /** Bilder, die das Spiel nach einer großen Kette kurz stehen bleibt */
  private halt = 0;
  private vorbei = 0;
  /** Der Vorhang fällt schon, hier passiert nichts mehr. */
  private geht = false;

  constructor() {
    super('spiel');
  }

  init(daten: Spieldaten): void {
    this.daten = daten;
    this.vorrat = this.halt = this.vorbei = 0;
    this.geht = false;
    this.pause = undefined;
  }

  create(): void {
    const { durchgang, level, punkte, buchstaben, bonusNach } = this.daten;
    const karte = bonusNach === undefined ? LEVEL[level] : BONUS;
    const zuZweit = durchgang === 'zuzweit';
    const wer: Wer[] = zuZweit ? sitzordnung() : [durchgang];
    this.sitze = wer.map((w, i) => [w, zuZweit ? plaetze[i] : steuerung]);
    this.welt = new Welt(karte, wer, zufallAus(Math.floor(Math.random() * 2 ** 31)), punkte, buchstaben);
    baueLevelbild(this, this.welt.karte);
    this.stroemung = new Stroemungsbild(this, this.welt.karte);
    this.einrichtung = new Einrichtungsbild(this, this.welt);
    this.finsternis = karte.finster ? new Finsternis(this, this.welt) : undefined;
    this.effekte = new Effekte(this);
    this.weltbild = new Weltbild(this, this.welt);
    this.kopf = new Kopfzeile(this, this.welt, level, () => this.pausiere());
    this.hinweise = new Hinweise(this, this.welt.karte, zuZweit);
    this.reaktionen = new Reaktionen(this, this.welt, this.weltbild, this.effekte, (bilder) => (this.halt = Math.max(this.halt, bilder)));
    this.effekte.verkuende('banner', karte.bonus ? texte.spiel.bonus : [mit(texte.spiel.level, level + 1), karte.name], undefined, undefined, ANSICHT.levelname);
    this.zeichne();
    this.richteUmgebungEin(wer);
  }

  update(_zeit: number, delta: number): void {
    if (this.geht) return this.zeichne();
    for (const s of new Set([steuerung, ...this.sitze.map(([, s]) => s)])) s.lies();
    if (this.pause) return this.pause.lies(steuerung);
    if (steuerung.nimm('pause')) return this.pausiere();
    // Fast genau ein Bild gilt als genau eines, sonst ruckelt es alle paar Sekunden.
    this.vorrat += Math.abs(delta - bildMs) < einrastenMs ? bildMs : Math.min(delta, bildMs * hoechstens);
    while (this.vorrat >= bildMs - 0.01) {
      this.vorrat -= bildMs;
      if (this.halt > 0) this.halt--;
      else this.rechne();
      this.zeichne();
    }
  }

  private rechne(): void {
    const eingaben: Eingaben = {};
    for (const [wer, s] of this.sitze) eingaben[wer] = s.schritt();
    // Allein steuern beide Quellen dieselbe Person. Zu zweit darf in der Gesamtsteuerung nichts liegen bleiben.
    if (this.sitze.length > 1) steuerung.schritt();
    this.welt.schritt(eingaben);
    for (const e of this.welt.nimmEreignisse()) {
      this.hinweise.hoere(e);
      this.reaktionen.auf(e);
    }
    this.pruefeEnde();
  }

  private pruefeEnde(): void {
    const { phase } = this.welt.ablauf;
    if (phase !== 'geschafft' && phase !== 'gescheitert') return;
    this.vorbei++;
    if (phase === 'geschafft' && this.vorbei === 1) {
      const { buchstaben } = this.welt;
      geheWeiter(this, this.daten, this.welt.punkte, [...buchstaben].join(''), [...WERTE.buchstaben.wort].every((z) => buchstaben.has(z)));
    }
    if (phase === 'gescheitert' && this.vorbei === WERTE.ablauf.scheiternZeit) this.beginneNeu();
  }

  private zeichne(): void {
    this.stroemung.zeichne();
    this.einrichtung.zeichne();
    this.finsternis?.zeichne();
    this.weltbild.zeichne();
    this.effekte.zeichne();
    this.kopf.zeichne();
    this.hinweise.zeichne();
  }

  private beginneNeu(): void {
    this.verlasse(() => this.scene.restart(this.daten));
  }

  private verlasse(tue: () => void): void {
    this.geht = true;
    Vorhang.wechsle(this, tue);
  }

  private pausiere(): void {
    if (this.pause || this.vorbei || this.geht) return;
    geraeusch('klick');
    // Derselbe Druck auf Esc soll die Tafel nicht gleich wieder schließen.
    steuerung.leere();
    imSpiel(false);
    beruehrung.zeige([]);
    const legende = TOUCH ? [] : belegung.legende[this.sitze.length > 1 ? 'zuZweit' : 'allein'];
    this.pause = zeigePause(this, texte.pause, legende, {
      weiter: () => this.spieleWeiter(),
      neu: () => this.beginneNeu(),
      menue: () => this.verlasse(() => this.scene.start('zimmerkarte', { durchgang: this.daten.durchgang, level: this.daten.level })),
    });
  }

  private spieleWeiter(): void {
    this.pause = undefined;
    this.vorrat = 0;
    imSpiel(true);
    beruehrung.zeige(this.sitze.map(([w]) => w));
    for (const [, s] of this.sitze) s.leere();
  }

  private richteUmgebungEin(wer: Wer[]): void {
    starteMusik(musikFuer(this.welt.karte.daten.id));
    imSpiel(true);
    beruehrung.zeige(wer);
    for (const s of [steuerung, ...plaetze]) s.leere();
    const beiWeg = (): void => this.pausiere();
    for (const art of ['blur', 'hidden']) this.game.events.on(art, beiWeg);
    this.events.once('shutdown', () => ['blur', 'hidden'].forEach((art) => this.game.events.off(art, beiWeg)));
  }
}
