import type * as Phaser from 'phaser';
import { raender, type Raender } from '../anzeige';
import type { Blickfeld } from '../darstellung/Blickfeld';
import { mitTasten } from '../eingabe';
import type { Ereignis } from '../welt/Dinge';
import type { Figurkoerper } from '../welt/Figurkoerper';
import { inZeilen, KACHEL, mitteX } from '../welt/geometrie';
import type { Hilfetext } from '../welt/typen';
import type { Welt } from '../welt/Welt';
import daten from '../../daten/gespraech.json';
import hinweise from '../../daten/texte/hinweise.json';
import zuZweit from '../../daten/texte/zuzweit.json';
import { lesezeitMs } from '../../../gemeinsam/schrift/lesezeit';
import { Hinweisfeld } from './Hinweisfeld';

/** Lange Sätze brauchen länger. */
const standzeit = (text: string, mindestens: number): number => Math.max(mindestens, lesezeitMs(text) / 1000);

/** Was für eine Person gerade unten stehen soll. */
class Merkzettel {
  hinweis = '';
  hinweisBis = 0;
  /** Der letzte Satz zum Ort: Er bleibt noch stehen, wenn man rasch weiterläuft. */
  satz = '';
  satzBis = 0;
}

/** Kurze Bedienhinweise am unteren Rand, mit den Tasten der Person, die sie braucht. */
export class Hilfezeile {
  private readonly felder: Hinweisfeld[];
  private readonly zettel = { muffin: new Merkzettel(), brownie: new Merkzettel() };
  private readonly allein = new Merkzettel();
  private erklaert = false;
  private rand?: Raender['unten'];
  private zuletzt = '';

  constructor(
    szene: Phaser.Scene,
    private readonly welt: Welt,
    private readonly blick: () => Blickfeld,
  ) {
    this.felder = [new Hinweisfeld(szene), new Hinweisfeld(szene)];
  }

  /** Erzwingt den Neuaufbau, etwa nach einer Änderung der Bildgröße. */
  ordne(): void {
    this.rand = undefined;
    this.felder.forEach((f) => f.vergiss());
  }

  /** Zeigt für ein paar Sekunden den Hinweis zu einem Ereignis, falls es einen gibt. */
  bei(e: Ereignis): void {
    const eigene: Record<string, string> = this.welt.zuZweit ? zuZweit.hinweise : {};
    const text = e.art === 'sondiert' ? this.gesehen() : eigene[e.art] ?? (hinweise as Record<string, string>)[e.art];
    if (!text) return;
    for (const f of this.welt.gespielte) {
      // Was Muffin sieht, sehen beide. Alles andere betrifft nur, wem es passiert ist.
      if (this.welt.zuZweit && e.art !== 'sondiert' && e.wer && e.wer !== f.wer) continue;
      const z = this.zettelVon(f);
      z.hinweis = text;
      z.hinweisBis = this.welt.zeit + standzeit(text, daten.hinweis.sekunden);
    }
  }

  /** Beim ersten Schauen im Level: was die Farben und Linien bedeuten. */
  private gesehen(): string {
    if (this.erklaert) return '';
    this.erklaert = true;
    const { karte, level, roboter, funde } = this.welt;
    // Hier schaut Muffin für Brownie, da zählt nur eines.
    if (level.blickNoetig) return hinweise.gesehen_hohl;
    return [
      karte.enthaelt('f') && hinweise.gesehen_hohl,
      level.verbindungen && hinweise.gesehen_linien,
      roboter.some((r) => r.an) && hinweise.gesehen_roboter,
      funde.some((d) => d.art === 'leckerli' && !d.weg) && hinweise.gesehen_leckerli,
    ].filter(Boolean).join('. ');
  }

  zeichne(): void {
    const { ausschnitte } = this.blick();
    const texte = this.welt.gespielte.map((f) => ({ f, zeilen: this.zeilen(f) }));
    // Wo Knöpfe stören, wird nur nachgemessen, wenn ein neuer Text kommt.
    const alles = texte.map((t) => t.zeilen.join('\n')).join('\n');
    if (alles !== this.zuletzt) this.rand = undefined;
    this.zuletzt = alles;
    const rand = (this.rand ??= raender().unten);
    const breite = ausschnitte.reduce((b, a) => b + a.breite, 0);
    this.felder.forEach((feld, i) => {
      const a = ausschnitte[i];
      if (!a) return feld.zeige([], 0, 0);
      const hier = texte.filter(({ f }) => this.blick().fuer(f).bildX === a.bildX).flatMap((t) => t.zeilen);
      const von = a.bildX + (a.bildX === 0 ? rand.links : 0) + 4;
      const bis = a.bildX + a.breite - (a.bildX + a.breite >= breite ? rand.rechts : 0) - 4;
      feld.zeige([...new Set(hier)], von, bis);
    });
  }

  private zeilen(f: Figurkoerper): string[] {
    const { level, zeit } = this.welt;
    const z = this.zettelVon(f);
    const spalte = mitteX(f) / KACHEL;
    const hier = (level.hilfe ?? [])
      .filter((h) => spalte >= h.von && spalte <= h.bis + 1 && inZeilen(f, h.zeilen) && (!h.wer || h.wer === f.wer))
      .map((h) => this.text(h))
      .filter(Boolean)
      .join('\n');
    if (hier && hier !== z.satz) z.satzBis = zeit + standzeit(hier, daten.hinweis.mindestens);
    if (hier || zeit >= z.satzBis) z.satz = hier;
    const saetze = (zeit < z.hinweisBis ? z.hinweis : z.satz).split('\n').filter(Boolean);
    // Im gemeinsamen Bild lesen beide dieselbe Zeile, dann stehen die Tasten von beiden dort.
    const wer = this.welt.zuZweit && this.blick().ausschnitte.length > 1 ? f.wer : undefined;
    return saetze.map((h) => mitTasten(h, wer).replace(/ {2,}/g, ' - '));
  }

  private text(h: Hilfetext): string {
    return this.welt.zuZweit ? h.zuZweit ?? h.text : h.text;
  }

  private zettelVon(f: Figurkoerper): Merkzettel {
    return this.welt.zuZweit ? this.zettel[f.wer] : this.allein;
  }
}
