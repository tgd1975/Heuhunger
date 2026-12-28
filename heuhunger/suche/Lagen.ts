import type { Wer } from '../src/welt/typen';
import { KACHEL } from '../src/welt/geometrie';
import { Welt } from '../src/welt/Welt';
import { kopiere, wuerfel } from '../tests/Erkunder';
import { daten, ladeLevel } from '../tests/Spieler';
import { nimm, spalte, zeile } from './Hand';
import { loese } from './Loeser';
import { RATGEBER, type Ort } from './rat';
import { gibGriff, lage, tue } from './Suche';

const BEIDE: Wer[] = ['muffin', 'brownie'];

/** Eine Figur treibt sich herum, frisst, schiebt und fällt, wohin es sie verschlägt. Dann bleibt sie an irgendeinem Ort, seltene Gegenden bevorzugt. */
function streune(start: Welt, wer: Wer, zufall: () => number, runden: number): Welt {
  const w0 = kopiere(start);
  if (!nimm(w0, wer, undefined)) return start;
  const lagen = [w0];
  const bekannt = new Set([lage(w0, [wer])]);
  for (let i = 0; i < runden; i++) {
    // Meist von den neuesten Lagen aus, so kommt man weit.
    const wahl = lagen[Math.floor((zufall() < 0.5 ? 1 - zufall() ** 2 : zufall()) * lagen.length * 0.999)];
    const w = kopiere(wahl);
    tue(w, wer, gibGriff(wer, zufall, true, true), undefined);
    const f = w.hole(wer)!;
    const k = lage(w, [wer]);
    if (w.fertig || !f.aufBoden || f.gefangen > 0 || bekannt.has(k)) continue;
    bekannt.add(k);
    lagen.push(w);
  }
  // Gleichmäßig über die Gegenden verteilt, nicht dort, wo zufällig die meisten Lagen sind.
  const gegenden = new Map<string, Welt[]>();
  for (const w of lagen) {
    const wo = `${Math.floor(spalte(w, wer) / 6)}/${Math.floor(zeile(w, wer) / 4)}`;
    gegenden.set(wo, [...(gegenden.get(wo) ?? []), w]);
  }
  const eine = [...gegenden.values()][Math.floor(zufall() * gegenden.size)];
  return kopiere(eine[Math.floor(zufall() * eine.length)]);
}

/** Alle Lagen, durch die ein gelungener Durchgang führt, vom Anfang bis kurz vor Schluss. */
export const stufen = (id: string, zuZweit: boolean): Welt[] => loese(new Welt(ladeLevel(id), daten, zuZweit)).ueber;

/** Eine boshafte Lage: irgendwo im Durchgang beginnen beide abwechselnd, Unfug zu treiben. */
export function unfug(von: Welt[], saat: number): Welt {
  const zufall = wuerfel(saat * 104729 + 7);
  for (let i = 0; i < 5; i++) zufall();
  let w = von[Math.floor(zufall() * von.length)];
  const erste = zufall() < 0.5 ? 0 : 1;
  const mal = 2 + Math.floor(zufall() * 3);
  for (let i = 0; i < mal; i++) w = streune(w, BEIDE[(erste + i) % 2], zufall, 60 + Math.floor(zufall() * 260));
  return w;
}

/** Futter am ersten Platz, wie es dort sein kann: unberührt, schon einmal ersetzt oder angebissen. */
const FUTTER = {
  unberührt: () => undefined,
  ersetzt: (w: Welt) => w.brocken.filter((b) => b.werte.nachschub).forEach((b) => (b.haengt = false)),
  angebissen: (w: Welt) => w.brocken.filter((b) => b.werte.nachschub && b.werte.stufen.length > 1).forEach((b) => b.beiss()),
};

/**
 * Jede Figur in jedem Abschnitt, in allen Kombinationen und mit jedem Zustand des Futters. Nicht jede dieser
 * Lagen lässt sich im Spiel erreichen, aber wenn alle lösbar sind, sind es die erreichbaren erst recht.
 */
export function gestellt(id: string, zuZweit: boolean): { name: string; w: Welt }[] {
  const { orte, richte } = RATGEBER[id];
  const nachschub = new Welt(ladeLevel(id), daten).brocken.some((b) => b.werte.nachschub);
  return orte.flatMap((m) => orte.filter((o) => !o.nurMuffin).flatMap((b) => Object.entries(FUTTER).slice(0, nachschub ? undefined : 1).map(([futter, lege]) => {
    const w = new Welt(ladeLevel(id), daten, zuZweit);
    if (w.getrennt) w.wechsle();
    w.getrennt = false;
    w.aktiv = 0;
    lege(w);
    for (const s of w.schalter) if ((m.an + b.an).includes(s.zeichen)) s.an = true;
    const setze = (wer: Wer, o: Ort): void => {
      const f = w.hole(wer)!;
      Object.assign(f, { x: o.x * KACHEL + KACHEL / 2 - f.b / 2, y: o.y * KACHEL - f.h, vy: 0 });
      f.anker = f.x + f.b / 2;
    };
    setze('muffin', m);
    setze('brownie', b);
    // Hinter wem alle schon durch sind, das ist eingerastet.
    for (const g of w.gatter) if (Math.min(m.x, b.x) * KACHEL > g.x) Object.assign(g, { offen: 1, rastet: true });
    richte?.(w);
    return { name: `Muffin ${m.x}/${m.y}, Brownie ${b.x}/${b.y}, Futter ${futter}`, w };
  })));
}
