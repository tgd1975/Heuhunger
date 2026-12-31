import ALLGEMEIN from '../../daten/texte/allgemein.json';
import { reihum } from '../raeume/helfer';
import type { Ruf, Zauber, Ziel } from './typen';
import type { Welt } from './Welt';

/** Antworten, die überall gelten, wo ein Raum selber nichts weiß. So kommt auf keine Melodie Stille. */
const SELTEN: Zauber[] = ['hart', 'weich', 'laut', 'leise'];

export function ueberall(w: Welt, ziel: Ziel | undefined, zauber: Zauber | 'schon'): void {
  const t = ALLGEMEIN.ueberall[w.wer];
  const sag = (liste: string[], schluessel: string) => w.sprich(w.wer, reihum(w, `ueberall.${schluessel}`, liste));
  if (zauber === 'schon') return sag(t.schon, 'schon');
  if (ziel?.id === 'begleiter') return w.sprich(w.andere, ALLGEMEIN.ueberall.andere[w.wer]);
  if (SELTEN.includes(zauber)) return sag(t.selten, 'selten');
  if (ziel?.art === 'jemand' || ziel?.art === 'selbst') return sag(t.jemand, 'jemand');
  if (ziel?.art === 'stab') return sag(t.stab, 'stab');
  sag(t.ding, 'ding');
}

/** Schief, die Wörter am falschen Ort, die Späße und das K */
export function ueberallBeiRuf(w: Welt, ruf: Ruf | 'k'): void {
  const t = ALLGEMEIN.ueberall[w.wer];
  if (ruf === 'k') return w.sprich(w.wer, t.k[0]);
  if (ruf.art === 'wort') return w.sprich(w.wer, t.wort[0]);
  if (ruf.art === 'jux') return w.sprich(w.wer, t[ruf.jux][0]);
  w.sprich(w.wer, reihum(w, 'ueberall.schief', t.schief));
}
