import { alleLevel, fuerZwei, nurZuZweit, platzVon, reihenfolge } from './leveldaten';
import { aktuelleRunde } from './runde';
import { istLevelFrei, stand } from './spielstand';

/** In diesem Level ist nur eine Figur unterwegs, zu zweit gibt es dort nichts zu tun. */
export function istNurAllein(id: string): boolean {
  return (alleLevel.get(id)?.figuren.length ?? 0) < 2;
}

/** Das erste Level, in dem sich die beiden treffen, steht zu zweit immer offen. */
export const ersteZuZweit = reihenfolge.geschichte.find((id) => !istNurAllein(id));

/** Dasselbe Level, wie es gerade gespielt wird: zu zweit in der eigenen Fassung, allein in der aus der Geschichte. */
export function imModus(id: string): string {
  return aktuelleRunde() ? fuerZwei(platzVon(id)) : platzVon(id);
}

/** Die eigenen Level zu zweit gehen der Reihe nach auf, das erste ist immer offen. */
function istEigenesFrei(id: string): boolean {
  const vorher = nurZuZweit[nurZuZweit.indexOf(id) - 1];
  return vorher === undefined || stand.geschafft.includes(vorher) || istLevelFrei(id);
}

/** Ab Welt 2 gilt zu zweit auch, was allein geschafft ist, und umgekehrt. */
export function istZugaenglich(id: string): boolean {
  if (!aktuelleRunde()) return istLevelFrei(id);
  if (nurZuZweit.includes(id)) return istEigenesFrei(id);
  // Auch wer gleich in Welt 2 einsteigt, soll den Garten davor nicht verschlossen finden.
  return !istNurAllein(id) && (id === ersteZuZweit || id === reihenfolge.garten[0] || istLevelFrei(id));
}

/** Hier geht es zu zweit weiter: das erste offene eigene Level, das noch niemand geschafft hat. */
export function naechstesOffeneZuZweit(): string | undefined {
  return aktuelleRunde() && nurZuZweit.find((id) => istZugaenglich(id) && !stand.geschafft.includes(id));
}
