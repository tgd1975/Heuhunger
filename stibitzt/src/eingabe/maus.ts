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
 * Größer als 0 heißt zu sich gedreht. Wo Windows je Raste eine Bildschirmseite meldet, zählt das als Raste.
 *
 * `macEinzeln`: am Mac, und davor war eine Pause. Dort meldet eine gerastete Maus beim langsamen Drehen
 * nur ein paar Pixel, das zählt dann als ganze Raste.
 */
export function rasten(deltaY: number, einheit: number, macEinzeln = false): number {
  const { pixelJeRaste, zeilenJeRaste, rastenJeSeite, rastenHoechstens: hoechstens, mac } = eingabe;
  let weit = deltaY / (einheit === PIXEL ? pixelJeRaste : zeilenJeRaste);
  if (einheit !== PIXEL && einheit !== ZEILEN) weit = Math.sign(deltaY) * rastenJeSeite;
  const ganz = macEinzeln && (einheit === ZEILEN || (einheit === PIXEL && Math.abs(deltaY) >= mac.abPixel));
  if (ganz) weit = Math.sign(weit) * Math.max(1, Math.abs(weit));
  return Math.max(-hoechstens, Math.min(hoechstens, weit));
}

/**
 * Hört das Rad ab, solange es gebraucht wird, und sorgt dafür, dass die Seite dabei weder rollt noch zoomt.
 * Mit Ctrl ist es die Zoomgeste am Touchpad und kein Drehen. Liefert das Abmelden.
 */
export function hoereRad(flaeche: HTMLElement, drehe: (rasten: number) => void, mac = false): () => void {
  let zuletzt = -Infinity;
  const beiRad = (e: WheelEvent): void => {
    e.preventDefault();
    // Die Reihenfolge zählt: Firefox rechnet in Pixel um, wenn deltaY vor deltaMode gelesen wird.
    const einheit = e.deltaMode;
    const weit = e.deltaY;
    const nachPause = e.timeStamp - zuletzt > eingabe.mac.pauseMs;
    zuletzt = e.timeStamp;
    if (!e.ctrlKey && weit) drehe(rasten(weit, einheit, mac && nachPause));
  };
  flaeche.addEventListener('wheel', beiRad, { passive: false });
  return () => flaeche.removeEventListener('wheel', beiRad);
}
