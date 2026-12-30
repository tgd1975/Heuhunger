import texte from '../daten/vollbild.json';
import { schirmeAb } from '../eingabe/abschirmen';
import { lade, sichere } from '../speicher';

const NAME = 'muffin-und-brownie-vollbild';
/** So lange nach dem Ende des Vollbilds gilt es als gewollt (ms). Beim Wechsel zur nächsten Seite ist die alte vorher weg. */
const GEWOLLT = 400;
/** Dort hat der Fingertipp schon einen eigenen Zweck. */
const VERGEBEN = 'a, [data-vollbild]';

const an = (): boolean => !!document.fullscreenElement;

/** Am Computer geht F11. Vom Startbildschirm aus geöffnet, ist die Adresszeile ohnehin weg, und am iPhone kann es der Browser nicht. */
export function vollbildSinnvoll(): boolean {
  if (!document.fullscreenEnabled || !matchMedia('(any-pointer: coarse)').matches) return false;
  return !['fullscreen', 'standalone'].some((art) => matchMedia(`(display-mode: ${art})`).matches);
}

const stand = lade(NAME, { an: false });
function merke(wert: boolean): void {
  stand.an = wert;
  sichere(NAME, stand);
}

const starte = (): void => void document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => undefined);

/** Schaltet ein und merkt es sich für die nächsten Seiten. Geht nur nach einem Fingertipp. */
export function starteVollbild(): void {
  merke(true);
  starte();
}

/**
 * Knopf, der die Adresszeile verschwinden lässt. `male` zeichnet ihn, sooft sich etwas ändert. Ohne Nutzen gibt es keinen.
 * Der Browser beendet das Vollbild mit jeder neuen Seite und lässt es nur nach einem Fingertipp zu.
 * Darum merkt sich der Knopf den Wunsch, und auf der nächsten Seite schaltet es der erste Tipp wieder ein.
 */
export function baueVollbildknopf(male: (bild: HTMLCanvasElement, muster: string[]) => void): HTMLButtonElement | undefined {
  if (!vollbildSinnvoll()) return undefined;
  const knopf = document.createElement('button');
  knopf.type = 'button';
  knopf.tabIndex = -1;
  knopf.dataset.vollbild = '';
  const bild = document.createElement('canvas');
  knopf.append(bild);
  const zeige = (): void => {
    const art = an() ? 'aus' : 'ein';
    male(bild, texte.bilder[art]);
    knopf.title = texte[art];
    knopf.setAttribute('aria-label', texte[art]);
  };
  zeige();
  // Den Fokus nicht nehmen, sonst löst die Leertaste den Knopf aus.
  knopf.addEventListener('mousedown', (e) => e.preventDefault());
  schirmeAb(knopf);
  knopf.addEventListener('click', () => {
    if (!an()) return starteVollbild();
    merke(false);
    void document.exitFullscreen();
  });

  let ende: ReturnType<typeof setTimeout> | undefined;
  document.addEventListener('fullscreenchange', () => {
    zeige();
    clearTimeout(ende);
    // Mit der Zurück-Geste beendet. Wer nur kurz woanders hinschaut, bekommt es beim nächsten Tipp wieder.
    if (!an()) ende = setTimeout(() => document.visibilityState === 'visible' && merke(false), GEWOLLT);
  });
  window.addEventListener('pagehide', () => clearTimeout(ende));
  window.addEventListener(
    'pointerup',
    (e) => {
      if (stand.an && !an() && !(e.target as Element).closest(VERGEBEN)) starte();
    },
    true,
  );
  return knopf;
}
