import type * as Phaser from 'phaser';
import { beruehrung, steuerung } from './eingabe';
import type { Feld } from './eingabe/Beruehrung';

export const BREITE = 320;
export const HOEHE = 180;
/** Unter dieser Vergrößerung (CSS-Pixel je Spielpixel) wird im Hochformat lieber der Ausschnitt schmäler. */
const LESBAR = 1.5;
const SCHMALSTE = 200;

/** Spielpixel, die Knöpfe an den Bildrändern verdecken. */
export interface Raender {
  oben: { links: number; rechts: number };
  unten: { links: number; rechts: number };
}

/** Größte Vergrößerung, bei der jeder Spielpixel ganze Bildschirmpixel belegt. */
export function vergroesserung(): number {
  const dichte = window.devicePixelRatio || 1;
  const platz = Math.min(window.innerWidth / BREITE, window.innerHeight / HOEHE);
  return Math.max(1, Math.floor(platz * dichte)) / dichte;
}

let spiel: Phaser.Game | undefined;
let schmalErlaubt = false;
let gewuenscht: Feld = 'keins';
let zustand = '';

function masse(): { breite: number; zoom: number } {
  const zoom = vergroesserung();
  if (!schmalErlaubt || zoom >= LESBAR || window.innerHeight <= window.innerWidth) return { breite: BREITE, zoom };
  const dichte = window.devicePixelRatio || 1;
  const groesser = Math.ceil(LESBAR * dichte) / dichte;
  const breite = Math.floor(window.innerWidth / groesser);
  return breite < SCHMALSTE ? { breite: BREITE, zoom } : { breite: Math.min(BREITE, breite), zoom: groesser };
}

function ordne(): void {
  if (!spiel) return;
  const { breite, zoom } = masse();
  const touch = steuerung.letztes === 'touch';
  const hochkant = window.innerHeight > window.innerWidth;
  // In Menüs tippt man direkt; nur am hochkant gehaltenen Handy ist das Bild dafür zu klein.
  const feld = !touch || (gewuenscht === 'menue' && !hochkant) ? 'keins' : gewuenscht;
  document.body.classList.toggle('touch', touch);
  document.body.classList.toggle('menueszene', !schmalErlaubt);
  document.body.classList.toggle('imspiel', gewuenscht === 'spiel');
  beruehrung.zeige(feld);
  spiel.scale.setZoom(zoom);
  if (spiel.scale.width !== breite) spiel.scale.resize(breite, HOEHE);
  spiel.scale.refresh();
  const r = spiel.canvas.getBoundingClientRect();
  document.body.style.setProperty('--spiel-unten', `${Math.round(r.bottom)}px`);
  spiel.events.emit('ansicht');
}

/** Hängt die Anzeige ans Spiel: Größe, Knöpfe und Eingabe laufen ab jetzt mit. */
export function richteAnzeigeEin(neues: Phaser.Game): void {
  spiel = neues;
  window.addEventListener('resize', ordne);
  spiel.events.on('prestep', () => {
    steuerung.lies();
    const neu = `${steuerung.letztes}/${gewuenscht}/${schmalErlaubt}`;
    if (neu !== zustand) {
      zustand = neu;
      ordne();
    }
  });
}

/** Jede Szene sagt beim Aufbau, welche Knöpfe sie braucht und ob das Bild schmäler werden darf. */
export function stelleAnsichtEin(feld: Feld, schmal = false): void {
  gewuenscht = feld;
  schmalErlaubt = schmal;
  zustand = `${steuerung.letztes}/${feld}/${schmal}`;
  ordne();
}

export function raender(): Raender {
  const leer: Raender = { oben: { links: 0, rechts: 0 }, unten: { links: 0, rechts: 0 } };
  if (!spiel) return leer;
  const bild = spiel.canvas.getBoundingClientRect();
  const zoom = spiel.scale.zoom;
  for (const g of document.querySelectorAll(steuerung.letztes === 'touch' ? '#knoepfe .gruppe' : '#menue, #ton')) {
    const r = g.getBoundingClientRect();
    if (r.width === 0 || r.top >= bild.bottom - 2 || r.left >= bild.right) continue;
    const hoehe = r.top - bild.top < bild.height / 2 ? leer.oben : leer.unten;
    if (r.left + r.width / 2 < bild.left + bild.width / 2) hoehe.links = Math.max(hoehe.links, Math.ceil((r.right - bild.left) / zoom));
    else hoehe.rechts = Math.max(hoehe.rechts, Math.ceil((bild.right - r.left) / zoom));
  }
  return leer;
}
