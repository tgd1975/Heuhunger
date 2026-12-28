import * as Phaser from 'phaser';
import type { Auswahl } from '../../../gemeinsam/oberflaeche/Auswahl';
import { zeigePause } from '../../../gemeinsam/oberflaeche/Pausentafel';
import { imSpiel } from '../../../gemeinsam/rahmen/imSpiel';
import { geraeusch, starteMusik } from '../../../gemeinsam/ton';
import belegung from '../../daten/belegung.json';
import { ANSICHT } from '../ansicht';
import { Dingbilder } from '../darstellung/Dingbilder';
import { Effekte } from '../darstellung/Effekte';
import { Figurbild } from '../darstellung/Figurbild';
import { Tuerlicht } from '../darstellung/Tuerlicht';
import { Zimmerbild } from '../darstellung/Zimmerbild';
import { beruehrung, plaetze, steuerung, TOUCH } from '../eingabe';
import type { Steuerung } from '../eingabe/Steuerung';
import { LEVEL } from '../leveldaten';
import { zeigeErgebnis } from '../oberflaeche/Ergebnistafel';
import { Hinweise } from '../oberflaeche/Hinweise';
import { Kopfzeile } from '../oberflaeche/Kopfzeile';
import { zeigeSteuerung } from '../oberflaeche/Steuerungstafel';
import { bestleistung, hinweisErledigt, merkeHinweis, merkeTag, offen, sitzordnung } from '../spielstand';
import { texte } from '../texte';
import type { Eingaben, Wer } from '../welt/typen';
import { Welt } from '../welt/Welt';
import { WERTE } from '../welt/werte';
import { Reaktionen } from './reaktionen';
import { blendeEin, starteSpiel, zuDenTagen, type Spieldaten } from './wege';

const { bildMs, einrastenMs, hoechstens } = ANSICHT.schrittweite;
const URTEILFARBE = { saustall: 0xffa080, nagut: 0xfff0c0, blitzblank: 0xc8f0a0 };

/** Ein Tag am Bildschirm: rechnet in festen Schritten, zeichnet, reagiert auf Ereignisse. */
export class Spielszene extends Phaser.Scene {
  welt!: Welt;
  private daten!: Spieldaten;
  private zimmer!: Zimmerbild;
  private dinge!: Dingbilder;
  private figuren: Figurbild[] = [];
  private effekte!: Effekte;
  private licht!: Tuerlicht;
  private kopf!: Kopfzeile;
  private hinweise!: Hinweise;
  private reaktionen!: Reaktionen;
  private sitze: [Wer, Steuerung][] = [];
  /** Pause oder Ergebnis */
  private tafel?: Auswahl;
  /** Angesammelte Zeit in Millisekunden */
  private vorrat = 0;
  /** Bilder, die das Spiel nach einem großen Stapel kurz stehen bleibt */
  private halt = 0;
  private bilder = 0;
  /** Bilder seit der Kontrolle */
  private vorbei = 0;
  private geht = false;

  constructor() {
    super('spiel');
  }

  init(daten: Spieldaten): void {
    this.daten = daten;
    this.vorrat = this.halt = this.vorbei = this.bilder = 0;
    this.geht = false;
    this.tafel = undefined;
  }

  create(): void {
    const level = LEVEL[this.daten.tag];
    const { runde } = this.daten;
    const wer: Wer[] = runde === 'duell' ? sitzordnung() : [runde];
    this.sitze = wer.map((w, i) => [w, wer.length > 1 ? plaetze[i] : steuerung]);
    this.welt = new Welt(level, wer);
    this.zimmer = new Zimmerbild(this, this.welt.seiten);
    this.dinge = new Dingbilder(this);
    this.figuren = this.welt.seiten.map((s) => new Figurbild(this, s.figur));
    this.effekte = new Effekte(this);
    this.licht = new Tuerlicht(this);
    this.kopf = new Kopfzeile(this, this.welt, () => this.pausiere());
    this.hinweise = new Hinweise(this, level.id, wer.length > 1);
    this.reaktionen = new Reaktionen(this, this.figuren, this.zimmer, this.effekte, (n) => (this.halt = Math.max(this.halt, n)));
    this.effekte.verkuende([level.tag, level.name]);
    this.zeichne();
    blendeEin(this);
    this.richteUmgebungEin();
    this.erklaereSteuerung(wer);
  }

