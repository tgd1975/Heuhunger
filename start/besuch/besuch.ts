import figuren from '../../gemeinsam/daten/figuren.json';
import { posenbild } from '../../gemeinsam/figuren/posen';
import type { Wer } from '../../gemeinsam/figuren/wer';
import daten from '../besuch.json';
import './besuch.css';
import { Besucher } from './Besucher';
import type { Gelaende, Kasten } from './wege';

const { breite, hoehe } = figuren.bild;
const LAENGSTER_SCHRITT = 50;

function kasten(id: string, { left, right, top, bottom }: DOMRect): Kasten {
  return { id, links: left + scrollX, rechts: right + scrollX, oben: top + scrollY, unten: bottom + scrollY };
}

/** Kacheln, Titel und die Kante über der Fußzeile. Oben muss Platz für eine Figur sein, sonst zählt es nicht. */
function vermesse(kacheln: HTMLElement[], titel: HTMLElement, fuss: HTMLElement): Gelaende {
  const zeile = titel.getBoundingClientRect();
  const schrift = titel.querySelector('canvas')!;
  // Nicht am Canvas messen: Ältere Browser rechnen dort `zoom` nicht mit.
  const halb = (schrift.width * zeile.height) / schrift.height / 2;
  const mitte = (zeile.left + zeile.right) / 2;
  const titelkasten = kasten('titel', new DOMRect(mitte - halb, zeile.top, 2 * halb, zeile.height));
  const kaesten = [...kacheln.map((k) => kasten(k.id, k.getBoundingClientRect())), titelkasten, kasten('boden', fuss.getBoundingClientRect())];
  return { breite: document.documentElement.clientWidth, kaesten: kaesten.filter((k) => k.oben >= hoehe * daten.vergroesserung) };
}

function neuesBild(ebene: HTMLElement, wer: Wer): HTMLElement {
  const bild = document.createElement('i');
  bild.style.cssText = `width: ${breite}px; height: ${hoehe}px; margin: ${-hoehe}px 0 0 ${-breite / 2}px; background-image: url("./grafik/${wer}.png")`;
  ebene.append(bild);
  return bild;
}

/** Muffin und Brownie treiben sich auf der Seite herum. Sie sind nur Zierde: Klicks gehen durch sie hindurch. */
export function ladeEin(kacheln: HTMLElement[], titel: HTMLElement, fuss: HTMLElement): void {
  const ebene = document.createElement('div');
  ebene.id = 'besuch';
  ebene.setAttribute('aria-hidden', 'true');
  document.body.append(ebene);

  let gelaende = vermesse(kacheln, titel, fuss);
  const plaetze = kacheln.map((k) => gelaende.kaesten.find((g) => g.id === k.id)).filter((k) => k !== undefined);
  const paar = (['muffin', 'brownie'] as const).map((wer, i) => ({
    besucher: new Besucher(wer, gelaende, plaetze[i % plaetze.length], Math.random),
    bild: neuesBild(ebene, wer),
  }));

  const zeige = (): void => {
    for (const { besucher, bild } of paar) {
      const { x, y, winkel, blick, pose } = besucher.lage;
      bild.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) rotate(${winkel}deg) scale(${blick * daten.vergroesserung}, ${daten.vergroesserung})`;
      bild.style.backgroundPositionX = `${-posenbild(pose) * breite}px`;
    }
  };

  new ResizeObserver(() => {
    const neu = vermesse(kacheln, titel, fuss);
    if (JSON.stringify(neu) === JSON.stringify(gelaende)) return;
    gelaende = neu;
    for (const { besucher } of paar) besucher.versetze(neu);
    zeige();
  }).observe(document.body);

  // Wer im System „weniger Bewegung“ eingestellt hat, sieht die beiden ruhig dasitzen.
  const ruhe = matchMedia('(prefers-reduced-motion: reduce)');
  let zuletzt = 0;
  const bewege = (jetzt: number): void => {
    if (ruhe.matches) return;
    const ms = Math.min(jetzt - zuletzt, LAENGSTER_SCHRITT);
    zuletzt = jetzt;
    for (const { besucher } of paar) besucher.weiter(ms, { oben: scrollY, unten: scrollY + innerHeight });
    zeige();
    requestAnimationFrame(bewege);
  };
  const los = (): void => {
    if (ruhe.matches) for (const { besucher } of paar) besucher.versetze(gelaende);
    zeige();
    zuletzt = performance.now();
    requestAnimationFrame(bewege);
  };
  ruhe.addEventListener('change', los);
  los();
}
