import eingabe from '../../daten/eingabe.json';

export type Taste = 'links' | 'rechts';

/** DOM-Einheiten eines Rad-Ereignisses */
const PIXEL = 0;
const ZEILEN = 1;

/** Welche Taste gemeint ist. Am Mac ist ein Klick mit Ctrl die rechte, andere Tasten zählen nicht. */
export function tasteVon(knopf: number, ctrl: boolean, mac: boolean): Taste | undefined {
  if (knopf === 2) return 'rechts';
  if (knopf !== 0) return undefined;
  return ctrl && mac ? 'rechts' : 'links';
}

/**
 * Ein Rad-Ereignis in Rasten, auch Bruchteile vom Touchpad, höchstens ein paar auf einmal.
 * Größer als 0 heißt zu sich gedreht.
 */
export function rasten(deltaY: number, einheit: number): number {
  const { pixelJeRaste, zeilenJeRaste, rastenHoechstens: hoechstens } = eingabe;
  const roh = einheit === PIXEL ? deltaY / pixelJeRaste : einheit === ZEILEN ? deltaY / zeilenJeRaste : Math.sign(deltaY) * hoechstens;
  return Math.max(-hoechstens, Math.min(hoechstens, roh));
}

/**
 * Hört das Rad ab, solange es gebraucht wird, und sorgt dafür, dass die Seite dabei weder rollt noch zoomt.
 * Mit Ctrl ist es die Zoomgeste am Touchpad und kein Drehen. Liefert das Abmelden.
 */
export function hoereRad(flaeche: HTMLElement, drehe: (rasten: number) => void): () => void {
  const beiRad = (e: WheelEvent): void => {
    e.preventDefault();
    // Die Reihenfolge zählt: Firefox rechnet in Pixel um, wenn deltaY vor deltaMode gelesen wird.
    const einheit = e.deltaMode;
    const weit = e.deltaY;
    if (!e.ctrlKey && weit) drehe(rasten(weit, einheit));
  };
  flaeche.addEventListener('wheel', beiRad, { passive: false });
  return () => flaeche.removeEventListener('wheel', beiRad);
}
