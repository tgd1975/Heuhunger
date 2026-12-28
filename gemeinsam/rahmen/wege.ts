/** Von jedem Spiel aus liegt die Hauptseite eine Ebene höher. */
export const WURZEL = '../';

/** Zurück zur Hauptseite. Hinter der Raute steht das Spiel, dort ist dann gleich seine Kachel ausgewählt. */
export function auswahladresse(): string {
  const ordner = location.pathname.split('/').at(-2) ?? '';
  return `${WURZEL}#${ordner}`;
}

export function zurAuswahl(): void {
  location.href = auswahladresse();
}
