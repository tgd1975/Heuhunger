import '../seite/lesetext.css';
import './hilfe.css';
import { schirmeAb } from '../eingabe/abschirmen';
import { lausche } from './padlauscher';
import texte from './texte.json';
import type { Hilfeabschnitt, Hilfetext } from './typen';

export interface Hilfewege {
  /** Von hier zur Hauptseite, './' oder '../'. */
  wurzel: string;
  beimOeffnen?: () => void;
  beimSchliessen?: () => void;
}

function neu<K extends keyof HTMLElementTagNameMap>(art: K, text = ''): HTMLElementTagNameMap[K] {
  const element = document.createElement(art);
  element.textContent = text;
  return element;
}

function tabelle({ tasten = [], spalten }: Hilfeabschnitt): HTMLTableElement {
  const t = neu('table');
  if (spalten) {
    const zeile = t.createTHead().insertRow();
    zeile.append(...spalten.map((s) => neu('th', s)));
  }
  const rumpf = t.createTBody();
  for (const [was, ...womit] of tasten) {
    const zeile = rumpf.insertRow();
    zeile.append(neu('th', was), ...womit.map((w) => neu('td', w)));
  }
  return t;
}

function abschnitt(a: Hilfeabschnitt): HTMLElement {
  const teil = neu('section');
  teil.append(neu('h2', a.titel), ...(a.text ?? []).map((t) => neu('p', t)));
  if (a.punkte) {
    const liste = neu('ul');
    liste.append(...a.punkte.map((p) => neu('li', p)));
    teil.append(liste);
  }
  if (a.tasten) teil.append(tabelle(a));
  return teil;
}

function verweis(text: string, ziel: string, fremd = false): HTMLAnchorElement {
  const a = neu('a', text);
  a.href = ziel;
  if (fremd) {
    a.target = '_blank';
    a.rel = 'noopener';
  }
  return a;
}

/**
 * Baut die Hilfetafel und gibt zurück, womit man sie öffnet. F1 geht überall.
 * Solange sie offen ist, bekommt das Spiel keine Tasten und keine Klicks.
 */
export function richteHilfeEin(hilfe: Hilfetext, wege: Hilfewege): () => void {
  const tafel = neu('dialog');
  tafel.id = 'hilfetafel';
  tafel.className = 'lesetext';
  tafel.setAttribute('aria-label', hilfe.titel);
  const inhalt = neu('div');
  inhalt.className = 'inhalt';
  // So lässt sich mit den Pfeiltasten blättern.
  inhalt.tabIndex = 0;
  inhalt.autofocus = true;
  inhalt.append(neu('h1', hilfe.titel), neu('p', hilfe.einleitung), ...hilfe.abschnitte.map(abschnitt));
  const zu = neu('button', texte.schliessen);
  zu.type = 'button';
  const fuss = neu('footer');
  fuss.append(verweis(texte.impressum, `${wege.wurzel}impressum/`), verweis(texte.melden, texte.melden_adresse, true), zu);
  tafel.append(inhalt, fuss);
  document.body.append(tafel);
  schirmeAb(tafel);

  let lauscher: (() => void) | undefined;
  const schliesse = (): void => tafel.close();
  const oeffne = (): void => {
    if (tafel.open) return;
    wege.beimOeffnen?.();
    tafel.showModal();
    inhalt.scrollTop = 0;
    lauscher = lausche(schliesse, (weit) => inhalt.scrollBy(0, weit));
  };
  zu.addEventListener('click', schliesse);
  tafel.addEventListener('click', (e) => e.target === tafel && schliesse());
  tafel.addEventListener('close', () => {
    lauscher?.();
    wege.beimSchliessen?.();
  });
  // Beim Einfangen am Fenster, also vor dem Spiel. Losgelassene Tasten darf es hören, sonst läuft die Figur weiter.
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'F1') {
        e.preventDefault();
        if (e.repeat) return;
        if (tafel.open) schliesse();
        else oeffne();
      }
      if (e.key === 'F1' || tafel.open) e.stopImmediatePropagation();
    },
    true,
  );
  return oeffne;
}
