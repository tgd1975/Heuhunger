import * as Phaser from 'phaser';
import { ziel } from '../../daten/gespraech.json';
import figuren from '../../../gemeinsam/daten/figuren.json';
import { stelleAnsichtEin } from '../anzeige';
import { ladeGrundbilder, ladeWelt, richteBilderEin } from '../../../gemeinsam/grafik/bilder';
import { Eigenheiten } from '../darstellung/Eigenheiten';
import type { Blickfeld } from '../darstellung/Blickfeld';
import { Gespraech } from '../darstellung/Gespraech';
import { Weltbild } from '../darstellung/Weltbild';
import { beruehrung, steuerung } from '../eingabe';
import { alleLevel, gartenNach, istGarten, leveltext, nurZuZweit, spieldaten } from '../leveldaten';
import { Anzeige } from '../oberflaeche/Anzeige';
import { Endtafel } from '../oberflaeche/Endtafel';
import { Hilfezeile } from '../oberflaeche/Hilfezeile';
import { Levelschild } from '../oberflaeche/Levelschild';
import { Tastentafel } from '../oberflaeche/Tastentafel';
import { zeigeHilfe } from '../oberflaeche/Hilfeknopf';
import { Pausentafel } from '../oberflaeche/Pausentafel';
import { t } from '../oberflaeche/texte';
import { levelpunkte } from '../punkte';
import { Wetttafel } from '../oberflaeche/Wetttafel';
import zuZweit from '../../daten/texte/zuzweit.json';
import { aktuelleRunde, beendeRunde, type Runde } from '../runde';
import { istLevelFrei, istZuZweitFrei, merkeLevel, rekordPlatz, sichere, stand, type Auszeichnungen, type Listenart } from '../spielstand';
import { geraeusch, klick, pfeife, starteMusik } from '../../../gemeinsam/ton';
import { DT, Welt } from '../welt/Welt';
import type { Eingabe } from '../welt/typen';
import { geheDanach, insLevel, zumRekord, zurKarte, type Danach } from './wege';

const HOECHSTENS_SCHRITTE = 5;

const tutEtwas = (e: Eingabe): boolean => e.links || e.rechts || e.hoch || e.runter || e.sprung || e.sinn || e.fressen;

/** Ein laufendes Level: rechnet die Welt in festen Schritten und reicht Ereignisse an Bild, Ton und Gespräch weiter. */
export class Levelszene extends Phaser.Scene {
  welt!: Welt;
  private id = '';
  private bild!: Weltbild;
  private gespraech!: Gespraech;
  private eigenheiten!: Eigenheiten;
  private anzeige!: Anzeige;
  private hilfe!: Hilfezeile;
  private schild?: Levelschild;
  private pause?: Pausentafel;
  private tasten?: Tastentafel;
  private ende?: Endtafel | Wetttafel;
  /** Nur zu zweit. Fällt weg, wenn jemand allein weiterspielt. */
  private runde?: Runde;
  /** Was zu zweit begonnen hat, zählt auch für die Liste zu zweit. Die eigenen Level zu zweit stehen nur dort. */
  private liste: Listenart = 'allein';
  private rest = 0;
  private jubel = 0;
  /** Wer im Ziel noch vor Freude hüpft, soll die Tafel nicht gleich wegdrücken. */
  private endeRuhe = 0;
  private getippt = false;
  private tutWas = false;

  constructor() {
    super('level');
  }

  init(daten: { id: string }): void {
    this.id = daten.id;
    this.schild = this.pause = this.tasten = this.ende = undefined;
    this.rest = this.jubel = 0;
    this.endeRuhe = ziel.ruheSekunden;
    this.tutWas = false;
    this.getippt = false;
  }

  preload(): void {
    ladeGrundbilder(this);
    ladeWelt(this, alleLevel.get(this.id)!.welt);
  }

  create(): void {
    const level = alleLevel.get(this.id)!;
    this.runde = level.figuren.length > 1 ? aktuelleRunde() : undefined;
    this.liste = this.runde || nurZuZweit.includes(this.id) ? 'zuzweit' : 'allein';
    this.zeigeKnoepfe();
    richteBilderEin(this);
    this.welt = new Welt(level, spieldaten, this.runde !== undefined);
    this.bild = new Weltbild(this, this.welt);
    const blick = (): Blickfeld => this.bild.blick;
    this.gespraech = new Gespraech(this, this.welt, blick);
    this.eigenheiten = new Eigenheiten(this.welt, this.bild, this.gespraech);
    this.anzeige = new Anzeige(this, this.welt, istGarten(this.id) && this.runde?.wettfressen);
    this.hilfe = new Hilfezeile(this, this.welt, blick);
    this.schild = new Levelschild(this, this.id);
    starteMusik(level.welt);
    this.zeigeFigur();
    this.leere();
    this.input.once('pointerdown', () => (this.getippt = true));

    const ordne = (): void => this.ordne();
    const halte = (): void => this.halteAn();
    this.game.events.on('ansicht', ordne);
    this.game.events.on('hidden', halte);
    this.game.events.on('blur', halte);
    const padWeg = (e: GamepadEvent): void => void (this.runde?.braucht.includes(e.gamepad.index) && halte());
    window.addEventListener('gamepaddisconnected', padWeg);
    this.events.once('shutdown', () => {
      this.game.events.off('ansicht', ordne);
      this.game.events.off('hidden', halte);
      this.game.events.off('blur', halte);
      window.removeEventListener('gamepaddisconnected', padWeg);
    });
  }

