import * as Phaser from 'phaser';
import type { Wer } from '../../../gemeinsam/figuren/wer';
import { posenbild } from '../../../gemeinsam/figuren/posen';
import { Auswahl, type Punkt } from '../../../gemeinsam/oberflaeche/Auswahl';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { schreibeGross } from '../../../gemeinsam/oberflaeche/grossschrift';
import { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import { imSpiel } from '../../../gemeinsam/rahmen/imSpiel';
import { zurAuswahl } from '../../../gemeinsam/rahmen/wege';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import { klick, starteMusik } from '../../../gemeinsam/ton';
import { ANSICHT } from '../ansicht';
import { beruehrung, HANDY, steuerung, TOUCH } from '../eingabe';
import { LEVEL } from '../leveldaten';
import { nachbar, plane } from '../oberflaeche/tageplan';
import { bestesUrteil, bestleistung, offen, sitzordnung, tauscheSeiten } from '../spielstand';
import { mit, texte } from '../texte';
import { blendeEin, starteSpiel, wechsle, type Runde, type Spieldaten } from './wege';

const T = texte.menue;
const RUNDEN: Runde[] = ['muffin', 'brownie', 'miteinander', 'duell'];
const B = 176;
const OBEN = 62;
const ZEILE = 22;

/** Titel, dann wer spielt, zu zweit wer wo sitzt, dann welcher Tag, gegeneinander auch: wie lang. */
export class Menue extends Phaser.Scene {
  private tafel?: Holztafel;
  private auswahl!: Auswahl;
  private figuren: Phaser.GameObjects.Sprite[] = [];
  private uhr = 0;
  private geht = false;

  constructor() {
    super('menue');
  }

  /** `listen`: zurück aus den Bestenlisten */
  create(daten: { runde?: Runde; woche?: boolean; listen?: boolean }): void {
    this.geht = false;
    imSpiel(false);
    beruehrung.zeigeFuer(0);
    starteMusik('kinderzimmer');
    blendeEin(this);
    this.add.image(0, 0, 'saustall-menue').setOrigin(0);
    this.add.image(160, 10, 'saustall-titel').setOrigin(0.5, 0);
    schreibeGross(this, 160, 50, T.spruch[Math.floor(Math.random() * T.spruch.length)], 1);
    const figur = (wer: Wer, x: number): Phaser.GameObjects.Sprite => this.add.sprite(x, 172, wer).setOrigin(0.5, 1).setFlipX(x > 160);
    this.figuren = [figur('muffin', 38), figur('brownie', 282)];
    this.tafel = undefined;
    steuerung.leere();
    if (!daten.runde) this.zeigeRunden(daten.listen ? RUNDEN.length : 0);
    else if (daten.woche) this.zeigeLaenge();
    else this.zeigeTage(daten.runde);
  }

  update(_zeit: number, ms: number): void {
    steuerung.lies();
    if (!this.geht) this.auswahl.lies(steuerung);
    this.uhr += ms;
    // Muffin schnuppert am Haufen, Brownie macht Männchen.
    const [m, b] = this.figuren;
    m.setFrame(posenbild(this.uhr % 3400 < 1300 ? 'schnuppern' : 'stehen'));
    b.setFrame(posenbild(this.uhr % 4700 < 1900 ? 'maennchen' : 'stehen'));
  }

  private neueTafel(hoehe: number, breite = B, oben = OBEN): Holztafel {
    this.tafel?.destroy();
    this.tafel = new Holztafel(this, breite, hoehe);
    this.tafel.setY(oben);
    return this.tafel;
  }

  /** Zeilen mit Überschrift und kleinem Text darunter. Unten der Knopf `unten`, mit Überschrift ist es „Zurück“. */
  private zeigeZeilen(kopf: string | undefined, zeilen: { titel: string; text: string; tue: () => void }[], raus: () => void, start: number, unten?: { titel: string; tue: () => void }): void {
    const ab = kopf ? 15 : 4;
    const knopf = kopf ? { titel: T.zurueck, tue: raus } : unten;
    const tafel = this.neueTafel(ab + zeilen.length * ZEILE + (knopf ? 16 : 3));
    const felder: Punkt[] = zeilen.map((z, i) => ({ x: 4, y: ab + i * ZEILE, b: B - 8, h: ZEILE - 1, tue: z.tue }));
    if (knopf) felder.push({ x: 44, y: ab + zeilen.length * ZEILE + 1, b: B - 88, h: 12, tue: knopf.tue });
    this.auswahl = new Auswahl(tafel, felder, raus, start);
    if (kopf) tafel.schreibe(4, kopf, FARBE.tafel);
    if (knopf) tafel.schreibe(felder.at(-1)!.y + 1, knopf.titel);
    zeilen.forEach((z, i) => {
      const y = felder[i].y;
      tafel.add([new Pixeltext(this, 12, y + 1, z.titel, FARBE.schrift), new Pixeltext(this, 12, y + 11, z.text, FARBE.tafel)]);
    });
  }

  private zeigeRunden(start: number): void {
    const zeilen = RUNDEN.map((r) => ({
      titel: T[r].titel,
      text: (r === 'miteinander' || r === 'duell') && HANDY ? T.am_handy : T[r].text,
      tue: () => (r === 'miteinander' || r === 'duell' ? this.zeigeSitze(r) : this.zeigeTage(r)),
    }));
    this.zeigeZeilen(undefined, zeilen, zurAuswahl, start, { titel: texte.listen.titel, tue: () => this.zuDenListen() });
  }

  private zuDenListen(): void {
    if (this.geht) return;
    this.geht = true;
    wechsle(this, () => this.scene.start('bestenliste'));
  }

  /** Gegeneinander: um die ganze Woche oder nur einen Tag */
  private zeigeLaenge(start = 0): void {
    const zeilen = [
      { titel: T.woche.titel, text: mit(T.woche.text, LEVEL.length), tue: () => this.los({ runde: 'duell', tag: 0, woche: [] }) },
      { titel: T.einzeln.titel, text: T.einzeln.text, tue: () => this.zeigeTage('duell') },
    ];
    this.zeigeZeilen(T.wie_lang, zeilen, () => this.zeigeSitze('duell'), start);
  }

  /** Alle Tage auf einmal in zwei Spalten, darunter steht mehr zum gewählten (E-8). */
  private zeigeTage(runde: Runde): void {
    const zurueck = (): void => {
      if (runde === 'duell') this.zeigeLaenge(1);
      else if (runde === 'miteinander') this.zeigeSitze(runde);
      else this.zeigeRunden(RUNDEN.indexOf(runde));
    };
    const frei = (nr: number): boolean => runde === 'duell' || !!this.registry.get('frei') || offen(runde, nr);
    const plan = plane(LEVEL.length);
    const { breite, oben } = ANSICHT.tageauswahl;
    const tafel = this.neueTafel(plan.hoehe, breite, oben);
    // Gleich beim ersten Tag, der noch nicht geschafft ist
    const naechster = runde === 'duell' ? 0 : Math.max(0, LEVEL.findIndex((l, nr) => frei(nr) && !bestesUrteil(runde, l.id)));
    const info = [0, 1].map(() => new Pixeltext(this, 0, 0, ' ', FARBE.tafel));
    const zeige = (nr: number): void => {
      const zeilen = this.zumTag(runde, nr, frei);
      info.forEach((t, i) => t.setze(zeilen[i] || ' ').zentriere(breite / 2).setY(plan.infoY + i * 9));
    };
    const felder: Punkt[] = plan.felder.map((f, nr) => ({
      ...f,
      tue: nr === LEVEL.length ? zurueck : (): void => (frei(nr) ? this.los({ runde, tag: nr }) : klick()),
    }));
    this.auswahl = new Auswahl(tafel, felder, zurueck, naechster, { nachbar: (nr, r) => nachbar(plan, nr, r), gewaehlt: zeige });
    tafel.schreibe(4, T.welcher_tag, FARBE.tafel);
    LEVEL.forEach((l, nr) => tafel.add(new Pixeltext(this, felder[nr].x + 6, felder[nr].y + 3, l.tag, frei(nr) ? FARBE.schrift : FARBE.gesperrt)));
    tafel.schreibe(felder[LEVEL.length].y + 3, T.zurueck);
    tafel.add([this.add.graphics().fillStyle(FARBE.holzDunkel).fillRect(10, plan.infoY - 3, breite - 20, 1), ...info]);
    zeige(naechster);
  }

  /** Was unter den Tagen zum gewählten steht: sein Untertitel, dann Punkte und Urteil oder was noch fehlt. */
  private zumTag(runde: Runde, nr: number, frei: (nr: number) => boolean): string[] {
    const level = LEVEL[nr];
    if (!level) return [];
    if (!frei(nr)) return [level.name, mit(T.gesperrt, LEVEL[nr - 1].tag)];
    if (runde === 'duell') return [level.name, ''];
    const best = bestleistung(runde, level.id);
    const urteil = bestesUrteil(runde, level.id);
    return [level.name, best || urteil ? `${mit(T.best, best)}${urteil ? `, ${texte.urteil[urteil]}` : ''}` : ''];
  }

  private los(daten: Spieldaten): void {
    if (this.geht) return;
    this.geht = true;
    starteSpiel(this, daten);
  }

  private zeigeSitze(runde: 'miteinander' | 'duell', start = 0): void {
    const punkte: [string, () => void][] = [
      [T.los, () => (runde === 'duell' ? this.zeigeLaenge() : this.zeigeTage(runde))],
      [T.tauschen, () => {
        tauscheSeiten();
        this.zeigeSitze(runde, this.auswahl.gewaehlt);
      }],
      [T.zurueck, () => this.zeigeRunden(RUNDEN.indexOf(runde))],
    ];
    const ab = 55;
    const tafel = this.neueTafel(ab + 5 + punkte.length * 13);
    tafel.schreibe(4, T.wer_wo, FARBE.tafel);
    const felder = punkte.map(([, tue], i) => ({ x: 24, y: ab + i * 13, b: B - 48, h: 12, tue }));
    this.auswahl = new Auswahl(tafel, felder, punkte.at(-1)![1], start);
    punkte.forEach(([text], i) => tafel.schreibe(felder[i].y + 1, text));
    sitzordnung().forEach((wer, i) => {
      const mitte = i ? B * 0.73 : B * 0.27;
      const tasten = TOUCH ? (i ? T.touch_rechts : T.touch_links) : i ? T.tasten_rechts : T.tasten_links;
      const zeile = (y: number, text: string, farbe: number): void => void tafel.add(new Pixeltext(this, 0, y, text, farbe).zentriere(mitte));
      zeile(15, `${i ? T.rechts : T.links}: ${texte.figuren[wer]}`, FARBE.schrift);
      tasten.forEach((t, n) => zeile(25 + n * 9, t, FARBE.tafel));
    });
  }
}
