import daten from '../../daten/raeume/garten.json';
import T from '../../daten/texte/garten.json';
import type { Welt } from '../welt/Welt';
import { brownie, festOben, schwerOben, selbstZuerst, vonOben } from './garten/brownie';
import { grenzen, hoehe, muffin } from './garten/muffin';
import type { Gartenteil } from './garten/teil';
import type { Raum } from './typen';

/** Der Garten: Brownie holt hier in Kapitel 1 das G, Muffin in Kapitel 2 das H. */

const teil = (w: Welt): Gartenteil => (w.wer === 'muffin' ? muffin : brownie);

export const garten: Raum = {
  id: 'garten',
  name: T.name,
  daten,

  musik: () => 'garten',
  grenzen: (w) => (w.wer === 'muffin' ? grenzen(w) : festOben(w)) ?? [20, daten.breite - 12],
  hoehe: (w, x) => (w.wer === 'muffin' ? hoehe(w, x) : daten.boden),

  anDerGrenze(w, seite) {
    const oben = w.wer === 'brownie' ? vonOben(w) : undefined;
    if (oben) return oben;
    if (seite === 1 && w.wer === 'muffin' && w.fuss('muffin') < daten.boden) return w.sprich('muffin', T.oben_ende);
    // Ganz oben auf den Flocken ist rechts nichts mehr, erst unten geht es ins Haus.
    if (seite === 1 && w.x > daten.dinge.spalt.x) w.wechsle('vorzimmer');
  },

  ankunft: (w) => w.dingDaten('spalt').x - 10,

  dinge(w) {
    // Jede Flocke hat ihren Platz, ein paar glitzern.
    return { schnee: Math.floor(w.t / 50) % 2 ? 'steht2' : 'steht1', ...teil(w).dinge(w) };
  },

  ziele: (w) => teil(w).ziele(w),
  stupse: (w, ziel) => teil(w).stupse(w, ziel),
  pfeife: (w, ziel, zauber) => teil(w).pfeife(w, ziel, zauber),
  betreten: (w) => teil(w).betreten(w),
  schritt: (w) => teil(w).schritt(w),
  summen: (w) => teil(w).summen(w),

  vorab(w, ruf) {
    if (w.wer !== 'brownie' || ruf.art !== 'zauber' || ruf.zauber !== 'schwer') return false;
    return schwerOben(w) ?? false;
  },

  selbstZuerst: (w) => w.wer === 'brownie' && selbstZuerst(w),

  sprecher(w, wer) {
    const orte: Record<string, [string, number, number]> = {
      kraehe: ['kraehe3', -12, 40],
      'kleine-kraehe': ['kraehe1', -10, 32],
      spatz: ['spatz', 0, 18],
      spatzen: ['spatzen', 0, 24],
      // Ein Stück nach links, sonst sitzt die Blase auf dem Pausenknopf.
      bilch: ['luke', -18, 24],
    };
    const ort = orte[wer];
    if (!ort) return undefined;
    const d = w.ding(ort[0]) ?? w.dingDaten(ort[0]);
    return { x: d.x + ort[1], y: d.y - ort[2] };
  },

  raetsel: [...brownie.raetsel, ...muffin.raetsel],
};