  update(_zeit: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.1);
    if (this.tasten) return void (steuerung.nimmIrgendeine() && this.schliesseTasten());
    if (this.pause) return this.pause.aktualisiere(), this.pruefePausenende();
    if (this.ende && (this.endeRuhe -= dt) > 0) this.leere();
    else if (this.ende) this.ende.aktualisiere();
    else if (steuerung.nimm('pause')) return this.halteAn();
    if (!this.scene.isActive()) return;

    // Vor dem Rechnen, denn das verbraucht den Tastendruck.
    const eilig = this.welt.fertig && !this.ende && this.nimmIrgendeine();
    if (this.schild) {
      if (!this.schild.zeichne(dt, this.nimmIrgendeine() || this.getippt)) this.schild = undefined;
    } else if (!this.ende) this.rechne(dt);

    this.eigenheiten.zeichne(this.schild || this.welt.fertig ? 0 : dt, this.tutWas);
    this.bild.zeichne(dt);
    if (!this.schild) this.gespraech.zeichne(dt);
    this.anzeige.zeichne();
    this.hilfe.zeichne();
    if (this.welt.fertig && !this.ende) this.feiere(dt, eilig);
    // Zu zweit holt sich die Runde ihre Eingaben selbst, hier darf nichts für später liegen bleiben.
    if (this.runde) steuerung.nimmIrgendeine();
  }

  // --- Simulation ----------------------------------------------------------------

  private rechne(dt: number): void {
    this.rest += dt;
    for (let i = 0; this.rest >= DT; i++) {
      if (i === HOECHSTENS_SCHRITTE) {
        this.rest = 0;
        break;
      }
      this.rest -= DT;
      if (this.runde) {
        const beide = this.runde.schritt();
        this.tutWas = tutEtwas(beide.muffin) || tutEtwas(beide.brownie);
        this.welt.schritt(beide);
      } else {
        const e = steuerung.schritt();
        this.tutWas = tutEtwas(e);
        this.welt.schritt(e);
      }
      this.verarbeite();
    }
  }

  private verarbeite(): void {
    const liste = this.welt.ereignisse;
    if (!liste.length) return;
    this.welt.ereignisse = [];
    for (const e of liste) {
      if (e.art === 'pfiff' && (e.wer === 'muffin' || e.wer === 'brownie')) pfeife(figuren[e.wer].pfiff);
      else geraeusch(e.art);
      if (['wechsel', 'folgt', 'bleibt'].includes(e.art)) this.zeigeFigur();
      if (e.art === 'treffen' && !stand.getroffen) {
        stand.getroffen = true;
        sichere();
      }
      this.bild.bei(e);
      this.gespraech.bei(e);
      this.hilfe.bei(e);
    }
  }

  private zeigeFigur(): void {
    if (this.runde) return beruehrung.zeigePaar(this.runde.amTablet);
    const { figur, figuren, getrennt } = this.welt;
    beruehrung.zeigeFigur(figur.wer, figuren.length > 1 && !getrennt, this.welt.andere(figur)?.folgt ?? false);
  }

  private zeigeKnoepfe(): void {
    stelleAnsichtEin(this.runde ? 'zuzweit' : 'spiel', true);
  }

  private nimmIrgendeine(): boolean {
    const allgemein = steuerung.nimmIrgendeine();
    return (this.runde?.nimmIrgendeine() ?? false) || allgemein;
  }

  private leere(): void {
    steuerung.leere();
    this.runde?.leere();
  }

  // --- Pause und Ende ------------------------------------------------------------

  private halteAn(): void {
    if (this.pause || this.ende || this.welt.fertig) return;
    klick();
    steuerung.leere();
    this.gespraech.verstecke();
    stelleAnsichtEin('menue', true);
    this.pause = new Pausentafel(this, {
      weiter: () => this.setzeFort(),
      nochmal: () => insLevel(this, this.id),
      karte: () => zurKarte(this, this.id),
      // Erst nach dem laufenden Klick öffnen, sonst schließt derselbe Klick sie wieder.
      tasten: () => this.time.delayedCall(0, () => (this.tasten = new Tastentafel(this, () => this.schliesseTasten(), this.runde))),
      hilfe: zeigeHilfe,
      allein: this.runde && (() => this.spieleAllein()),
    });
  }

  /** Jemand mag nicht mehr: Eine Person spielt ab hier beide Figuren und wechselt zwischen ihnen. */
  private spieleAllein(): void {
    beendeRunde();
    this.runde = undefined;
    this.welt.spieleAllein(this.welt.figuren[0].wer);
    this.bild.zeigeAllein();
    this.anzeige.loese();
    this.anzeige = new Anzeige(this, this.welt);
    this.setzeFort();
    this.zeigeFigur();
    this.hilfe.ordne();
    this.hilfe.bei({ art: 'allein', x: 0, y: 0 });
  }

  private schliesseTasten(): void {
    this.tasten?.tafel.destroy();
    this.tasten = undefined;
    steuerung.leere();
    klick();
  }

  private pruefePausenende(): void {
    if (this.pause && (steuerung.nimm('pause') || steuerung.nimm('zurueck'))) this.setzeFort();
  }

  private setzeFort(): void {
    this.pause?.schliesse();
    this.pause = undefined;
    this.zeigeKnoepfe();
    this.leere();
  }

  private feiere(dt: number, eilig: boolean): void {
    this.jubel += dt;
    if (this.jubel < ziel.jubelSekunden) return;
    // Die Schlusspointe darf noch ausreden, außer jemand hat es eilig.
    if (this.gespraech.erzaehlt && !eilig && this.jubel < ziel.jubelSekunden + ziel.pointeSekunden) return;
    this.jubel = -Infinity;
    this.gespraech.schweige();
    if (this.runde?.wettfressen && istGarten(this.id)) return this.zeigeWettfressen();
    if (istGarten(this.id)) return zumRekord(this, this.id, this.welt.punkte, 'karte', this.liste);
    const salat = this.welt.zaehle('salat');
    const leckerli = this.welt.funde.filter((d) => d.art === 'leckerli').map((d, nr) => ({ nr, weg: d.weg }));
    const gefunden = leckerli.filter((d) => d.weg).map((d) => d.nr);
    const geholt: Auszeichnungen = {
      leckerli: new Set([...(stand.gefunden[this.id] ?? []), ...gefunden]).size >= leckerli.length,
      teller: salat.da >= salat.alle,
      unerwischt: this.welt.erwischt === 0,
    };
    const beet = gartenNach(this.id);
    const neuerGarten = beet !== undefined && !istLevelFrei(beet);
    const warZuZweitFrei = istZuZweitFrei();
    merkeLevel(this.id, geholt, gefunden);
    const neuZuZweit = !warZuZweitFrei && istZuZweitFrei();
    const { summe } = levelpunkte(this.welt);
    const platz = rekordPlatz(this.id, summe, this.liste);
    steuerung.leere();
    stelleAnsichtEin('menue', true);
    const zahlen = {
      leckerli: `${gefunden.length}/${leckerli.length}`,
      teller: `${salat.da}/${salat.alle}`,
      unerwischt: this.welt.erwischt ? `${this.welt.erwischt} MAL` : 'NIE',
    };
    const zeilen = [platz ? `${t('dein_ergebnis', summe)} - ${t('platz', platz)}` : t('dein_ergebnis', summe)];
    if (neuZuZweit) zeilen.push(t('zuzweit_offen'));
    if (neuerGarten) zeilen.push(t('garten_offen', leveltext(beet).name));
    const gehe = (danach: Danach) => (): void => (platz ? zumRekord(this, this.id, summe, danach, this.liste) : geheDanach(this, this.id, danach));
    this.ende = new Endtafel(this, this.id, geholt, zahlen, zeilen, [
      { text: () => t('naechstes'), tue: gehe('weiter') },
      ...(beet ? [{ text: () => t('in_den_garten'), tue: gehe('garten') }] : []),
      { text: () => t('nochmal'), tue: gehe('nochmal') },
      { text: () => t('karte'), tue: gehe('karte') },
    ]);
  }

  private zeigeWettfressen(): void {
    this.leere();
    stelleAnsichtEin('menue', true);
    const ernte = { muffin: this.welt.hole('muffin')?.ernte ?? 0, brownie: this.welt.hole('brownie')?.ernte ?? 0 };
    this.ende = new Wetttafel(this, this.id, ernte, [
      { text: () => zuZweit.nochmal, tue: () => insLevel(this, this.id) },
      { text: () => t('karte'), tue: () => zurKarte(this, this.id) },
    ]);
  }

  private ordne(): void {
    this.anzeige.ordne();
    this.hilfe.ordne();
    this.schild?.ordne();
    this.pause?.tafel.mittig();
    this.tasten?.tafel.mittig();
    this.ende?.ordne();
  }
}
