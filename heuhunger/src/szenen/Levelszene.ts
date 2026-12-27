import * as Phaser from 'phaser';
import figuren from '../../../gemeinsam/daten/figuren.json';
import { stelleAnsichtEin } from '../anzeige';
import { ladeGrundbilder, ladeWelt, richteBilderEin } from '../../../gemeinsam/grafik/bilder';
import { Eigenheiten } from '../darstellung/Eigenheiten';
import { Gespraech } from '../darstellung/Gespraech';
import { Weltbild } from '../darstellung/Weltbild';
import { beruehrung, steuerung } from '../eingabe';
import { alleLevel, gartenNach, istGarten, leveltext, spieldaten } from '../leveldaten';
import { Anzeige } from '../oberflaeche/Anzeige';
import { Endtafel } from '../oberflaeche/Endtafel';
import { Hilfezeile } from '../oberflaeche/Hilfezeile';
import { Levelschild } from '../oberflaeche/Levelschild';
import { Tastentafel } from '../oberflaeche/Tastentafel';
import { Pausentafel } from '../oberflaeche/Pausentafel';
import { t } from '../oberflaeche/texte';
import { levelpunkte } from '../punkte';
import { istLevelFrei, merkeLevel, rekordPlatz, sichere, stand, type Auszeichnungen } from '../spielstand';
import { geraeusch, klick, pfeife, starteMusik } from '../../../gemeinsam/ton';
import { DT, Welt } from '../welt/Welt';
import { RUHE, type Eingabe } from '../welt/typen';
import { geheDanach, insLevel, zumRekord, zurKarte, type Danach } from './wege';

const HOECHSTENS_SCHRITTE = 5;
/** So lange feiern die beiden im Ziel, bevor die Tafel kommt. */
const JUBEL_S = 1.3;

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
  private ende?: Endtafel;
  private rest = 0;
  private jubel = 0;
  private getippt = false;
  private eingabe: Eingabe = RUHE;

  constructor() {
    super('level');
  }

  init(daten: { id: string }): void {
    this.id = daten.id;
    this.schild = this.pause = this.tasten = this.ende = undefined;
    this.rest = this.jubel = 0;
    this.eingabe = RUHE;
    this.getippt = false;
  }

  preload(): void {
    ladeGrundbilder(this);
    ladeWelt(this, alleLevel.get(this.id)!.welt);
  }

  create(): void {
    const level = alleLevel.get(this.id)!;
    stelleAnsichtEin('spiel', true);
    richteBilderEin(this);
    this.welt = new Welt(level, spieldaten);
    this.bild = new Weltbild(this, this.welt);
    this.gespraech = new Gespraech(this, this.welt);
    this.eigenheiten = new Eigenheiten(this.welt, this.bild, this.gespraech);
    this.anzeige = new Anzeige(this, this.welt);
    this.hilfe = new Hilfezeile(this, this.welt);
    this.schild = new Levelschild(this, this.id);
    starteMusik(level.welt);
    this.zeigeFigur();
    steuerung.leere();
    this.input.once('pointerdown', () => (this.getippt = true));

    const ordne = (): void => this.ordne();
    const halte = (): void => this.halteAn();
    this.game.events.on('ansicht', ordne);
    this.game.events.on('hidden', halte);
    this.game.events.on('blur', halte);
    this.events.once('shutdown', () => {
      this.game.events.off('ansicht', ordne);
      this.game.events.off('hidden', halte);
      this.game.events.off('blur', halte);
    });
  }

  update(_zeit: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.1);
    if (this.tasten) return void (steuerung.nimmIrgendeine() && this.schliesseTasten());
    if (this.pause) return this.pause.aktualisiere(), this.pruefePausenende();
    if (this.ende) this.ende.aktualisiere();
    else if (steuerung.nimm('pause')) return this.halteAn();
    if (!this.scene.isActive()) return;

    if (this.schild) {
      if (!this.schild.zeichne(dt, steuerung.nimmIrgendeine() || this.getippt)) this.schild = undefined;
    } else if (!this.ende) this.rechne(dt);

    this.eigenheiten.zeichne(this.schild || this.welt.fertig ? 0 : dt, this.eingabe);
    this.bild.zeichne(dt);
    if (!this.schild) this.gespraech.zeichne(dt);
    this.anzeige.zeichne();
    this.hilfe.zeichne();
    if (this.welt.fertig && !this.ende) this.feiere(dt);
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
      this.eingabe = steuerung.schritt();
      this.welt.schritt(this.eingabe);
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
      this.hilfe.bei(e.art);
    }
  }

  private zeigeFigur(): void {
    const { figur, figuren, getrennt } = this.welt;
    beruehrung.zeigeFigur(figur.wer, figuren.length > 1 && !getrennt, this.welt.andere(figur)?.folgt ?? false);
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
      tasten: () => this.time.delayedCall(0, () => (this.tasten = new Tastentafel(this, () => this.schliesseTasten()))),
    });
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
    stelleAnsichtEin('spiel', true);
    steuerung.leere();
  }

  private feiere(dt: number): void {
    this.jubel += dt;
    if (this.jubel < JUBEL_S) return;
    this.jubel = -Infinity;
    this.gespraech.schweige();
    if (istGarten(this.id)) return zumRekord(this, this.id, this.welt.punkte);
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
    merkeLevel(this.id, geholt, gefunden);
    const { summe } = levelpunkte(this.welt);
    const platz = rekordPlatz(this.id, summe);
    steuerung.leere();
    stelleAnsichtEin('menue', true);
    const zahlen = {
      leckerli: `${gefunden.length}/${leckerli.length}`,
      teller: `${salat.da}/${salat.alle}`,
      unerwischt: this.welt.erwischt ? `${this.welt.erwischt} MAL` : 'NIE',
    };
    const zeilen = [platz ? `${t('dein_ergebnis', summe)} - ${t('platz', platz)}` : t('dein_ergebnis', summe)];
    if (neuerGarten) zeilen.push(t('garten_offen', leveltext(beet).name));
    const gehe = (danach: Danach) => (): void => (platz ? zumRekord(this, this.id, summe, danach) : geheDanach(this, this.id, danach));
    this.ende = new Endtafel(this, this.id, geholt, zahlen, zeilen, [
      { text: () => t('naechstes'), tue: gehe('weiter') },
      ...(beet ? [{ text: () => t('in_den_garten'), tue: gehe('garten') }] : []),
      { text: () => t('nochmal'), tue: gehe('nochmal') },
      { text: () => t('karte'), tue: gehe('karte') },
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
