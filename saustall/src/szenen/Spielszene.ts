import * as Phaser from 'phaser';
import type { Auswahl } from '../../../gemeinsam/oberflaeche/Auswahl';
import type { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import { zeigePause } from '../../../gemeinsam/oberflaeche/Pausentafel';
import { imSpiel } from '../../../gemeinsam/rahmen/imSpiel';
import { geraeusch, starteMusik } from '../../../gemeinsam/ton';
import belegung from '../../daten/belegung.json';
import { kommtAbspann, musikFuer } from '../ablauf';
import { ANSICHT } from '../ansicht';
import { Dingbilder } from '../darstellung/Dingbilder';
import { Effekte } from '../darstellung/Effekte';
import { Figurbild } from '../darstellung/Figurbild';
import { Stoererbilder } from '../darstellung/Stoererbilder';
import { Tuerlicht } from '../darstellung/Tuerlicht';
import { Zimmerbild } from '../darstellung/Zimmerbild';
import { beruehrung, plaetze, steuerung, TOUCH } from '../eingabe';
import type { Steuerung } from '../eingabe/Steuerung';
import { LEVEL } from '../leveldaten';
import { Bestenplatz, NAMENLOS } from '../oberflaeche/Bestenplatz';
import { zeigeErgebnis, zeigeWochensieg } from '../oberflaeche/Ergebnistafel';
import { Hinweise } from '../oberflaeche/Hinweise';
import { Kopfzeile } from '../oberflaeche/Kopfzeile';
import { zeigeSteuerung } from '../oberflaeche/Steuerungstafel';
import { bestleistung, hinweisErledigt, letzterName, merkeEintrag, merkeHinweis, merkeTag, offen, sitzordnung, type Wertung } from '../spielstand';
import { texte } from '../texte';
import type { Eingaben, Spielart, Wer } from '../welt/typen';
import { Welt } from '../welt/Welt';
import { WERTE } from '../welt/werte';
import { tagespunkte, wochensieger, type Tagespunkte } from '../welt/Woche';
import { Reaktionen } from './reaktionen';
import { blendeEin, starteSpiel, zuDenTagen, zumAbspann, type Spieldaten } from './wege';

const { bildMs, einrastenMs, hoechstens } = ANSICHT.schrittweite;
const URTEILFARBE = { saustall: 0xffa080, nagut: 0xfff0c0, blitzblank: 0xc8f0a0 };

/** Ein Tag am Bildschirm: rechnet in festen Schritten, zeichnet, reagiert auf Ereignisse. */
export class Spielszene extends Phaser.Scene {
  welt!: Welt;
  private daten!: Spieldaten;
  private zimmer!: Zimmerbild;
  private dinge!: Dingbilder;
  private figuren: Figurbild[] = [];
  private stoerer!: Stoererbilder;
  private effekte!: Effekte;
  private licht!: Tuerlicht;
  private kopf!: Kopfzeile;
  private hinweise!: Hinweise;
  private reaktionen!: Reaktionen;
  private sitze: [Wer, Steuerung][] = [];
  /** Pause, Ergebnis oder Bestenliste */
  private tafel?: Pick<Auswahl, 'lies'>;
  /** Allein und miteinander: die Tafel mit der Abrechnung, bis die Bestenliste kommt */
  private abrechnung?: Holztafel;
  private bestenplatz?: Bestenplatz;
  /** Angesammelte Zeit in Millisekunden */
  private vorrat = 0;
  /** Bilder, die das Spiel nach einem großen Stapel kurz stehen bleibt */
  private halt = 0;
  private bilder = 0;
  /** Bilder seit der Kontrolle */
  private vorbei = 0;
  /** Millisekunden, die eine neue Tafel noch nichts annimmt */
  private sperre = 0;
  private geht = false;

  constructor() {
    super('spiel');
  }

  init(daten: Spieldaten): void {
    this.daten = daten;
    this.vorrat = this.halt = this.vorbei = this.bilder = this.sperre = 0;
    this.geht = false;
    this.tafel = undefined;
    this.abrechnung = undefined;
    this.bestenplatz = undefined;
  }

  create(): void {
    const level = LEVEL[this.daten.tag];
    const { runde } = this.daten;
    const art: Spielart = runde === 'duell' ? 'gegeneinander' : runde === 'miteinander' ? 'miteinander' : 'allein';
    const wer: Wer[] = runde === 'duell' || runde === 'miteinander' ? sitzordnung() : [runde];
    this.sitze = wer.map((w, i) => [w, wer.length > 1 ? plaetze[i] : steuerung]);
    this.welt = new Welt(level, wer, art);
    this.zimmer = new Zimmerbild(this, this.welt);
    this.dinge = new Dingbilder(this);
    this.figuren = this.welt.figuren.map((f, i) => new Figurbild(this, f, art === 'miteinander' ? i : 0));
    this.stoerer = new Stoererbilder(this, this.welt);
    this.effekte = new Effekte(this);
    this.licht = new Tuerlicht(this);
    this.kopf = new Kopfzeile(this, this.welt, () => this.pausiere());
    this.hinweise = new Hinweise(this, level.id, art);
    this.reaktionen = new Reaktionen(this, this.figuren, this.zimmer, this.effekte, (n) => (this.halt = Math.max(this.halt, n)));
    this.effekte.verkuende([level.tag, level.name]);
    this.zeichne();
    blendeEin(this);
    this.richteUmgebungEin();
    this.erklaereSteuerung(wer);
    this.events.once('shutdown', () => this.bestenplatz?.schliesse());
  }

  update(_zeit: number, delta: number): void {
    if (this.geht) return;
    for (const s of new Set([steuerung, ...this.sitze.map(([, s]) => s)])) s.lies();
    if (this.sperre > 0) return this.warte(delta);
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
    this.stoerer.zeichne();
    this.figuren.forEach((f) => f.zeichne(this.bilder, this.vorbei > 45 ? (this.zufrieden(f.figur.wer) ? 'jubelt' : 'erschrickt') : undefined));
    if (this.vorbei) this.licht.oeffne();
    this.reaktionen.zeichne();
    this.effekte.zeichne();
    this.kopf.zeichne();
    this.hinweise.zeichne();
  }

  /** Wer sich bei der Kontrolle freuen darf */
  private zufrieden(wer: Wer): boolean {
    const { welt } = this;
    if (welt.art === 'gegeneinander') return !welt.sieger || welt.sieger === wer;
    return welt.urteil(welt.seiten[0]) !== 'saustall';
  }

  private urteile(): void {
    const { welt } = this;
    if (welt.art === 'gegeneinander') {
      const { sieger } = welt;
      this.effekte.verkuende(sieger ? [texte.duell.sieg.replace('{n}', texte.figuren[sieger])] : [texte.duell.gleich, texte.duell.gleich_text], 0xffd860, 200);
      if (sieger) this.reaktionen.pfeif(sieger);
      return geraeusch('fertig');
    }
    const u = welt.urteil(welt.seiten[0]);
    this.effekte.verkuende([texte.urteil[u]], URTEILFARBE[u], 200);
    geraeusch(u === 'saustall' ? 'mutlos' : 'fertig');
    // Miteinander pfeifen beide, hintereinander.
    if (u === 'blitzblank') welt.figuren.forEach((f, i) => this.time.delayedCall(i * 600, () => this.reaktionen.pfeif(f.wer)));
  }

  private schliesseAb(): void {
    this.zeigeMenue();
    if (this.daten.runde !== 'duell') this.schliesseTagAb(this.daten.runde);
    else if (this.daten.woche) this.schliesseWochentagAb(this.daten.woche);
    else {
      const nochmal = (): void => this.verlasse(() => starteSpiel(this, this.daten));
      const menue = (): void => this.verlasse(() => zuDenTagen(this, 'duell'));
      const wahl: [string, () => void][] = [[texte.ergebnis.revanche, nochmal], [texte.ergebnis.menue, menue]];
      this.tafel = zeigeErgebnis(this, { welt: this.welt, rekord: false, best: 0, wahl }).auswahl;
    }
  }

  /** Allein und miteinander: merken, und weiter geht es mit dem nächsten Tag, wenn er offen ist. */
  private schliesseTagAb(wertung: Wertung): void {
    const { tag, runde } = this.daten;
    const T = texte.ergebnis;
    const [s] = this.welt.seiten;
    const { id } = this.welt.level;
    const urteil = this.welt.urteil(s);
    const best = bestleistung(wertung, id);
    const rekord = merkeTag(wertung, id, s.punkte, urteil);
    // Gleich eingetragen: Wer jetzt die Seite zumacht, verliert nichts.
    const platz = merkeEintrag(wertung, id, { name: letzterName(wertung) || NAMENLOS, punkte: s.punkte });
    /** Wer in die Liste kommt, sieht sie zuerst, dann geht es wie gewählt weiter. */
    const dann = (tue: () => void) => (): void => {
      if (platz) this.zeigeBestenplatz(wertung, platz, s.punkte, tue);
      else tue();
    };
    const wahl: [string, () => void][] = [];
    if (kommtAbspann(runde, tag, urteil)) wahl.push([T.schluss, dann(() => this.verlasse(() => zumAbspann(this, runde)))]);
    else {
      wahl.push(
        [T.nochmal, dann(() => this.verlasse(() => starteSpiel(this, this.daten)))],
        [T.menue, dann(() => this.verlasse(() => zuDenTagen(this, runde)))],
      );
      if (LEVEL[tag + 1] && offen(wertung, tag + 1)) {
        const weiter: [string, () => void] = [T.weiter, dann(() => this.verlasse(() => starteSpiel(this, { runde, tag: tag + 1 })))];
        if (urteil === 'saustall') wahl.splice(1, 0, weiter);
        else wahl.unshift(weiter);
      }
    }
    const { tafel, auswahl } = zeigeErgebnis(this, { welt: this.welt, rekord, best, wahl });
    this.abrechnung = tafel;
    this.tafel = auswahl;
  }

  private zeigeBestenplatz(wertung: Wertung, platz: number, punkte: number, weiter: () => void): void {
    this.abrechnung?.destroy();
    this.sperreEingaben();
    const { id, tag } = this.welt.level;
    this.bestenplatz = new Bestenplatz(this, { wertung, id, tag, platz, punkte, weiter, sperre: () => this.sperreEingaben() });
    this.tafel = this.bestenplatz;
  }

  /** Prüfhilfe (?szene=liste): die Tafel der Bestenliste, ohne den Tag zu spielen. */
  pruefeBestenplatz(punkte: number): void {
    const { runde } = this.daten;
    if (runde === 'duell') return;
    this.zeigeMenue();
    const platz = merkeEintrag(runde, this.welt.level.id, { name: letzterName(runde) || NAMENLOS, punkte });
    if (platz) this.zeigeBestenplatz(runde, platz, punkte, () => this.verlasse(() => zuDenTagen(this, runde)));
  }

  /** `vorher`: die Tage davor. Der heutige kommt erst jetzt dazu, so zählt ein neu begonnener Tag nur einmal. */
  private schliesseWochentagAb(vorher: Tagespunkte[]): void {
    const { tag } = this.daten;
    const woche = [...vorher, tagespunkte(this.welt)];
    const raus = (): void => this.verlasse(() => zuDenTagen(this, 'duell', true));
    const abschluss = { welt: this.welt, rekord: false, best: 0, woche };
    if (LEVEL[tag + 1]) {
      const weiter = (): void => this.verlasse(() => starteSpiel(this, { runde: 'duell', tag: tag + 1, woche }));
      this.tafel = zeigeErgebnis(this, { ...abschluss, wahl: [[texte.woche.weiter, weiter], [texte.woche.aufgeben, raus]] }).auswahl;
      return;
    }
    const ende = (): void => {
      tafel.destroy();
      this.sperreEingaben();
      const neu = (): void => this.verlasse(() => starteSpiel(this, { runde: 'duell', tag: 0, woche: [] }));
      this.tafel = zeigeWochensieg(this, woche, this.welt.wer, [[texte.woche.neu, neu], [texte.ergebnis.menue, raus]]);
      const sieger = wochensieger(woche);
      if (sieger) this.reaktionen.pfeif(sieger);
      geraeusch('fertig');
    };
    const { tafel, auswahl } = zeigeErgebnis(this, { ...abschluss, wahl: [[texte.woche.ende, ende]] });
    this.tafel = auswahl;
  }

  /** Nimmt eine Weile weder Tasten noch Zeiger an, damit ein doppelter Druck die neue Tafel nicht gleich wegräumt. */
  private sperreEingaben(): void {
    this.sperre = ANSICHT.siegertafelSperreMs;
    this.input.enabled = false;
  }

  /** Was in der Sperre gedrückt wird, ist weg. Wer noch drückt, wenn sie abläuft, muss erst loslassen. */
  private warte(delta: number): void {
    steuerung.leere();
    this.sperre -= delta;
    if (this.sperre > 0) return;
    if (this.input.manager.pointers.some((p) => p.isDown)) this.sperre = 1;
    else this.input.enabled = true;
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
    starteMusik(musikFuer(this.welt.phase, true));
    this.zeigeMenue();
    const legende = TOUCH ? [] : belegung.legende[this.sitze.length > 1 ? 'zuZweit' : 'allein'];
    // Mitten in der Woche geht der Stand verloren, das soll dort stehen.
    const worte = this.daten.woche ? { ...texte.pause, menue: texte.woche.aufgeben } : texte.pause;
    this.tafel = zeigePause(this, worte, legende, {
      weiter: () => this.spieleWeiter(),
      neu: () => this.verlasse(() => starteSpiel(this, this.daten)),
      menue: () => this.verlasse(() => zuDenTagen(this, this.daten.runde, !!this.daten.woche)),
    });
  }

  /** Beim ersten Mal mit dieser Figur, und je beim ersten Mal miteinander und gegeneinander. Das Zimmer wartet solange. */
  private erklaereSteuerung(wer: Wer[]): void {
    const kennung = `steuerung-${this.daten.runde}`;
    if (hinweisErledigt(kennung)) return;
    this.zeigeMenue();
    this.tafel = zeigeSteuerung(this, wer, this.welt.art, steuerung.letztes, () => {
      merkeHinweis(kennung);
      this.spieleWeiter();
    });
  }

  private spieleWeiter(): void {
    starteMusik(musikFuer(this.welt.phase, false));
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
