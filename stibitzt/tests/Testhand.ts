import { Knacken } from '../src/regeln/Knacken';
import kurbeln from '../daten/arten/kurbeln.json';
import { Kurbeln } from '../src/regeln/Kurbeln';
import { Leuchten } from '../src/regeln/Leuchten';
import { abstand } from '../src/regeln/rechnen';
import { Runde } from '../src/regeln/Runde';
import { Schleichen } from '../src/regeln/Schleichen';
import { Schnappen } from '../src/regeln/Schnappen';
import { Tragen } from '../src/regeln/Tragen';
import type { Ereignis, Griff, Ort, Rundenart } from '../src/regeln/typen';

export const SCHRITT = 1000 / 60;
const { raste } = kurbeln;

/** Kleiner, wiederholbarer Zufall. */
export function wuerfel(saat: number): () => number {
  let z = saat * 7919;
  return () => {
    z = (z * 1664525 + 1013904223) >>> 0;
    return z / 2 ** 32;
  };
}

export interface Koennen {
  /** Pixel in der Sekunde, wenn sie frei fährt */
  tempo: number;
  /** Pixel in der Sekunde in der Gasse */
  schleichtempo: number;
  /** Zeit vom Sehen bis zum Losfahren */
  reaktionMs: number;
  /** So weit liegt sie höchstens daneben */
  zittern: number;
}

/** Wer etwas Bewegtes verfolgt, schwankt weiter als beim Hinfahren. */
const LAMPE_SCHWANKT = 3;

export const GEUEBT: Koennen = { tempo: 420, schleichtempo: 95, reaktionMs: 230, zittern: 1.5 };
export const ANFAENGER: Koennen = { tempo: 190, schleichtempo: 45, reaktionMs: 450, zittern: 5 };
export const FAHRIG: Koennen = { tempo: 500, schleichtempo: 170, reaktionMs: 150, zittern: 22 };

/**
 * Wie jemand am Mausrad dreht: Zeit je Raste, wie oft es beim Losdrehen zu viel wird und um wie viele Rasten höchstens.
 */
const AM_RAD = new Map<Koennen, { rasteMs: number; zuViel: number; bisZu: number }>([
  [GEUEBT, { rasteMs: 80, zuViel: 0.15, bisZu: 1 }],
  [ANFAENGER, { rasteMs: 170, zuViel: 0.35, bisZu: 5 }],
  [FAHRIG, { rasteMs: 35, zuViel: 0.8, bisZu: 7 }],
]);

/** Spielt über dieselben Eingaben wie ein Mensch: fahren, drücken, loslassen. */
export class Testhand {
  readonly runde: Runde;
  readonly ereignisse: Ereignis[] = [];
  private ort: Ort = { x: 160, y: 99 };
  private wartet = 0;
  private fehler: Ort = { x: 0, y: 0 };
  private vorhaben = '';
  /** So viele Rasten will sie am Rad noch drehen, mit Vorzeichen */
  private rasten = 0;
  /** Wo Muffin gerade erst war: Die Hand sieht ihn mit Verspätung */
  private readonly gesehen: Ort[] = [];
  /** Der zweite Klick eines Doppelklicks, der noch kommt */
  private zweiter?: { nr: number; ms: number };
  /** Womit sie gerade spielt, damit sie beim Wechsel alles Alte vergisst */
  private womit?: Griff;
  private readonly zufall: () => number;

  constructor(art: Rundenart, private readonly kann: Koennen, saat = 1, koennen = 0) {
    this.runde = new Runde(art, wuerfel(saat), koennen);
    this.zufall = wuerfel(saat + 1000);
  }

  spiele(): this {
    while (!this.runde.vorbei) this.schritt();
    return this;
  }

  /** Ein Bild lang: Die Zeit vergeht, die Hand tut etwas. Liefert, was dabei passiert ist. */
  schritt(): Ereignis[] {
    this.runde.schritt(SCHRITT);
    this.handle();
    const neu = this.runde.nimmEreignisse();
    this.ereignisse.push(...neu);
    return neu;
  }

  zaehle(art: Ereignis['art']): number {
    return this.ereignisse.filter((e) => e.art === art).length;
  }

  private handle(): void {
    if (this.runde.licht > 0 || this.runde.ansageMs > 0 || this.runde.ausklingt) return;
    const { griff } = this.runde;
    if (griff !== this.womit) this.vergiss(griff);
    if (griff instanceof Schnappen) this.schnappe(griff);
    else if (griff instanceof Schleichen) this.schleiche(griff);
    else if (griff instanceof Tragen) this.trage(griff);
    else if (griff instanceof Leuchten) this.leuchte(griff);
    else if (griff instanceof Knacken) this.knacke(griff);
    else if (griff instanceof Kurbeln) this.kurble(griff);
  }

  private vergiss(neu: Griff): void {
    this.womit = neu;
    this.vorhaben = '';
    this.rasten = 0;
    this.gesehen.length = 0;
    this.zweiter = undefined;
  }

  /**
   * Am Rad: nach einer Schrecksekunde Raste für Raste so weit, wie es bis zum Streifen aussieht, ab und zu
   * auch zu weit. Dann noch einmal hinschauen und, wenn nötig, nachbessern.
   */
  private kurble(g: Kurbeln): void {
    const { ziel } = g;
    if (!ziel || g.schwingtMs > 0) return void (this.vorhaben = '');
    const rad = AM_RAD.get(this.kann)!;
    const vorhaben = `${ziel.nr}/${this.runde.geklirrt}`;
    const neu = vorhaben !== this.vorhaben;
    if (neu || (!this.rasten && Math.abs(g.korb - ziel.y) > ziel.halb)) {
      this.vorhaben = vorhaben;
      this.wartet = this.kann.reaktionMs;
      this.rasten = Math.round((ziel.y - g.korb) / raste) || Math.sign(ziel.y - g.korb);
      if (this.zufall() < rad.zuViel) this.rasten += Math.sign(this.rasten) * Math.ceil(this.zufall() * rad.bisZu);
    }
    if (!this.rasten) return;
    this.wartet -= SCHRITT;
    if (this.wartet > 0) return;
    this.wartet += rad.rasteMs;
    this.runde.drehe(Math.sign(this.rasten));
    this.rasten -= Math.sign(this.rasten);
  }

