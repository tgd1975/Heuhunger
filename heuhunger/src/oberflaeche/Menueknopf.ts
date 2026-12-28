import texte from '../../daten/texte/de.json';
import { steuerung } from '../eingabe';
import { maleKnopf } from '../eingabe/pixelbild';
import { schirmeAb } from '../../../gemeinsam/eingabe/abschirmen';

/** Knopf für Maus und Tastatur, der im Level das Menü öffnet. Am Touchscreen gibt es dafür den Pausenknopf. */
export function richteMenueknopfEin(): void {
  const knopf = document.createElement('button');
  knopf.id = 'menue';
  knopf.type = 'button';
  knopf.className = 'knopf';
  knopf.tabIndex = -1;
  knopf.title = `${texte.menue} (Esc)`;
  knopf.setAttribute('aria-label', knopf.title);
  const bild = document.createElement('canvas');
  maleKnopf(bild, 'pause', texte.menue);
  knopf.append(bild);
  document.body.append(knopf);
  // Den Fokus nicht nehmen, sonst löst die Leertaste beim Springen den Knopf aus.
  knopf.addEventListener('mousedown', (e) => e.preventDefault());
  schirmeAb(knopf);
  knopf.addEventListener('click', () => steuerung.druecke('pause'));
}
