import type * as Phaser from 'phaser';

const gruende = new Set<string>();

/**
 * Hält das Spiel an, solange es mindestens einen Grund dafür gibt, etwa die Hilfe oder ein hochkant gehaltenes Handy.
 * Eine laufende Runde geht dabei in ihre eigene Pause.
 */
export function halteAn(spiel: Phaser.Game, grund: string): void {
  const steht = gruende.size > 0;
  gruende.add(grund);
  if (steht) return;
  // Dasselbe, wie wenn jemand das Fenster wechselt.
  spiel.events.emit('blur');
  spiel.pause();
}

export function lassWeiter(spiel: Phaser.Game, grund: string): void {
  if (!gruende.delete(grund) || gruende.size) return;
  spiel.resume();
  spiel.events.emit('focus');
}
