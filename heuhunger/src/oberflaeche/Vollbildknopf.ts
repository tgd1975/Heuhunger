import { maleKnopf } from '../../../gemeinsam/eingabe/pixelbild';
import { baueVollbildknopf } from '../../../gemeinsam/rahmen/vollbild';

/** Im Stil des Lautsprechers. Zu sehen ist er in den Menüs, neben dem Weg zurück zur Auswahl. */
export function richteVollbildknopfEin(): void {
  const knopf = baueVollbildknopf(maleKnopf);
  if (!knopf) return;
  knopf.id = 'vollbild';
  knopf.className = 'knopf';
  document.body.append(knopf);
}
