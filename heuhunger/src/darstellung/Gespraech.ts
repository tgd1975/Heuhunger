import type * as Phaser from 'phaser';
import daten from '../../daten/gespraech.json';
import sprueche from '../../daten/texte/sprueche.json';
import type { Ereignis } from '../welt/Dinge';
import type { Figurkoerper } from '../welt/Figurkoerper';
import { inZeilen, KACHEL, mitteX } from '../welt/geometrie';
import type { Sprechtext, Wer } from '../welt/typen';
import type { Welt } from '../welt/Welt';
import type { Blickfeld } from './Blickfeld';
import { Sprechblase } from './Sprechblase';
import { naechsterSatz, type Satz } from './warteschlange';

const SPRUECHE = sprueche as Record<Wer, Record<string, string[]>>;
const CHANCE = daten.chance as Record<string, number>;

/** Wer wann was sagt: zuerst die Texte des Levels, dazwischen kleine Sprüche zu Ereignissen. */
export class Gespraech {
  private readonly blase: Sprechblase;
  private readonly offen: Sprechtext[];
  private schlange: Satz[] = [];
  /** Was gerade oder zuletzt gesagt wurde */
  private eben?: Satz;
  /** Texte des Levels, die noch nicht fertig gesagt sind */
  private readonly erzaehlung = new Set<Satz>();
  private pause = 0;
  private uhr = 0;
  private letzterSpruch = -Infinity;
  private readonly zuletzt = new Map<string, number>();
  private readonly gesagt = new Map<string, number>();

  constructor(
    szene: Phaser.Scene,
    private readonly welt: Welt,
    blick: () => Blickfeld,
  ) {
    this.blase = new Sprechblase(szene, welt, blick);
    this.offen = [...(welt.level.texte ?? [])];
  }

  bei(e: Ereignis): void {
    for (const s of this.offen.filter((o) => o.bei === e.art)) this.nimm(s);
    const chance = Math.random() < (CHANCE[e.art] ?? 1);
    if (!chance) return;
    const futter = e.art === 'biss' || e.art === 'weggefressen' ? this.futterBei(e) : undefined;
    const art = futter ? `biss_${futter}` : e.art;
    const redner = this.welt.figuren.filter((f) => this.darfReden(f));
    // Meist kommentiert, wer es erlebt; manchmal die andere.
    if (Math.random() < 0.5) redner.reverse();
    for (const f of redner) {
      const selbst = e.wer === undefined || e.wer === f.wer;
      if (this.spruch(f.wer, selbst ? art : `andere_${art}`)) return;
    }
  }

  /** Sagt einen zufälligen Spruch, wenn gerade Ruhe ist. `sofort` für zusammengehörige Wortwechsel. */
  spruch(wer: Wer, art: string, sofort = false): boolean {
    const auswahl = SPRUECHE[wer][art];
    if (!auswahl?.length || !this.hole(wer)) return false;
    const schluessel = `${wer}/${art}`;
    if (!sofort) {
      if (this.schlange.length || !this.blase.frei) return false;
      if (this.uhr - this.letzterSpruch < daten.abstandSekunden) return false;
      if (this.uhr - (this.zuletzt.get(schluessel) ?? -Infinity) < daten.gleichesSekunden) return false;
    }
    // Der Reihe nach ab einem zufälligen Anfang: So kommt keiner zweimal, bevor alle dran waren.
    const nr = this.gesagt.get(schluessel) ?? Math.floor(Math.random() * auswahl.length);
    this.gesagt.set(schluessel, nr + 1);
    this.zuletzt.set(schluessel, this.uhr);
    this.letzterSpruch = this.uhr;
    this.schlange.push({ wer, text: auswahl[nr % auswahl.length], seit: this.uhr });
    return true;
  }

  /** Redet noch jemand über das Level? Sprüche zwischendurch zählen nicht. */
  get erzaehlt(): boolean {
    return this.schlange.some((s) => this.erzaehlung.has(s)) || (!this.blase.frei && !!this.eben && this.erzaehlung.has(this.eben));
  }

  verstecke(): void {
    this.blase.verstecke();
  }

  schweige(): void {
    this.schlange = [];
    this.blase.schweige();
  }

  zeichne(dt: number): void {
    this.uhr += dt;
    for (const s of this.offen.filter((o) => !o.bei)) {
      const f = this.hole(s.wer);
      if (f && this.darfReden(f) && mitteX(f) / KACHEL >= s.x && inZeilen(f, s.zeilen)) this.nimm(s);
    }
    this.pause -= dt;
    if (this.blase.frei && this.schlange.length && this.pause <= 0) {
      this.eben = naechsterSatz(this.schlange, this.uhr, this.eben)!;
      const f = this.hole(this.eben.wer);
      if (f) this.blase.sage(f, this.eben.text);
      this.pause = daten.blase.pauseSekunden;
    }
    if (!this.blase.frei) this.pause = daten.blase.pauseSekunden;
    this.blase.zeichne(dt);
  }

  private nimm(s: Sprechtext): void {
    this.offen.splice(this.offen.indexOf(s), 1);
    const satz: Satz = { wer: s.wer, text: s.text, seit: this.uhr, spalte: s.bei ? undefined : s.x };
    this.erzaehlung.add(satz);
    this.schlange.push(satz);
    this.letzterSpruch = this.uhr;
  }

  private hole(wer: Wer): Figurkoerper | undefined {
    return this.welt.hole(wer);
  }

  /** Vor dem Treffen redet nur, wer gespielt wird. */
  private darfReden(f: Figurkoerper): boolean {
    return !this.welt.getrennt || f === this.welt.figur;
  }

  private futterBei(e: Ereignis): string | undefined {
    const nah = (b: { x: number; b: number; y: number }): number => Math.abs(mitteX({ ...b, h: 0 }) - e.x) + Math.abs(b.y - e.y);
    return [...this.welt.brocken].sort((a, b) => nah(a) - nah(b))[0]?.art;
  }
}
