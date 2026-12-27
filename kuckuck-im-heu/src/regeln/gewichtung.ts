import regeln from '../../daten/regeln.json';
import { mittlereZeit, type Tastenstand } from './statistik';
import { TASTEN, type Taste, type Zufall } from './typen';

const G = regeln.gewichtung;

/** Wie oft eine Taste drankommt: langsame und oft verfehlte öfter, sichere seltener, keine nie. */
export function gewichte(stand: Tastenstand): Record<Taste, number> {
  const schnitt = mittlereZeit(Object.values(stand));
  const ergebnis = {} as Record<Taste, number>;
  for (const t of TASTEN) {
    const wert = stand[t];
    const versuche = wert.treffer + wert.fehler;
    if (!versuche) {
      ergebnis[t] = G.unbekannt;
      continue;
    }
    // Aus ein, zwei Versuchen noch keine großen Schlüsse ziehen.
    const sicher = versuche / (versuche + G.halbwert);
    const eigene = mittlereZeit([wert]);
    const langsam = eigene && schnitt ? Math.min(1, Math.max(0, eigene / schnitt - 1)) : 0;
    ergebnis[t] = Math.min(G.hoechstens, 1 + sicher * (G.langsam * langsam + (G.fehler * wert.fehler) / versuche));
  }
  return ergebnis;
}

/** Zieht eine der Tasten nach Gewicht. */
export function ziehe(auswahl: readonly Taste[], gewicht: Record<Taste, number>, zufall: Zufall): Taste {
  let rest = zufall() * auswahl.reduce((s, t) => s + gewicht[t], 0);
  for (const t of auswahl) {
    rest -= gewicht[t];
    if (rest < 0) return t;
  }
  return auswahl[auswahl.length - 1];
}
