import { maleText } from '../schrift/textbild';
import { lade, sichere } from '../speicher';
import { aktualisiereTon, richteTonEin, weckeTon } from '../ton';
import './rahmen.css';

const NAME = 'muffin-und-brownie';
const stand = lade(NAME, { ton: true });
const HELL = '#fffadc';

/**
 * Knöpfe am Bildrand für die kleinen Spiele: zurück zur Auswahl und Ton.
 * Der Tonschalter gilt für alle kleinen Spiele gemeinsam. Heuhunger hat seinen eigenen.
 */
export function richteEckeEin(): void {
  richteTonEin(() => stand.ton);
  for (const art of ['pointerdown', 'keydown']) window.addEventListener(art, weckeTon, { once: true });
  const ecke = document.createElement('div');
  ecke.id = 'ecke';
  const zurueck = knopf('Zur Auswahl', () => (location.href = '../'));
  maleText(zurueck.bild, 'SPIELE', HELL);
  const ton = knopf('Ton', () => {
    stand.ton = !stand.ton;
    sichere(NAME, stand);
    aktualisiereTon();
    male();
  });
  const male = (): void => maleText(ton.bild, stand.ton ? 'TON AN' : 'TON AUS', HELL);
  male();
  ecke.append(zurueck.element, ton.element);
  document.body.append(ecke);
}

function knopf(name: string, tue: () => void): { element: HTMLButtonElement; bild: HTMLCanvasElement } {
  const element = document.createElement('button');
  element.type = 'button';
  element.tabIndex = -1;
  element.setAttribute('aria-label', name);
  const bild = document.createElement('canvas');
  element.append(bild);
  // Den Fokus nicht nehmen, sonst löst die Leertaste den Knopf aus.
  element.addEventListener('mousedown', (e) => e.preventDefault());
  element.addEventListener('click', tue);
  return { element, bild };
}
