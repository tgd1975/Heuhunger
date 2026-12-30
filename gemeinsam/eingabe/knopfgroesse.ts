import { BREITE } from '../rahmen/spiel';
import { fenstermasse } from '../rahmen/zoom';

const ABSTAND = 6;
const HOECHSTENS = 88;
const MINDESTENS = 44;
/** So viel Höhe brauchen zwei Reihen Knöpfe und der Pauseknopf unter dem Bild. */
const FELDHOEHE = 2 * HOECHSTENS + 90;

const PAUSE = 48;

const klemme = (wert: number): number => Math.max(MINDESTENS, Math.min(HOECHSTENS, wert));

/**
 * Hochkant und am Tablet liegen die Knöpfe unter dem Bild, quer am Handy links und rechts davon.
 * `ueberragt`: So viele Spielpixel dürfen sie dort über das Bild ragen.
 */
export function richteKnopfgroesseEin(ueberragt: number): void {
  const passe = (): void => {
    const bild = document.querySelector('#spiel canvas')?.getBoundingClientRect();
    if (!bild) return;
    const { breit, hoch } = fenstermasse();
    const seite = (breit - bild.width) / 2;
    const frei = hoch - bild.height;
    const drunter = frei > 150;
    const wand = (bild.width / BREITE) * ueberragt;
    const quer = drunter ? klemme(Math.min((frei - 3 * ABSTAND) / 2, breit / 4 - 2 * ABSTAND)) : klemme((seite + wand - 2 * ABSTAND) / 2);
    const oben = drunter ? Math.max(0, (frei - FELDHOEHE) / 2) : 0;
    const pauseOben = drunter && seite < PAUSE + 4 ? oben + bild.height + 10 : 4;
    // Ist unter dem Bild zu wenig Höhe, rückt der Pauseknopf neben die Knöpfe zum Springen statt darauf.
    const eng = drunter && pauseOben > 4 && pauseOben + PAUSE + ABSTAND > hoch - 2 * quer - 3 * ABSTAND;
    const werte = {
      '--knopf': quer,
      // Im schmalen Rand werden die Knöpfe höher statt breiter.
      '--knopf-hoch': drunter ? quer : klemme(hoch * 0.22),
      '--knopf-paar': klemme(Math.min(breit / 8 - 1.5 * ABSTAND, (frei - 3 * ABSTAND) / 1.7)),
      '--bild-oben': oben,
      '--pause-oben': pauseOben,
      '--pause-rechts': eng ? 2 * quer + 3 * ABSTAND : 4,
    };
    for (const [name, px] of Object.entries(werte)) document.documentElement.style.setProperty(name, `${px}px`);
  };
  window.addEventListener('resize', () => window.setTimeout(passe));
  window.setTimeout(passe);
}
