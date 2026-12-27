/** Vorschau und Release liegen auf derselben Adresse, sollen sich die Stände aber nicht teilen. */
const ZUSATZ = location.pathname.includes('/vorschau/') ? '-vorschau' : '';

/** Liest einen Stand und übernimmt nur Felder, deren Art zur Vorlage passt. Unlesbares wird übergangen. */
export function lade<T extends object>(name: string, vorlage: T): T {
  const neu = structuredClone(vorlage);
  try {
    const alt: unknown = JSON.parse(localStorage.getItem(name + ZUSATZ) ?? '{}');
    if (typeof alt !== 'object' || alt === null) return neu;
    for (const [feld, wert] of Object.entries(alt)) {
      const muster = (vorlage as Record<string, unknown>)[feld];
      if (wert === null || typeof wert !== typeof muster || Array.isArray(wert) !== Array.isArray(muster)) continue;
      (neu as Record<string, unknown>)[feld] = wert;
    }
  } catch {
    // Gesperrt oder beschädigt: neu anfangen.
  }
  return neu;
}

export function sichere(name: string, stand: object): void {
  try {
    localStorage.setItem(name + ZUSATZ, JSON.stringify(stand));
  } catch {
    // Privater Modus oder voller Speicher: Es geht ohne Speichern weiter.
  }
}
