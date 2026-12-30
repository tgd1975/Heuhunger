import { richteHilfeEin } from '../gemeinsam/hilfe/hilfe';
import { baueVollbildknopf } from '../gemeinsam/rahmen/vollbild';
import { maleMuster, maleText } from '../gemeinsam/schrift/textbild';
import { ladeEin } from './besuch/besuch';
import hilfe from './hilfe.json';
import spiele from './spiele.json';

const auswahl = document.getElementById('auswahl')!;

function schrift(text: string, farbe: string, klasse: string): HTMLCanvasElement {
  const bild = document.createElement('canvas');
  maleText(bild, text, farbe);
  bild.className = klasse;
  return bild;
}

const titel = document.createElement('h1');
titel.setAttribute('aria-label', 'Muffin und Brownie');
titel.append(schrift('MUFFIN UND BROWNIE', '#fffadc', 'titel'));

const frage = document.getElementById('hilfe') as HTMLButtonElement;
frage.append(schrift('?', '#fffadc', 'frage'));
frage.addEventListener('click', richteHilfeEin(hilfe, { wurzel: './' }));

const vollbild = baueVollbildknopf((bild, muster) => maleMuster(bild, muster, '#fffadc'));
if (vollbild) {
  vollbild.id = 'vollbild';
  frage.after(vollbild);
}

const kacheln = spiele.map((s) => {
  const kachel = document.createElement('a');
  kachel.id = s.id;
  kachel.href = `./${s.id}/`;
  kachel.setAttribute('aria-label', `${s.titel}: ${s.text.join(' ')}`);
  const bild = document.createElement('span');
  bild.className = 'bild';
  bild.style.backgroundImage = `url("./grafik/auswahl-${s.id}.png")`;
  kachel.append(bild, schrift(s.titel, '#4a2e1c', 'name'), ...s.text.map((zeile) => schrift(zeile, '#6a4426', 'text')));
  return kachel;
});
auswahl.append(titel, ...kacheln);
ladeEin(kacheln, titel, document.getElementById('fuss')!);

/** Wer aus einem Spiel kommt, findet dessen Kachel ausgesucht vor. Enter geht wieder hinein. */
function sucheAus(): void {
  kacheln.find((k) => k.id === location.hash.slice(1))?.focus();
}
sucheAus();
window.addEventListener('pageshow', sucheAus);

/** Pfeiltasten: links und rechts zur nächsten, hoch und runter eine Zeile weiter. */
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
  const spalten = kacheln.filter((k) => k.offsetTop === kacheln[0].offsetTop).length;
  const schritt = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -spalten, ArrowDown: spalten }[e.key];
  if (!schritt) return;
  const jetzt = kacheln.indexOf(document.activeElement as HTMLAnchorElement);
  const ziel = jetzt < 0 ? kacheln[0] : kacheln[jetzt + schritt];
  if (!ziel) return;
  e.preventDefault();
  ziel.focus();
});