  update(_zeit: number, delta: number): void {
    if (this.geht) return;
    for (const s of new Set([steuerung, ...this.sitze.map(([, s]) => s)])) s.lies();
    if (this.tafel) return this.tafel.lies(steuerung);
    if (steuerung.nimm('pause')) return this.pausiere();
    // Fast genau ein Bild gilt als genau eines, sonst ruckelt es alle paar Sekunden.
    this.vorrat += Math.abs(delta - bildMs) < einrastenMs ? bildMs : Math.min(delta, bildMs * hoechstens);
    while (this.vorrat >= bildMs - 0.01 && !this.tafel) {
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
    if (this.welt.phase !== 'tuer') return;
    this.vorbei++;
    if (this.vorbei === 45) this.urteile();
    if (this.vorbei === WERTE.ablauf.tuerZeit) this.schliesseAb();
  }

  private zeichne(): void {
    this.bilder++;
    const { welt } = this;
    this.zimmer.zeichne(this.bilder);
    this.dinge.zeichne(welt.seiten.flatMap((s) => s.dinge));
    this.figuren.forEach((f, i) => f.zeichne(this.bilder, this.vorbei > 45 ? (this.zufrieden(i) ? 'jubelt' : 'erschrickt') : undefined));
    if (this.vorbei) this.licht.oeffne();
    this.reaktionen.zeichne();
    this.effekte.zeichne();
    this.kopf.zeichne();
    this.hinweise.zeichne();
  }

  /** Wer sich bei der Kontrolle freuen darf */
  private zufrieden(platz: number): boolean {
    const seite = this.welt.seiten[platz];
    if (this.welt.seiten.length > 1) return !this.welt.sieger || this.welt.sieger === seite.wer;
    return this.welt.urteil(seite) !== 'saustall';
  }

  private urteile(): void {
    const { welt } = this;
    if (welt.seiten.length > 1) {
      const { sieger } = welt;
      this.effekte.verkuende(sieger ? [texte.duell.sieg.replace('{n}', texte.figuren[sieger])] : [texte.duell.gleich, texte.duell.gleich_text], 0xffd860, 200);
      if (sieger) this.reaktionen.pfeif(sieger);
      return geraeusch('fertig');
    }
    const u = welt.urteil(welt.seiten[0]);
    this.effekte.verkuende([texte.urteil[u]], URTEILFARBE[u], 200);
    geraeusch(u === 'saustall' ? 'mutlos' : 'fertig');
    if (u === 'blitzblank') this.reaktionen.pfeif(welt.seiten[0].wer);
  }

  private schliesseAb(): void {
    const { runde, tag } = this.daten;
    const T = texte.ergebnis;
    const nochmal = (): void => this.verlasse(() => starteSpiel(this, this.daten));
    const menue = (): void => this.verlasse(() => zuDenTagen(this, runde));
    const wahl: [string, () => void][] = [[T.menue, menue]];
    let [best, rekord] = [0, false];
    if (runde === 'duell') wahl.unshift([T.revanche, nochmal]);
    else {
      const [s] = this.welt.seiten;
      const { id } = this.welt.level;
      best = bestleistung(runde, id);
      rekord = merkeTag(runde, id, s.punkte, this.welt.urteil(s));
      wahl.unshift([T.nochmal, nochmal]);
      if (LEVEL[tag + 1] && offen(runde, tag + 1)) {
        const weiter: [string, () => void] = [T.weiter, () => this.verlasse(() => starteSpiel(this, { runde, tag: tag + 1 }))];
        if (this.welt.urteil(s) === 'saustall') wahl.splice(1, 0, weiter);
        else wahl.unshift(weiter);
      }
    }
    this.zeigeMenue();
    this.tafel = zeigeErgebnis(this, { welt: this.welt, rekord, best, wahl });
  }

  private verlasse(tue: () => void): void {
    // Während der Blende zählt kein zweiter Klick, sonst starten zwei Szenen.
    if (this.geht) return;
    this.geht = true;
    tue();
  }

  /** Knöpfe weg, Ecken da, und kein alter Druck wählt gleich etwas aus. */
  private zeigeMenue(): void {
    for (const s of [steuerung, ...plaetze]) s.leere();
    imSpiel(false);
    beruehrung.zeigeFuer(0);
  }

  private pausiere(): void {
    if (this.tafel || this.vorbei || this.geht) return;
    geraeusch('klick');
    this.zeigeMenue();
    const legende = TOUCH ? [] : belegung.legende[this.sitze.length > 1 ? 'zuZweit' : 'allein'];
    this.tafel = zeigePause(this, texte.pause, legende, {
      weiter: () => this.spieleWeiter(),
      neu: () => this.verlasse(() => starteSpiel(this, this.daten)),
      menue: () => this.verlasse(() => zuDenTagen(this, this.daten.runde)),
    });
  }

  /** Beim ersten Mal mit dieser Figur, und beim ersten Mal gegeneinander. Das Zimmer wartet solange. */
  private erklaereSteuerung(wer: Wer[]): void {
    const kennung = `steuerung-${this.daten.runde}`;
    if (hinweisErledigt(kennung)) return;
    this.zeigeMenue();
    this.tafel = zeigeSteuerung(this, wer, steuerung.letztes, () => {
      merkeHinweis(kennung);
      this.spieleWeiter();
    });
  }

  private spieleWeiter(): void {
    this.tafel = undefined;
    this.vorrat = 0;
    imSpiel(true);
    beruehrung.zeigeFuer(this.sitze.length);
    for (const s of [steuerung, ...plaetze]) s.leere();
  }

  private richteUmgebungEin(): void {
    starteMusik('kinderzimmer');
    imSpiel(true);
    beruehrung.zeigeFuer(this.sitze.length);
    for (const s of [steuerung, ...plaetze]) s.leere();
    const beiWeg = (): void => this.pausiere();
    for (const art of ['blur', 'hidden']) this.game.events.on(art, beiWeg);
    this.events.once('shutdown', () => ['blur', 'hidden'].forEach((art) => this.game.events.off(art, beiWeg)));
  }
}
