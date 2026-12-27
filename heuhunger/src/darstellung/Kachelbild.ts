import type * as Phaser from 'phaser';
import type { Karte } from '../welt/Karte';
import { KACHEL } from '../welt/geometrie';
import type { Welt } from '../welt/Welt';
import { kacheltextur } from '../../../gemeinsam/grafik/bilder';
import { EBENE } from './ebenen';

const NR = {
  bodenOben: 0, bodenFuellung: 1, block: 2, blockOben: 3, halb: 4,
  brettLinks: 5, brettMitte: 6, brettRechts: 7, brettEinzeln: 8,
  hohl: 9, hohlErkannt: 10, wasserA: 11, wasserB: 12, wasserFuellung: 13, loch: 15,
} as const;
const LEER = -1;
/** Schmälere Aufbauten gelten als Wand, breitere als Gelände. */
const GELAENDE_AB = 4;
const WELLE_MS = 420;

/** Die feste Umgebung als Kachelebene, das Wasser halb durchsichtig davor. */
export class Kachelbild {
  private readonly boden: Phaser.Tilemaps.TilemapLayer;
  private readonly wasser: Phaser.Tilemaps.TilemapLayer;
  private readonly wellen: { x: number; y: number }[] = [];
  private readonly hohle: { x: number; y: number; nr: number }[] = [];
  private uhr = 0;

  constructor(
    szene: Phaser.Scene,
    private readonly welt: Welt,
  ) {
    const karte = welt.karte;
    const boden = this.felder((x, y) => bodenNummer(karte, x, y));
    const wasser = this.felder((x, y) => {
      if (karte.feld(x, y) !== 'w') return LEER;
      if (karte.feld(x, y - 1) === 'w') return NR.wasserFuellung;
      this.wellen.push({ x, y });
      return (x & 1) === 0 ? NR.wasserA : NR.wasserB;
    });
    for (const l of welt.loecher) boden[Math.round(l.y / KACHEL)][Math.round(l.x / KACHEL)] = NR.loch;
    boden.forEach((zeile, y) => zeile.forEach((nr, x) => karte.feld(x, y) === 'f' && this.hohle.push({ x, y, nr })));
    this.boden = this.ebene(szene, boden).setDepth(EBENE.kacheln);
    this.wasser = this.ebene(szene, wasser).setDepth(EBENE.wasser).setAlpha(0.85);
  }

  zeichne(dt: number): void {
    const { eingebrochen } = this.welt.karte;
    for (const h of this.hohle) {
      const soll = eingebrochen.has(`${h.x},${h.y}`) ? LEER : this.welt.sondiert > 0 ? NR.hohlErkannt : NR.hohl;
      if (soll === h.nr) continue;
      h.nr = soll;
      this.boden.putTileAt(soll, h.x, h.y);
    }
    this.uhr += dt * 1000;
    if (this.uhr < WELLE_MS) return;
    this.uhr = 0;
    for (const w of this.wellen) {
      const jetzt = this.wasser.getTileAt(w.x, w.y)?.index;
      this.wasser.putTileAt(jetzt === NR.wasserA ? NR.wasserB : NR.wasserA, w.x, w.y);
    }
  }

  private felder(nummer: (x: number, y: number) => number): number[][] {
    const { breite, hoehe } = this.welt.karte;
    return Array.from({ length: hoehe }, (_, y) => Array.from({ length: breite }, (_, x) => nummer(x, y)));
  }

  private ebene(szene: Phaser.Scene, data: number[][]): Phaser.Tilemaps.TilemapLayer {
    const plan = szene.make.tilemap({ data, tileWidth: KACHEL, tileHeight: KACHEL });
    const satz = plan.addTilesetImage('kacheln', kacheltextur(szene, this.welt.level.welt))!;
    return plan.createLayer(0, satz, 0, 0) as Phaser.Tilemaps.TilemapLayer;
  }
}

function bodenNummer(karte: Karte, x: number, y: number): number {
  const c = karte.feld(x, y);
  if (c === 'n') return NR.halb;
  if (c === 'f') return NR.hohl;
  if (c === '=') {
    const links = karte.feld(x - 1, y) === '=';
    const rechts = karte.feld(x + 1, y) === '=';
    if (links && rechts) return NR.brettMitte;
    return links ? NR.brettRechts : rechts ? NR.brettLinks : NR.brettEinzeln;
  }
  if (c !== '#') return LEER;
  const frei = y > 0 && karte.feld(x, y - 1) !== '#';
  if (nebenHohlem(karte, x, y) || istGelaende(karte, x, y)) return frei ? NR.bodenOben : NR.bodenFuellung;
  return frei ? NR.blockOben : NR.block;
}

/** Feste Stücke zwischen hohlen Böden sehen aus wie Boden, damit nur die hohlen auffallen. */
function nebenHohlem(karte: Karte, x: number, y: number): boolean {
  for (const richtung of [-1, 1]) {
    let a = x;
    while (karte.feld(a, y) === '#' && a >= 0 && a < karte.breite) a += richtung;
    if (karte.feld(a, y) === 'f') return true;
  }
  return false;
}

/** Gelände steht auf dem Grund, ist breit und reicht nicht durchgehend bis zur Decke. */
function istGelaende(karte: Karte, x: number, y: number): boolean {
  const fest = (a: number, b: number): boolean => a >= 0 && a < karte.breite && '#f'.includes(karte.feld(a, b));
  for (let u = y; u < karte.hoehe; u++) if (!fest(x, u)) return false;
  let von = x;
  let bis = x;
  while (fest(von - 1, y)) von--;
  while (fest(bis + 1, y)) bis++;
  if (bis - von + 1 < GELAENDE_AB && y < karte.hoehe - 2) return false;
  for (let a = von; a <= bis; a++) {
    let o = y;
    while (o > 0 && fest(a, o - 1)) o--;
    if (o > 0) return true;
  }
  return false;
}
