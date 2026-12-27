import texte from '../../daten/texte/de.json';
import { maleKnopf } from '../eingabe/pixelbild';

/** Zurück zur Auswahl aller Spiele. */
export function zurAuswahl(): void {
  window.location.href = '../';
}

/** Knopf im Stil des Lautsprechers. Zu sehen ist er nur am Startbildschirm. */
export function richteSpieleknopfEin(): void {
  const knopf = document.createElement('button');
  knopf.id = 'spiele';
  knopf.type = 'button';
  knopf.className = 'knopf';
  knopf.tabIndex = -1;
  knopf.title = `${texte.zur_auswahl} (Esc)`;
  knopf.setAttribute('aria-label', texte.zur_auswahl);
  const bild = document.createElement('canvas');
  maleKnopf(bild, 'zurueck', texte.spiele);
  knopf.append(bild);
  document.body.append(knopf);
  // Den Fokus nicht nehmen, sonst löst die Leertaste den Knopf aus.
  knopf.addEventListener('mousedown', (e) => e.preventDefault());
  knopf.addEventListener('click', zurAuswahl);
}

export function zeigeSpieleknopf(an: boolean): void {
  document.body.classList.toggle('startbild', an);
}
