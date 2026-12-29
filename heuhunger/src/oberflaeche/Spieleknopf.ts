import texte from '../../daten/texte/de.json';
import { auswahladresse } from '../../../gemeinsam/rahmen/wege';
import { maleKnopf } from '../eingabe/pixelbild';
import { schirmeAb } from '../../../gemeinsam/eingabe/abschirmen';

/** Zurück zur Auswahl aller Spiele, im Stil des Lautsprechers. Zu sehen ist er in allen Menüs. */
export function richteSpieleknopfEin(): void {
  const knopf = document.createElement('a');
  knopf.id = 'spiele';
  knopf.className = 'knopf';
  knopf.tabIndex = -1;
  knopf.href = auswahladresse();
  knopf.title = texte.zur_auswahl;
  knopf.setAttribute('aria-label', texte.zur_auswahl);
  const bild = document.createElement('canvas');
  maleKnopf(bild, 'zurueck', texte.spiele);
  knopf.append(bild);
  document.body.append(knopf);
  // Den Fokus nicht nehmen, sonst löst Enter den Knopf aus.
  knopf.addEventListener('mousedown', (e) => e.preventDefault());
  schirmeAb(knopf);
}
