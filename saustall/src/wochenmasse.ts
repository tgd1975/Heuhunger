import ansicht from '../daten/ansicht.json';

const { kopf, zeile, platzTage, fuss } = ansicht.wochentafel;

/** Je mehr Tage, desto enger stehen ihre Zeilen, damit die Wochentafel ins Bild passt. */
export function wochenmasse(tage: number): { zeile: number; hoehe: number } {
  const z = Math.min(zeile, Math.floor(platzTage / tage));
  return { zeile: z, hoehe: kopf + tage * z + fuss };
}
