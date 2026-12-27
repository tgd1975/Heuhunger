import { alleLevel, reihenfolge } from './leveldaten';
import { aktuelleRunde } from './runde';
import { istLevelFrei } from './spielstand';

/** In diesem Level ist nur eine Figur unterwegs, zu zweit gibt es dort nichts zu tun. */
export function istNurAllein(id: string): boolean {
  return (alleLevel.get(id)?.figuren.length ?? 0) < 2;
}

/** Das erste Level, in dem beide vorkommen, steht zu zweit immer offen. */
export const ersteZuZweit = reihenfolge.geschichte.find((id) => !istNurAllein(id));

/** Was allein geschafft ist, gilt auch zu zweit und umgekehrt. */
export function istZugaenglich(id: string): boolean {
  if (!aktuelleRunde()) return istLevelFrei(id);
  // Zu zweit beginnt man in Welt 2, ihr Vorgängergarten soll deshalb nicht verschlossen sein.
  return !istNurAllein(id) && (id === ersteZuZweit || id === reihenfolge.garten[0] || istLevelFrei(id));
}
