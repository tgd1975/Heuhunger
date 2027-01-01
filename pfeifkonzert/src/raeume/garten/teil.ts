import T from '../../../daten/texte/garten.json';
import { sag, type Szene } from '../../welt/szene';
import type { Ziel, Zauber } from '../../welt/typen';
import type { Welt } from '../../welt/Welt';
import type { Antwort, Dingstand, Raetsel, Summquelle } from '../typen';

export { T };

/** So weit vor den Vögeln bleibt man beim Antippen stehen, damit man nicht mitten unter ihnen steht. */
export const SPATZEN_WEIT = 30;
export const SPATZ_WEIT = 14;
export const SCHLANGE_WEIT = 58;

/** Der Garten ist für beide ein anderer: je Figur eine Datei mit diesen Teilen. */
export interface Gartenteil {
  dinge(w: Welt): Record<string, Dingstand>;
  ziele(w: Welt): Ziel[];
  stupse(w: Welt, ziel: Ziel): Szene | void;
  pfeife(w: Welt, ziel: Ziel, zauber: Zauber): Antwort;
  betreten(w: Welt): Szene | void;
  schritt(w: Welt): void;
  summen(w: Welt): Summquelle[];
  raetsel: Raetsel[];
}

/** Wessen Stimme ein Gespräch gerade hat, hört man auch. */
export function* rede(w: Welt, zeilen: string[][], weiter = false): Szene {
  for (const [i, [wer, text]] of zeilen.entries()) {
    if (wer === 'kraehe' || wer === 'kleine-kraehe') w.klang('kraechzen');
    else if (wer === 'spatz' || wer === 'spatzen') w.klang('tschilpen');
    yield sag(wer, text, undefined, !weiter && i === zeilen.length - 1);
  }
}

/** Ein einzelner Spruch mit Stimme */
export function ruft(w: Welt, wer: string, text: string): void {
  if (wer === 'kraehe' || wer === 'kleine-kraehe') w.klang('kraechzen');
  else if (wer === 'spatz' || wer === 'spatzen') w.klang('tschilpen');
  w.sprich(wer, text);
}

export const boden = (w: Welt): number => w.raum.daten.boden;
/** Ein Ding aus den Raumdaten, seine Stelle */
export const x = (w: Welt, ding: string): number => w.dingDaten(ding).x;
