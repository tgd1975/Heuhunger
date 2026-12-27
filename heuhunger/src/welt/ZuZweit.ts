import type { Brocken } from './Brocken';
import type { Figurkoerper } from './Figurkoerper';
import { KACHEL, mitteX, unten } from './geometrie';
import { RUHE, type Eingabe, type Paareingabe } from './typen';
import type { Welt } from './Welt';

/** Was anders ist, wenn zwei Personen gleichzeitig spielen. */

export function istPaar(e: Eingabe | Paareingabe): e is Paareingabe {
  return 'muffin' in e;
}

/** Vor dem Treffen sitzt die zweite Figur im Häuschen: ducken, schauen und pfeifen ja, weglaufen nein. */
export function nurWarten(e: Eingabe): Eingabe {
  return { ...RUHE, hoch: e.hoch, runter: e.runter, sinn: e.sinn, neu: { ...RUHE.neu, pfiff: e.neu.pfiff } };
}

/** Drückt die andere Figur auf der Gegenseite dagegen? Dann rührt sich das Futter nicht. */
export function haeltDagegen(welt: Welt, f: Figurkoerper, b: Brocken, dx: number): boolean {
  const g = welt.andere(f);
  if (!g || g.will !== -Math.sign(dx) || Math.abs(unten(g) - unten(f)) > 4) return false;
  const luft = dx > 0 ? g.x - (b.x + b.b) : b.x - (g.x + g.b);
  // Futter kann schon ein Stück unter die andere Figur geraten sein, die zählt dann trotzdem.
  return luft < 2 && luft > -g.b / 2;
}

/**
 * Zu wem ein leeres Boot treibt: zu der Figur, die am Ufer wartet. Warten beide,
 * geht die vor, die zuletzt nicht im Boot war. Wartet niemand, bleibt es liegen.
 */
export function wartetAmUfer(welt: Welt, boot: Brocken): Figurkoerper | undefined {
  const { karte } = welt;
  const zeile = Math.floor((unten(boot) + 1) / KACHEL);
  let links = Math.floor(mitteX(boot) / KACHEL);
  let rechts = links;
  while (karte.feld(links - 1, zeile) === 'w') links--;
  while (karte.feld(rechts + 1, zeile) === 'w') rechts++;
  const weite = welt.daten.bewegung.uferKacheln * KACHEL;
  const wartende = welt.figuren.filter((f) => {
    const x = mitteX(f);
    return f.gefangen === 0 && f.aufBoden && x > links * KACHEL - weite && x < (rechts + 1) * KACHEL + weite;
  });
  return wartende.find((f) => !boot.zuletzt.includes(f)) ?? wartende[0];
}
