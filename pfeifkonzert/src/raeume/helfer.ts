import type { Welt } from '../welt/Welt';

/** „ / “ in den Texten: beim nächsten Mal der nächste Spruch, dann wieder von vorn. */
export function reihum(w: Welt, schluessel: string, liste: string[]): string {
  const nr = w.zaehle(schluessel);
  return liste[nr % liste.length];
}
