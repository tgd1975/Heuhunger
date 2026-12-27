export interface Eintrag {
  name: string;
  punkte: number;
}

/** Zählt je Name das beste Ergebnis jedes Levels zusammen. */
export function gesamtliste(rekorde: Record<string, Eintrag[]>, plaetze: number): Eintrag[] {
  const summen = new Map<string, number>();
  for (const liste of Object.values(rekorde)) {
    const beste = new Map<string, number>();
    for (const { name, punkte } of liste) beste.set(name, Math.max(punkte, beste.get(name) ?? 0));
    for (const [name, punkte] of beste) summen.set(name, punkte + (summen.get(name) ?? 0));
  }
  return [...summen]
    .map(([name, punkte]) => ({ name, punkte }))
    .sort((a, b) => b.punkte - a.punkte)
    .slice(0, plaetze);
}
