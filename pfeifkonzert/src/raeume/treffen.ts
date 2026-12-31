import T from '../../daten/texte/keller.json';
import { gespraech, warte, type Szene } from '../welt/szene';
import type { Welt } from '../welt/Welt';

/**
 * ANSCHLUSS FÜR DIE TREFFEN BEI DER UHR.
 * Hier endet Kapitel 1: Das F hängt, die Kennungen „stab-f“ und „f-in-die-uhr“ sind gelöst.
 * Wer das erste Treffen baut, führt es hier weiter (und bei Brownie beim Hinausgehen in den Garten).
 */
export function* nachDemF(w: Welt): Szene {
  yield warte(0.6);
  w.stelle('brownie', w.dingDaten('spalt').x + 20, 1);
  yield* gespraech(T.nach_dem_f);
  w.verstecke('brownie');
}
