/** Während gespielt wird, verschwinden die Knöpfe in der Ecke und das Bild rückt am Handy nach oben. */
export function imSpiel(an: boolean): void {
  document.documentElement.classList.toggle('imspiel', an);
  window.dispatchEvent(new Event('resize'));
}
