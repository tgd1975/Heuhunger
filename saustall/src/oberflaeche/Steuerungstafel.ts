import type * as Phaser from 'phaser';
import type { Geraet } from '../../../gemeinsam/eingabe/Quelle';
import { Auswahl } from '../../../gemeinsam/oberflaeche/Auswahl';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import { ANSICHT } from '../ansicht';
import knoepfe from '../../daten/knoepfe.json';
import { steuerungszeilen, type Zeile } from '../steuerungstext';
import { texte } from '../texte';
import type { Spielart, Wer } from '../welt/typen';

const { breite: B, zeile: H, bildX, textX, spalten } = ANSICHT.steuerungstafel;
/** Dieselben Zeichen wie auf den Knöpfen am Bildschirm */
const BILDER: Record<Zeile['tat'], string[][]> = {
  laufen: [knoepfe.bilder.links, knoepfe.bilder.rechts],
  springen: [knoepfe.bilder.sprung],
  tun: [knoepfe.bilder.tun],
  heben: [knoepfe.bilder.ducken],
};

/** Vor dem ersten Tag: welche Taste was macht und wozu. */
export function zeigeSteuerung(szene: Phaser.Scene, wer: Wer[], art: Spielart, geraet: Geraet, los: () => void): Auswahl {
  const zeilen = steuerungszeilen(wer, geraet, art);
  const zweiSpalten = zeilen[0].tasten.length > 1;
  const ab = zweiSpalten ? 30 : 20;
  const merke = art === 'miteinander' ? texte.steuerung.miteinander.merke : undefined;
  const knopfY = ab + zeilen.length * H + (merke ? 12 : 1);
  const tafel = new Holztafel(szene, B, knopfY + 18);
  const schreibe = (x: number, y: number, text: string, farbe: number): void => void tafel.add(new Pixeltext(szene, x, y, text, farbe));
  tafel.schreibe(6, texte.steuerung.titel, FARBE.tafel);
  if (zweiSpalten) wer.forEach((w, i) => schreibe(spalten[i], 18, texte.figuren[w], FARBE.tafel));
  const bild = szene.add.graphics().fillStyle(FARBE.schrift);
  tafel.add(bild);
  zeilen.forEach((z, i) => {
    const y = ab + i * H;
    const muster = BILDER[z.tat];
    muster.forEach((m, n) =>
      m.forEach((reihe, dy) => [...reihe].forEach((c, dx) => c === '#' && bild.fillRect(bildX + (muster.length > 1 ? n * 12 : 6) + dx, y + 3 + dy, 1, 1))),
    );
    schreibe(textX, y, z.name, FARBE.schrift);
    z.tasten.forEach((t, n) => schreibe(spalten[n], y, t, FARBE.schrift));
    schreibe(textX, y + 10, z.wozu, FARBE.tafel);
  });
  if (merke) tafel.schreibe(ab + zeilen.length * H + 1, merke, FARBE.schrift);
  const weg = (): void => {
    tafel.destroy();
    los();
  };
  const auswahl = new Auswahl(tafel, [{ x: B / 2 - 50, y: knopfY, b: 100, h: 13, tue: weg }], weg);
  tafel.schreibe(knopfY + 2, texte.steuerung.los);
  return auswahl;
}
