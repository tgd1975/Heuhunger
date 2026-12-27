/** Zeichenreihenfolge im Level, hinten nach vorne. */
export const EBENE = {
  himmel: 0,
  kacheln: 5,
  hausHinten: 10,
  schalter: 12,
  dinge: 14,
  figuren: 20,
  hausVorne: 26,
  wasser: 28,
  halme: 30,
  gefahr: 40,
  schatten: 42,
  sicht: 50,
  zeichen: 55,
  trennlinie: 58,
  blasen: 60,
  anzeige: 800,
} as const;

/** Namen für Bilder, die zu zweit nicht einfach auf den gemeinsamen Schirm gehören, obwohl sie am Bild kleben. */
export const NAME = {
  hintergrund: ['hintergrund-links', 'hintergrund-rechts'],
  jeHaelfte: 'je-haelfte',
} as const;
