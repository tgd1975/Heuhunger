import { neuerStand, type Stand } from '../src/welt/stand';
import type { Paar, Wer } from '../src/welt/typen';
import { Testspieler } from './Testspieler';

/** Spielstände zum Hineinspringen: was vor einem Kapitel schon alles passiert ist. */

const VORSPIEL = ['pfiff', 'hut', 'stab-c', 'stab-d', 'stab-e', 'klangstaebe', 'heft', 'zu'];
const MERKER = ['stumm', 'aufgeteilt', 'vorzimmer-begruesst'];

const EIGENES: Record<Wer, { kapitel1: string[]; kapitel2: string[]; merker: string[]; gelernt: Paar[] }> = {
  muffin: {
    kapitel1: ['kellertuer', 'licht', 'berg', 'lade', 'stab-f', 'f-in-die-uhr'],
    kapitel2: ['stab-h', 'h-in-die-uhr'],
    merker: ['keller-begruesst', 'lade-gehoert', 'aufgeraeumt'],
    gelernt: ['auf', 'hell', 'leicht'],
  },
  brownie: {
    kapitel1: ['kaefer-auf', 'stab-g', 'g-in-die-uhr'],
    kapitel2: ['asseln', 'a-geholt', 'stab-a', 'a-in-die-uhr'],
    merker: ['muffin-gekichert', 'im-garten'],
    gelernt: ['auf', 'hell', 'leicht'],
  },
};

/** Kapitel 2 beginnt: Das erste Treffen ist vorbei, man steht in der Kellertür. */
export function vorDemAmt(saat = 1): Stand {
  const e = EIGENES.brownie;
  return {
    ...neuerStand(saat),
    raum: 'keller',
    von: 'vorzimmer',
    geloest: [...VORSPIEL, ...e.kapitel1, 'treffen-1'],
    merker: [...MERKER, ...e.merker],
    heft: { gelernt: [...e.gelernt], rueck: ['zu'], woerter: [], wirkungen: [] },
  };
}

/** Kapitel 3 beginnt: Sieben Stäbe hängen, man steht unten an der Stiege. */
export function vorDerStiege(wer: Wer, saat = 1): Stand {
  const e = EIGENES[wer];
  return {
    ...neuerStand(saat),
    raum: 'stiege',
    von: 'vorzimmer',
    geloest: [...VORSPIEL, ...e.kapitel1, 'treffen-1', ...e.kapitel2, 'treffen-2'],
    merker: [...MERKER, ...e.merker, ...(wer === 'brownie' ? ['amt-begruesst'] : [])],
    heft: { gelernt: [...e.gelernt, 'hart'], rueck: ['zu'], woerter: [], wirkungen: [] },
  };
}

/** Ein Spieler, der mit diesem Stand weitermacht, so wie nach dem Neuladen */
export function mit(wer: Wer, stand: Stand, aendern: (stand: Stand) => void = () => {}): Testspieler {
  const kopie = structuredClone(stand);
  aendern(kopie);
  const s = new Testspieler(wer, kopie.saat, kopie);
  s.fertig();
  return s;
}
