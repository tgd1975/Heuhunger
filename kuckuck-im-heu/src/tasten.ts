/** Strg, Alt und Befehlstaste gehören dem Browser. Umschalt zählt nicht dazu, die ist selbst eine Spieltaste. */
export function mitZusatztaste(e: KeyboardEvent): boolean {
  return e.ctrlKey || e.metaKey || e.altKey;
}

/** Handy und Tablet ohne Maus. Eine Tastatur kann trotzdem dranhängen. */
export const TOUCH = window.matchMedia('(pointer: coarse)').matches;
