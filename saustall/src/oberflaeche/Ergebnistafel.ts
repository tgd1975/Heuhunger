import type * as Phaser from 'phaser';
import { Auswahl } from '../../../gemeinsam/oberflaeche/Auswahl';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import { ANSICHT } from '../ansicht';
import { LEVEL } from '../leveldaten';
import { mit, texte } from '../texte';
import type { Wer } from '../welt/typen';
import { vorne, wochensieger, wochenstand, type Tagespunkte } from '../welt/Woche';
import { wochenmasse } from '../wochenmasse';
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
  /** Was man danach tun kann. Zurück heißt das Letzte, außer in der Woche. */
  wahl: [string, () => void][];
  /** Gegeneinander um den Wochensieg: alle Tage bis jetzt, der heutige zuletzt */
  woche?: Tagespunkte[];
}

/** Die Zeilen der Abrechnung. Das Geschluckte steht nur an Tagen, an denen der Saugroboter kommt. */
const werte = (welt: Welt, s: Seite): [string, number][] => [
  [T.eingeraeumt, s.bilanz.eingeraeumt],
  ...(welt.art === 'miteinander' ? [[T.doppelt, s.bilanz.doppelt] as [string, number]] : []),
  [T.gefressen, s.bilanz.gefressen],
  [T.unterm, s.bilanz.unterm],
  ...(welt.level.stoerer?.some((p) => p.art === 'sauger') ? [[T.geschluckt, s.bilanz.geschluckt] as [string, number]] : []),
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
export function zeigeErgebnis(szene: Phaser.Scene, a: Abschluss): { tafel: Holztafel; auswahl: Auswahl } {
  const { seiten } = a.welt;
  // Zwei Spalten gibt es nur gegeneinander.
  const zuZweit = seiten.length > 1;
  const zeilen = werte(a.welt, seiten[0]);
  const ab = zuZweit ? 39 : 30;
  const stand = a.woche && wochenstand(a.woche).tage;
  const wahlY = ab + zeilen.length * ZEILE + (!zuZweit && a.best ? 12 : 4) + (stand ? 13 : 0);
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
  if (zuZweit) seiten.forEach((s, i) => schreibe(i ? B - 16 : 16, 27, texte.figuren[s.figuren[0].wer], FARBE.tafel, i === 1));
  zeilen.forEach(([wort, zahl], i) => {
    const y = ab + i * ZEILE;
    const farbe = wort === T.punkte ? FARBE.schrift : FARBE.tafel;
    if (zuZweit) {
      schreibe(16, y, String(zahl), farbe);
      tafel.add(new Pixeltext(szene, 0, y, wort, farbe).zentriere(B / 2));
      schreibe(B - 16, y, String(werte(a.welt, seiten[1])[i][1]), farbe, true);
    } else {
      schreibe(40, y, wort, farbe);
      schreibe(B - 40, y, String(zahl), farbe, true);
    }
  });
  if (!zuZweit && a.best) tafel.schreibe(ab + zeilen.length * ZEILE, mit(T.best, a.best), FARBE.gesperrt);
  if (stand) {
    const y = ab + zeilen.length * ZEILE + 2;
    tafel.add(szene.add.graphics().fillStyle(FARBE.holzDunkel).fillRect(10, y, B - 20, 1));
    const [l, r] = seiten.map((s) => stand[s.figuren[0].wer]);
    schreibe(16, y + 4, String(l), FARBE.schrift);
    tafel.schreibe(y + 4, texte.woche.tage);
    schreibe(B - 16, y + 4, String(r), FARBE.schrift, true);
  }
  // In der Woche wirft ein Druck auf Zurück nicht gleich alles weg.
  return { tafel, auswahl: waehle(tafel, a.wahl, wahlY, a.woche ? undefined : a.wahl.at(-1)![1]) };
}

/** Die Felder unten auf einer Tafel */
function waehle(tafel: Holztafel, wahl: [string, () => void][], y: number, raus?: () => void): Auswahl {
  const felder = wahl.map(([, tue], i) => ({ x: 48, y: y + i * 13, b: tafel.b - 96, h: 12, tue }));
  const auswahl = new Auswahl(tafel, felder, raus);
  wahl.forEach(([text], i) => tafel.schreibe(felder[i].y + 1, text));
  return auswahl;
}

/** Am Ende der Woche: jeder Tag, gewonnene Tage, Punkte und wer sie holt. `sitze`: erst links, dann rechts. */
export function zeigeWochensieg(szene: Phaser.Scene, woche: Tagespunkte[], sitze: Wer[], wahl: [string, () => void][]): Auswahl {
  const { zeile, hoehe } = wochenmasse(woche.length);
  const { breite, kopf } = ANSICHT.wochentafel;
  const tafel = new Holztafel(szene, breite, hoehe);
  const stand = wochenstand(woche);
  const sieger = wochensieger(woche);
  tafel.schreibe(6, sieger ? mit(texte.woche.sieg, texte.figuren[sieger]) : texte.duell.gleich);
  const klein = !sieger ? texte.duell.gleich_text : vorne(stand.tage) ? undefined : texte.woche.punkte_entscheiden;
  if (klein) tafel.schreibe(17, klein, FARBE.tafel);
  const spalte = (i: number, y: number, text: string, farbe: number): void => {
    const t = new Pixeltext(szene, 16, y, text, farbe);
    if (i) t.setX(breite - 16 - t.breite);
    tafel.add(t);
  };
  sitze.forEach((wer, i) => spalte(i, 28, texte.figuren[wer], FARBE.tafel));
  /** Eine Zeile mit Wort in der Mitte, links und rechts je eine Zahl. Wer vorne ist, steht hell mit Stern. */
  const reihe = (y: number, wort: string, zahlen: Record<Wer, number>): void => {
    tafel.schreibe(y, wort, FARBE.tafel);
    const besser = vorne(zahlen);
    sitze.forEach((wer, i) => {
      const text = wer !== besser ? String(zahlen[wer]) : i ? `* ${zahlen[wer]}` : `${zahlen[wer]} *`;
      spalte(i, y, text, wer === besser ? FARBE.schrift : FARBE.tafel);
    });
  };
  woche.forEach((tag, i) => reihe(kopf + i * zeile, LEVEL[i].tag, tag));
  const summen = kopf + woche.length * zeile + 2;
  tafel.add(szene.add.graphics().fillStyle(FARBE.holzDunkel).fillRect(10, summen, breite - 20, 1));
  reihe(summen + 4, texte.woche.tage, stand.tage);
  reihe(summen + 14, T.punkte, stand.punkte);
  return waehle(tafel, wahl, summen + 26, undefined);
}
