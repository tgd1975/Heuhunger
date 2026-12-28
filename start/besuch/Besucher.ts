import type { Wer } from '../../gemeinsam/figuren/wer';
import { zwischen, type Zufall } from '../../gemeinsam/zufall';
import daten from '../besuch.json';
import { Ablauf, type Lage } from './Ablauf';
import { begrenze, kante, wege, type Gelaende, type Kasten, type Weg } from './wege';

type Laune = keyof typeof daten.vorliebe.muffin;

/** Der Teil der Seite, den man gerade sieht. */
export interface Ausschnitt {
  oben: number;
  unten: number;
}

const { tempo, sprung, wand, pause, huepfer } = daten;

/** Ein Meerschweinchen, das auf der Hauptseite tut, was es will. Ohne Browser, damit Tests zuschauen können. */
export class Besucher {
  lage: Lage;
  private ablauf: Ablauf;
  private aufDem: Kasten;

  constructor(
    private readonly wer: Wer,
    private gelaende: Gelaende,
    start: Kasten,
    private readonly zufall: Zufall,
  ) {
    this.aufDem = start;
    this.lage = { x: begrenze(start, zwischen(zufall, [start.links, start.rechts])), y: start.oben, winkel: 0, blick: zufall() < 0.5 ? 1 : -1, pose: 'stehen' };
    this.ablauf = new Ablauf(this.lage);
  }

  /** Die Seite sieht anders aus: Wer unterwegs war, steht gleich auf seinem Ziel. */
  versetze(gelaende: Gelaende): void {
    const alt = this.aufDem;
    const neu = gelaende.kaesten.find((k) => k.id === alt.id) ?? gelaende.kaesten[0];
    const anteil = (this.lage.x - alt.links) / (alt.rechts - alt.links);
    this.gelaende = gelaende;
    this.aufDem = neu;
    this.lage = { ...this.lage, x: begrenze(neu, neu.links + anteil * (neu.rechts - neu.links)), y: neu.oben, winkel: 0, pose: 'stehen' };
    this.ablauf = new Ablauf(this.lage);
  }

  weiter(ms: number, sicht: Ausschnitt): void {
    const lage = this.ablauf.weiter(ms);
    if (lage) {
      this.lage = lage;
      return;
    }
    this.lage = this.ablauf.schluss;
    this.ablauf = new Ablauf(this.lage);
    this.nimmDirWasVor(sicht);
  }

  private nimmDirWasVor(sicht: Ausschnitt): void {
    const moeglich = wege(this.gelaende, this.aufDem);
    const heim = this.zurueckInsBild(moeglich, sicht);
    if (heim) return this.fort(heim);
    const laune = this.laune();
    if (laune === 'fort') {
      if (moeglich.length) this.fort(this.eines(moeglich));
    } else if (laune === 'laufen' || laune === 'kriechen') {
      const { links, rechts, oben } = this.aufDem;
      this.ablauf.gehe(begrenze(this.aufDem, zwischen(this.zufall, [links, rechts])), oben, tempo[laune], laune);
    } else if (laune === 'huepfen') {
      const { x, y } = this.lage;
      const male = Math.round(zwischen(this.zufall, huepfer.anzahl));
      for (let i = 0; i < male; i++) this.ablauf.springe(x, y, huepfer.hoehe, huepfer.dauer);
    } else {
      this.ablauf.bleib(laune === 'rasten' ? 'stehen' : laune, zwischen(this.zufall, pause[laune]));
    }
  }

  /** Wer aus dem Bild gescrollt wurde, macht sich auf den Weg zurück. */
  private zurueckInsBild(moeglich: Weg[], { oben, unten }: Ausschnitt): Weg | undefined {
    const fern = (k: Kasten): number => Math.max(oben - k.oben, k.oben - unten, 0);
    const naeher = moeglich.filter((w) => fern(w.nach) < fern(this.aufDem));
    return naeher.length ? this.eines(naeher) : undefined;
  }

  private fort({ art, nach, seite, ab, an }: Weg): void {
    const a = this.ablauf.gehe(ab, this.aufDem.oben, tempo.laufen);
    const von = this.aufDem;
    const tief = nach.oben - von.oben;
    this.aufDem = nach;
    if (art === 'sprung') {
      const dauer = sprung.dauer + (Math.max(tief, 0) / tempo.fallen) * 1000;
      a.springe(an, nach.oben, sprung.bogen + Math.max(-tief, 0) / 4, dauer);
      return;
    }
    const hinauf = art === 'hinauf';
    const oben = hinauf ? nach : von;
    const x = kante(oben, seite);
    const [erst, dann] = [oben.unten - wand.halbeLaenge, oben.oben + wand.halbeLaenge];
    const blick = hinauf ? (-seite as 1 | -1) : seite;
    a.schau(blick).springe(x, hinauf ? erst : dann, 0, sprung.dauer, { winkel: seite * 90, blick });
    a.gehe(x, hinauf ? dann : erst, tempo.klettern);
    a.springe(an, nach.oben, 0, sprung.dauer, { blick });
  }

  private laune(): Laune {
    const liste = Object.entries(daten.vorliebe[this.wer]) as [Laune, number][];
    let rest = this.zufall() * liste.reduce((summe, [, gewicht]) => summe + gewicht, 0);
    return (liste.find(([, gewicht]) => (rest -= gewicht) < 0) ?? liste[0])[0];
  }

  private eines<T>(liste: T[]): T {
    return liste[Math.floor(this.zufall() * liste.length)];
  }
}
