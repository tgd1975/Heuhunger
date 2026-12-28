import type * as Phaser from 'phaser';
import hilfe from '../../daten/hilfe.json';
import texte from '../../daten/texte/de.json';
import { richteSpielhilfeEin } from '../../../gemeinsam/hilfe/spielhilfe';
import hilfetexte from '../../../gemeinsam/hilfe/texte.json';
import { maleKnopf } from '../eingabe/pixelbild';
import { schirmeAb } from '../../../gemeinsam/eingabe/abschirmen';

let oeffne: (() => void) | undefined;

/** Öffnet die Hilfe, auch aus der Pause heraus. */
export function zeigeHilfe(): void {
  oeffne?.();
}

/** Knopf im Stil des Lautsprechers. Zu sehen ist er überall, wo nicht gerade gespielt wird. */
export function richteHilfeknopfEin(spiel: Phaser.Game): void {
  oeffne = richteSpielhilfeEin(spiel, hilfe);
  const knopf = document.createElement('button');
  knopf.id = 'hilfe';
  knopf.type = 'button';
  knopf.className = 'knopf';
  knopf.tabIndex = -1;
  knopf.title = hilfetexte.knopf;
  knopf.setAttribute('aria-label', hilfetexte.knopf);
  const bild = document.createElement('canvas');
  maleKnopf(bild, 'frage', texte.hilfe);
  knopf.append(bild);
  document.body.append(knopf);
  // Den Fokus nicht nehmen, sonst löst die Leertaste den Knopf aus.
  knopf.addEventListener('mousedown', (e) => e.preventDefault());
  schirmeAb(knopf);
  knopf.addEventListener('click', zeigeHilfe);
}
