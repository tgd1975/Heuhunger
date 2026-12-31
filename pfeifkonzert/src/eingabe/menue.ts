import { Spielpad } from '../../../gemeinsam/eingabe/Spielpad';
import { Steuerung } from '../../../gemeinsam/eingabe/Steuerung';
import { Tastatur } from '../../../gemeinsam/eingabe/Tastatur';

let steuerung: Steuerung | undefined;

/** Die Steuerung für Tafeln und Menüs: Pfeile, Enter, Esc oder Gamepad. Maus und Finger tippen direkt. */
export function menuesteuerung(): Steuerung {
  steuerung ??= new Steuerung([
    new Tastatur({
      ArrowUp: ['hoch'],
      ArrowDown: ['runter'],
      ArrowLeft: ['links'],
      ArrowRight: ['rechts'],
      Enter: ['ok'],
      NumpadEnter: ['ok'],
      Space: ['ok'],
      Escape: ['zurueck'],
      KeyP: ['pause'],
    }),
    new Spielpad({
      tasten: { '0': ['ok'], '1': ['zurueck'], '9': ['pause'], '12': ['hoch'], '13': ['runter'], '14': ['links'], '15': ['rechts'] },
      stick: { 'x-': ['links'], 'x+': ['rechts'], 'y-': ['hoch'], 'y+': ['runter'] },
      schwelleX: 0.5,
      schwelleY: 0.5,
    }),
  ]);
  return steuerung;
}

/** Beim Wechsel zwischen Spiel und Tafel, damit kein alter Druck nachwirkt */
export function frischeSteuerung(): Steuerung {
  const s = menuesteuerung();
  s.lies();
  s.leere();
  return s;
}
