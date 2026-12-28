/** Bestenlisten: nur Rechnen, ohne Phaser. Welche Listen es gibt und wo sie liegen, sagt jedes Spiel selbst. */
export interface Eintrag {
  name: string;
  punkte: number;
}

/** Was aus dem Speicher kommt, kann beschädigt sein. Durch kommen nur Einträge mit Namen und Punkten. */
export function gueltige(liste: unknown): Eintrag[] {
  return Array.isArray(liste) ? liste.filter((e): e is Eintrag => typeof e?.name === 'string' && Number.isFinite(e.punkte)) : [];
}

/** Der Platz (ab 1), den so viele Punkte bekämen, oder 0. Bei Gleichstand bleibt der Ältere vorn. */
export function platzFuer(liste: Eintrag[], punkte: number, plaetze: number): number {
  const platz = liste.filter((e) => e.punkte >= punkte).length + 1;
  return punkte > 0 && platz <= plaetze ? platz : 0;
}

export function trageEin(liste: Eintrag[], neu: Eintrag, plaetze: number): Eintrag[] {
  const platz = platzFuer(liste, neu.punkte, plaetze);
  return platz ? [...liste.slice(0, platz - 1), neu, ...liste.slice(platz - 1)].slice(0, plaetze) : liste;
}

/** Zählt je Name das beste Ergebnis jedes Levels zusammen. */
export function gesamtliste(listen: Record<string, Eintrag[]>, plaetze: number): Eintrag[] {
  const summen = new Map<string, number>();
  for (const liste of Object.values(listen)) {
    const beste = new Map<string, number>();
    for (const { name, punkte } of liste) beste.set(name, Math.max(punkte, beste.get(name) ?? 0));
    for (const [name, punkte] of beste) summen.set(name, punkte + (summen.get(name) ?? 0));
  }
  return [...summen]
    .map(([name, punkte]) => ({ name, punkte }))
    .sort((a, b) => b.punkte - a.punkte)
    .slice(0, plaetze);
}