  /** Mit der Lampe hinterher: eine halbe Schrecksekunde zu spät und nie ganz ruhig. */
  private leuchte(g: Leuchten): void {
    this.gesehen.push(g.muffin);
    if (this.gesehen.length > Math.round(this.kann.reaktionMs / 2 / SCHRITT) + 1) this.gesehen.shift();
    const [damals] = this.gesehen;
    const weit = this.kann.zittern * LAMPE_SCHWANKT;
    const t = this.runde.zeit;
    this.gehe({ x: damals.x + Math.sin(t / 410) * weit, y: damals.y + Math.sin(t / 290) * weit }, this.kann.tempo);
  }

  /** Bei der Dose kommt der zweite Klick wie bei einem Menschen: nicht sofort und nicht immer gleich schnell. */
  private knacke({ behaelter: z }: Knacken): void {
    if (!z) return;
    if (this.zweiter?.nr === z.nr) {
      this.zweiter.ms -= SCHRITT;
      if (this.zweiter.ms > 0) return;
      this.zweiter = undefined;
      return this.runde.druecke(this.ort);
    }
    if (!this.fahre(`k${z.nr}`, z, this.kann.tempo)) return;
    if (z.art === 'lade') return this.runde.drueckeRechts(this.ort);
    this.runde.druecke(this.ort);
    this.zweiter = { nr: z.nr, ms: this.kann.reaktionMs * (0.5 + this.zufall() * 0.4) };
  }

  private schnappe({ ziel }: Schnappen): void {
    if (ziel && this.fahre(`${ziel.nr}`, ziel, this.kann.tempo)) this.runde.druecke(this.ort);
  }

  private schleiche(g: Schleichen): void {
    if (!g.aktiv) return void this.fahre(`marke${g.nr}/${g.s}`, g.marke, this.kann.tempo, 0.3);
    const vor = g.strecke.punkt(Math.min(g.strecke.laenge, g.s + 5));
    // Die Hand schwankt langsam um die Mitte der Gasse.
    this.gehe({ x: vor.x, y: vor.y + Math.sin(this.runde.zeit / 260) * this.kann.zittern }, this.kann.schleichtempo);
  }

  private trage(g: Tragen): void {
    if (g.getragen) {
      const { bild } = g.getragen.beute;
      // Wer daneben gegriffen hat, bringt eben das Falsche zu Muffin.
      const ziel = g.schuesseln.find((s) => s.wunsch === bild) ?? g.schuesseln[0];
      // Um die Gläser herum: zuerst waagrecht zur Lücke, dann hinunter.
      const luecke = this.luecke(g, ziel.x);
      const oben = this.ort.y < 88;
      if (oben && Math.abs(this.ort.x - luecke) > 2) return void this.gehe({ x: luecke, y: Math.min(86, this.ort.y + 4) }, this.kann.tempo);
      if (this.ort.y < 134) return void this.gehe({ x: luecke, y: 135 }, this.kann.tempo);
      if (this.gehe(ziel, this.kann.tempo)) this.runde.lasse(this.ort);
      return;
    }
    const wunsch = g.stuecke.find((s) => s.beute.bild === g.schuesseln[this.runde.stuecke % 2].wunsch)!;
    if (this.fahre(`${wunsch.nr}`, wunsch, this.kann.tempo)) this.runde.druecke(this.ort);
  }

  /** Die Lücke zwischen den Gläsern, die am nächsten bei x liegt. */
  private luecke(g: Tragen, x: number): number {
    for (let weit = 0; weit < 200; weit += 2) {
      for (const hier of [x + weit, x - weit]) {
        if (hier > 20 && hier < 300 && g.glaeser.every((glas) => Math.abs(glas.x - hier) > 10)) return hier;
      }
    }
    throw new Error('Zwischen den Gläsern ist kein Platz');
  }

  /** Fährt nach einer Schrecksekunde hin, mit einem Zielfehler. Liefert, ob sie da ist. */
  private fahre(vorhaben: string, ziel: Ort, tempo: number, genau = 1): boolean {
    if (vorhaben !== this.vorhaben) {
      this.vorhaben = vorhaben;
      this.wartet = this.kann.reaktionMs;
      const z = this.kann.zittern * genau;
      this.fehler = { x: (this.zufall() - 0.5) * z * 2, y: (this.zufall() - 0.5) * z * 2 };
    }
    this.wartet -= SCHRITT;
    if (this.wartet > 0) return false;
    if (!this.gehe({ x: ziel.x + this.fehler.x, y: ziel.y + this.fehler.y }, tempo)) return false;
    this.vorhaben = '';
    return true;
  }

  private gehe(ziel: Ort, tempo: number): boolean {
    const weit = abstand(this.ort, ziel);
    const q = Math.min(1, ((tempo * SCHRITT) / 1000) / Math.max(weit, 0.001));
    this.ort = { x: this.ort.x + (ziel.x - this.ort.x) * q, y: this.ort.y + (ziel.y - this.ort.y) * q };
    this.runde.bewege(this.ort);
    return q === 1;
  }

}
