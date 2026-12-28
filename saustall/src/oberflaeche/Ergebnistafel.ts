import type * as Phaser from 'phaser';
import { Auswahl } from '../../../gemeinsam/oberflaeche/Auswahl';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import { mit, texte } from '../texte';
import type { Seite } from '../welt/Seite';
import type { Welt } from '../welt/Welt';

const T = texte.ergebnis;
const B = 214;
const ZEILE = 10;

export interface Abschluss {
  welt: Welt;
  /** Allein: ob es mehr Punkte sind als je zuvor, und die alte Bestleistung */
  rekord: boolean;
  best: number;
  /** Was man danach tun kann */
  wahl: [string, () => void][];
}

const werte = (s: Seite): [string, number][] => [
  [T.eingeraeumt, s.bilanz.eingeraeumt],
  [T.gefressen, s.bilanz.gefressen],
  [T.unterm, s.bilanz.unterm],
  [T.rest, s.rest],
  [T.punkte, s.punkte],
];

function urteilszeilen({ welt, rekord, best }: Abschluss): [string, string] {
  if (welt.seiten.length > 1) {
    const { sieger } = welt;
    return sieger ? [mit(texte.duell.sieg, texte.figuren[sieger]), ' '] : [texte.duell.gleich, texte.duell.gleich_text];
  }
  const [s] = welt.seiten;
  const u = welt.urteil(s);
  if (u !== 'saustall' && rekord && best) return [texte.urteil[u], T.rekord];
  return [texte.urteil[u], u === 'blitzblank' && s.bilanz.unterm ? texte.kommentar.gestopft : texte.kommentar[u]];
}

/** Nach der Kontrolle: Urteil, Abrechnung und wie es weitergeht. */
export function zeigeErgebnis(szene: Phaser.Scene, a: Abschluss): Auswahl {
  const { seiten } = a.welt;
  const zuZweit = seiten.length > 1;
  const zeilen = werte(seiten[0]);
  const ab = zuZweit ? 39 : 30;
  const wahlY = ab + zeilen.length * ZEILE + (!zuZweit && a.best ? 12 : 4);
  const tafel = new Holztafel(szene, B, wahlY + a.wahl.length * 13 + 5);
  const [gross, klein] = urteilszeilen(a);
  tafel.schreibe(6, gross);
  tafel.schreibe(17, klein, FARBE.tafel);
  const schreibe = (x: number, y: number, text: string, farbe: number, rechts = false): void => {
    const t = new Pixeltext(szene, x, y, text, farbe);
    if (rechts) t.setX(x - t.breite);
    tafel.add(t);
  };
  // Zu zweit steht links und rechts, wer dort gesessen ist, die Wörter dazwischen.
  if (zuZweit) seiten.forEach((s, i) => schreibe(i ? B - 16 : 16, 27, texte.figuren[s.wer], FARBE.tafel, i === 1));
  zeilen.forEach(([wort, zahl], i) => {
    const y = ab + i * ZEILE;
    const farbe = wort === T.punkte ? FARBE.schrift : FARBE.tafel;
    if (zuZweit) {
      schreibe(16, y, String(zahl), farbe);
      tafel.add(new Pixeltext(szene, 0, y, wort, farbe).zentriere(B / 2));
      schreibe(B - 16, y, String(werte(seiten[1])[i][1]), farbe, true);
    } else {
      schreibe(40, y, wort, farbe);
      schreibe(B - 40, y, String(zahl), farbe, true);
    }
  });
  if (!zuZweit && a.best) tafel.schreibe(ab + zeilen.length * ZEILE, mit(T.best, a.best), FARBE.gesperrt);
  const felder = a.wahl.map(([, tue], i) => ({ x: 48, y: wahlY + i * 13, b: B - 96, h: 12, tue }));
  const auswahl = new Auswahl(tafel, felder, a.wahl.at(-1)![1]);
  a.wahl.forEach(([text], i) => tafel.schreibe(felder[i].y + 1, text));
  return auswahl;
}
