import figuren from '../gemeinsam/daten/figuren.json';
import { posenbild, type Pose } from '../gemeinsam/figuren/posen';
import { maleText } from '../gemeinsam/schrift/textbild';
import spiele from './spiele.json';

const { breite, hoehe } = figuren.bild;
const auswahl = document.getElementById('auswahl')!;

function schrift(text: string | string[], farbe: string, klasse: string): HTMLCanvasElement {
  const bild = document.createElement('canvas');
  maleText(bild, text, farbe);
  bild.className = klasse;
  return bild;
}

/** Ein Bild aus dem Posenbogen der Figur. */
function figur(wer: string, pose: Pose): HTMLCanvasElement {
  const bild = document.createElement('canvas');
  bild.width = breite;
  bild.height = hoehe;
  bild.className = 'figur';
  const bogen = new Image();
  bogen.onload = () => {
    const nr = posenbild(pose);
    const spalten = Math.floor(bogen.width / breite);
    bild.getContext('2d')?.drawImage(bogen, (nr % spalten) * breite, Math.floor(nr / spalten) * hoehe, breite, hoehe, 0, 0, breite, hoehe);
  };
  bogen.src = `./grafik/${wer}.png`;
  return bild;
}

const titel = document.createElement('h1');
titel.setAttribute('aria-label', 'Muffin und Brownie');
titel.append(schrift('MUFFIN UND BROWNIE', '#fffadc', 'titel'));
auswahl.append(titel);

for (const s of spiele) {
  const karte = document.createElement('a');
  karte.href = `./${s.id}/`;
  karte.setAttribute('aria-label', s.titel);
  karte.append(figur(s.bild, s.pose as Pose), schrift(s.titel, '#4a2e1c', 'name'), schrift(s.text, '#785436', 'text'));
  auswahl.append(karte);
}
