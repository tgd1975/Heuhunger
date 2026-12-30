import type * as Phaser from 'phaser';
import texte from '../daten/drehen.json';
import { schirmeAb } from '../eingabe/abschirmen';
import { maleMuster, maleText } from '../schrift/textbild';
import { halteAn, lassWeiter } from './anhalten';
import './drehen.css';
import { starteVollbild, vollbildSinnvoll } from './vollbild';
import { auswahladresse } from './wege';

const HELL = '#fffadc';
const HEU = '#e0b47a';
/** Ist die kurze Seite des Bildschirms schmäler (CSS-Pixel), ist es ein Handy. Ab hier rechnet auch Android mit einem Tablet. */
const TABLET = 600;

function handy(): boolean {
  return matchMedia('(any-pointer: coarse)').matches && Math.min(screen.width, screen.height) < TABLET;
}

/** Geht nur im Vollbild und nicht am iPhone. Wo es nicht geht, bleibt das Schild. */
function sperreQuer(): void {
  const lage = screen.orientation as (ScreenOrientation & { lock?: (art: string) => Promise<void> }) | undefined;
  void lage?.lock?.('landscape').catch(() => undefined);
}

function schrift(text: string | string[], farbe: string, klasse: string): HTMLCanvasElement {
  const bild = document.createElement('canvas');
  maleText(bild, text, farbe);
  bild.className = klasse;
  return bild;
}

function baueSchild(): HTMLElement {
  const schild = document.createElement('div');
  schild.id = 'drehschild';
  schild.hidden = true;

  const text = document.createElement('div');
  text.className = 'text';
  text.setAttribute('role', 'img');
  text.setAttribute('aria-label', [texte.titel, ...texte.spruch, ...texte.sperre].join(' '));
  const bild = document.createElement('canvas');
  bild.className = 'handy';
  maleMuster(bild, texte.bild, HEU);
  // Zeile für Zeile ein eigenes Bild, damit jede für sich mittig steht.
  const zeilen = (liste: string[], klasse: string): HTMLCanvasElement[] => liste.map((z) => schrift(z, HELL, klasse));
  text.append(bild, schrift(texte.titel, HELL, 'titel'), ...zeilen(texte.spruch, 'zeile'), ...zeilen(texte.sperre, 'zeile sperre'));
  schild.append(text);

  if (vollbildSinnvoll()) {
    schild.classList.add('mitknopf');
    const knopf = document.createElement('button');
    knopf.type = 'button';
    knopf.dataset.vollbild = '';
    knopf.setAttribute('aria-label', texte.knopf);
    knopf.append(schrift(texte.knopf, HELL, 'zeile'));
    knopf.addEventListener('click', starteVollbild);
    schild.append(knopf);
  }

  const zurueck = document.createElement('a');
  zurueck.href = auswahladresse();
  zurueck.setAttribute('aria-label', 'Zur Auswahl der Spiele');
  zurueck.append(schrift(texte.zurueck, HELL, 'zeile'));
  schild.append(zurueck);
  schirmeAb(schild);
  return schild;
}

/** Am Handy wird quer gespielt: Hochkant steht das Spiel, und ein Schild liegt darüber. Tablets dürfen beides. */
export function richteDrehschildEin(spiel: Phaser.Game): void {
  if (!handy()) return;
  const schild = baueSchild();
  document.body.append(schild);

  const hochkant = matchMedia('(orientation: portrait)');
  const pruefe = (): void => {
    schild.hidden = !hochkant.matches;
    if (hochkant.matches) halteAn(spiel, 'hochkant');
    else lassWeiter(spiel, 'hochkant');
  };
  hochkant.addEventListener('change', pruefe);
  pruefe();

  document.addEventListener('fullscreenchange', () => document.fullscreenElement && sperreQuer());
  // Mit einer Tastatur am Handy soll hinter dem Schild nichts passieren. Losgelassene Tasten darf das Spiel hören.
  window.addEventListener('keydown', (e) => !schild.hidden && !document.querySelector('dialog[open]') && e.stopImmediatePropagation(), true);
}
