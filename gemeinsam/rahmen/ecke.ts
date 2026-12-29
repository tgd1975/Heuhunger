import type * as Phaser from 'phaser';
import { schirmeAb } from '../eingabe/abschirmen';
import { richteSpielhilfeEin } from '../hilfe/spielhilfe';
import hilfetexte from '../hilfe/texte.json';
import type { Hilfetext } from '../hilfe/typen';
import { maleMuster, maleText } from '../schrift/textbild';
import { lade, sichere } from '../speicher';
import { aktualisiereTon, richteTonEin, weckeTon } from '../ton';
import './rahmen.css';
import { baueVollbildknopf } from './vollbild';
import { auswahladresse } from './wege';

const NAME = 'muffin-und-brownie';
const stand = lade(NAME, { ton: true });
const HELL = '#fffadc';

/**
 * Knöpfe am Bildrand für die kleinen Spiele: links zurück zur Auswahl, rechts Hilfe, Ton und am Handy Vollbild.
 * Der Tonschalter gilt für alle kleinen Spiele gemeinsam. Heuhunger hat seine eigenen Knöpfe am selben Platz.
 */
export function richteEckeEin(spiel: Phaser.Game, hilfe: Hilfetext): void {
  richteTonEin(() => stand.ton);
  for (const art of ['pointerdown', 'keydown']) window.addEventListener(art, weckeTon, { once: true });

  const zurueck = baue('a', 'Zur Auswahl der Spiele', '◀ SPIELE');
  zurueck.element.id = 'zurueck';
  zurueck.element.className = 'eckknopf';
  zurueck.element.href = auswahladresse();

  const frage = baue('button', hilfetexte.knopf, '?');
  frage.element.addEventListener('click', richteSpielhilfeEin(spiel, hilfe));

  const ton = baue('button', 'Ton', '');
  const male = (): void => {
    maleText(ton.bild, stand.ton ? 'TON AN' : 'TON AUS', HELL);
    benenne(ton.element, stand.ton ? 'Ton ausschalten' : 'Ton einschalten');
  };
  ton.element.addEventListener('click', () => {
    stand.ton = !stand.ton;
    sichere(NAME, stand);
    aktualisiereTon();
    male();
  });
  male();

  const ecke = document.createElement('div');
  ecke.id = 'ecke';
  for (const k of [frage, ton]) {
    k.element.type = 'button';
    k.element.className = 'eckknopf';
    ecke.append(k.element);
  }
  const vollbild = baueVollbildknopf((bild, muster) => maleMuster(bild, muster, HELL));
  if (vollbild) {
    vollbild.className = 'eckknopf';
    ecke.prepend(vollbild);
  }
  document.body.append(zurueck.element, ecke);
}

/** Was der Knopf tut, als Tooltip und zum Vorlesen */
function benenne(element: HTMLElement, name: string): void {
  element.title = name;
  element.setAttribute('aria-label', name);
}

function baue<K extends 'a' | 'button'>(art: K, name: string, text: string): { element: HTMLElementTagNameMap[K]; bild: HTMLCanvasElement } {
  const element = document.createElement(art);
  element.tabIndex = -1;
  benenne(element, name);
  const bild = document.createElement('canvas');
  maleText(bild, text, HELL);
  element.append(bild);
  // Den Fokus nicht nehmen, sonst löst die Leertaste den Knopf aus.
  element.addEventListener('mousedown', (e) => e.preventDefault());
  schirmeAb(element);
  return { element, bild };
}
