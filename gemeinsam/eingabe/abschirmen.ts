/**
 * Was auf diesem Element geklickt oder getippt wird, bekommt das Spiel darunter nicht mit.
 * Phaser lauscht auch am Fenster und hielte es sonst für einen Klick an derselben Stelle im Spiel.
 */
export function schirmeAb(element: HTMLElement): void {
  const halt = (e: Event): void => e.stopPropagation();
  // Finger melden sich immer dort, wo sie begonnen haben.
  for (const art of ['touchstart', 'touchend', 'touchcancel']) element.addEventListener(art, halt);

  // Eine im Spiel gedrückte Maustaste darf das Spiel auch hier loslassen hören, sonst bleibt sie dort unten.
  let hierGedrueckt = false;
  window.addEventListener('mousedown', (e) => (hierGedrueckt = element.contains(e.target as Node)), true);
  element.addEventListener('mousedown', halt);
  element.addEventListener('mouseup', (e) => hierGedrueckt && halt(e));
}
