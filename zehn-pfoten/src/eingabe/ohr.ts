import type * as Phaser from 'phaser';
import { deute, type Steuerung } from '../uebung/zeichen';

export interface Hoerer {
  zeichen?: (z: string, feststell: boolean) => void;
  steuer?: (s: Steuerung) => void;
}

let schonGetippt = false;

/** Hört auf die Tastatur, solange die Szene läuft. Buchstaben gehen immer als Zeichen durch, nie als Befehl. */
export function hoere(szene: Phaser.Scene, hoerer: Hoerer): void {
  const beiTaste = (e: KeyboardEvent): void => {
    schonGetippt = true;
    // Leertaste, Pfeile, Rücktaste und die Schnellsuche mancher Browser sollen nichts anstellen.
    if (!e.ctrlKey && !e.altKey && !e.metaKey && (e.key.length === 1 || /^(Arrow|Backspace|Enter|Dead)/.test(e.key))) e.preventDefault();
    const taste = deute(e);
    if (!taste) return;
    if (taste.art === 'zeichen') hoerer.zeichen?.(taste.zeichen, e.getModifierState('CapsLock'));
    else hoerer.steuer?.(taste.steuer);
  };
  window.addEventListener('keydown', beiTaste);
  szene.events.once('shutdown', () => window.removeEventListener('keydown', beiTaste));
}

/** Reines Touchgerät, auf dem noch keine Taste gedrückt wurde. */
export function fehltTastatur(): boolean {
  return !schonGetippt && window.matchMedia('(pointer: coarse)').matches && !window.matchMedia('(any-pointer: fine)').matches;
}
