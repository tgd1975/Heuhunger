/** Liefert eine Zahl von 0 bis unter 1. Wird übergeben, damit Übungen im Test immer gleich ablaufen. */
export type Zufall = () => number;

/** Zieht nach Gewicht. */
export function ziehe<T>(liste: readonly T[], gewicht: (t: T) => number, zufall: Zufall): T {
  const summe = liste.reduce((s, t) => s + gewicht(t), 0);
  let rest = zufall() * summe;
  for (const t of liste) {
    rest -= gewicht(t);
    if (rest < 0) return t;
  }
  return liste[liste.length - 1];
}

/** Zieht mehrere verschiedene nach Gewicht. */
export function zieheMehrere<T>(liste: readonly T[], anzahl: number, gewicht: (t: T) => number, zufall: Zufall): T[] {
  const rest = [...liste];
  const gezogen: T[] = [];
  while (rest.length && gezogen.length < anzahl) {
    const t = ziehe(rest, gewicht, zufall);
    rest.splice(rest.indexOf(t), 1);
    gezogen.push(t);
  }
  return gezogen;
}
