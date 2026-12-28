import type * as Phaser from 'phaser';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import type { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import type { Eintrag } from '../rangliste';
import { PLAETZE } from '../spielstand';
import { texte } from '../texte';

export const LISTENZEILE = 10;

/** Fünf Plätze untereinander. `neu` hebt einen frischen Eintrag hervor (ab 1). */
export function schreibeListe(tafel: Holztafel, x: number, y: number, breite: number, liste: Eintrag[], neu = 0): Phaser.GameObjects.GameObject[] {
  const { scene } = tafel;
  const teile: Phaser.GameObjects.GameObject[] = [];
  if (neu) teile.push(scene.add.graphics().fillStyle(FARBE.auswahl).fillRect(x - 3, y + (neu - 1) * LISTENZEILE - 1, breite + 6, LISTENZEILE));
  for (let i = 0; i < PLAETZE; i++) {
    const e = liste[i];
    const zeile = y + i * LISTENZEILE;
    teile.push(new Pixeltext(scene, x, zeile, `${i + 1}. ${e?.name ?? '-'}`, e ? FARBE.schrift : FARBE.gesperrt));
    if (!e) continue;
    const punkte = new Pixeltext(scene, 0, zeile, String(e.punkte), FARBE.schrift);
    teile.push(punkte.setX(x + breite - punkte.breite));
  }
  if (!liste.length) teile.push(new Pixeltext(scene, 0, y + 2 * LISTENZEILE, texte.listen.leer, FARBE.tafel).zentriere(x + breite / 2));
  tafel.add(teile);
  return teile;
}
