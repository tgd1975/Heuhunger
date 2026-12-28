import belegung from '../../daten/belegung.json';
import texte from '../../daten/texte/de.json';
import { tastatur } from '../eingabe';
import { maleKnopf } from '../eingabe/pixelbild';
import { stand } from '../spielstand';
import { beiTonwechsel, schalteTon } from './ton';
import { schirmeAb } from '../../../gemeinsam/eingabe/abschirmen';

/** Der Lautsprecher am Bildrand: in jeder Szene und an jedem Gerät da. */
export function richteTonknopfEin(): void {
  const knopf = document.createElement('button');
  knopf.id = 'ton';
  knopf.type = 'button';
  knopf.className = 'knopf';
  knopf.tabIndex = -1;
  const bild = document.createElement('canvas');
  knopf.append(bild);
  document.body.append(knopf);

  const male = (): void => {
    maleKnopf(bild, stand.ton ? 'tonAn' : 'tonAus');
    knopf.classList.toggle('aus', !stand.ton);
    knopf.setAttribute('aria-label', stand.ton ? texte.ton_ausschalten : texte.ton_einschalten);
  };
  beiTonwechsel(male);
  male();

  // Den Fokus nicht nehmen, sonst löst die Leertaste beim Springen den Knopf aus.
  knopf.addEventListener('mousedown', (e) => e.preventDefault());
  schirmeAb(knopf);
  knopf.addEventListener('click', schalteTon);
  window.addEventListener('keydown', (e) => {
    if (e.code !== belegung.tonTaste || e.repeat || e.ctrlKey || e.metaKey || e.altKey || tastatur.tippen) return;
    schalteTon();
  });
}
