import { Spielpad, type Padbelegung } from '../../../gemeinsam/eingabe/Spielpad';
import { Steuerung } from '../../../gemeinsam/eingabe/Steuerung';
import { Tastatur, type Tastenbelegung } from '../../../gemeinsam/eingabe/Tastatur';
import BELEGUNG from '../../daten/belegung.json';

let steuerung: Steuerung | undefined;

/** Die Steuerung für Tafeln und Menüs: Pfeile, Enter, Esc oder Gamepad. Maus und Finger tippen direkt. */
export function menuesteuerung(): Steuerung {
  steuerung ??= new Steuerung([
    new Tastatur(BELEGUNG.menue.tastatur as Tastenbelegung),
    new Spielpad(BELEGUNG.menue.gamepad as Padbelegung),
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
