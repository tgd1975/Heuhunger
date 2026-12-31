import type * as Phaser from 'phaser';
import { Auswahl } from '../../../gemeinsam/oberflaeche/Auswahl';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import ALLGEMEIN from '../../daten/texte/allgemein.json';

const B = 208;

export interface Frage {
  auswahl: Auswahl;
  tafel: Holztafel;
}

/** Fragt einmal nach, vorgewählt ist NEIN. */
export function frage(szene: Phaser.Scene, zeilen: string[], ja: string, tue: { ja: () => void; nein: () => void }): Frage {
  const unten = 10 + zeilen.length * 11 + 4;
  const tafel = new Holztafel(szene, B, unten + 22);
  tafel.setDepth(950);
  zeilen.forEach((zeile, i) => tafel.schreibe(8 + i * 11, zeile, FARBE.tafel));
  // Was hinter der Frage liegt, bekommt weder Klick noch Finger ab.
  const { width, height } = szene.scale;
  const sperre = szene.add.zone(0, 0, width, height).setOrigin(0).setScrollFactor(0).setDepth(940).setInteractive();
  const schliesse = (was: () => void) => (): void => {
    sperre.destroy();
    tafel.destroy();
    was();
  };
  const felder = [
    { x: 14, y: unten, b: 70, h: 15, tue: schliesse(tue.nein) },
    { x: 94, y: unten, b: 100, h: 15, tue: schliesse(tue.ja) },
  ];
  const auswahl = new Auswahl(tafel, felder, felder[0].tue, 0, { nachbar: (nr, r) => (r === 'links' ? 0 : r === 'rechts' ? 1 : nr) });
  tafel.schreibe(unten + 4, ALLGEMEIN.menue.frage.nein).zentriere(49);
  tafel.schreibe(unten + 4, ja).zentriere(144);
  return { auswahl, tafel };
}
