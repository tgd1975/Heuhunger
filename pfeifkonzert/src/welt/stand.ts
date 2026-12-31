import type { Paar, Wort, Zauber } from './typen';

/** Was im Pfeifheft steht */
export interface Heft {
  /** Melodien, die man kennt */
  gelernt: Paar[];
  /** Rückseiten, die man selbst gepfiffen hat */
  rueck: Zauber[];
  woerter: Wort[];
  /** Was schon gewirkt hat: Dazu steht ein Bild im Heft. */
  wirkungen: Zauber[];
}

/** Der Spielstand einer Figur. Daraus allein baut sich jeder Raum auf. Felder nicht umbenennen. */
export interface Stand {
  saat: number;
  raum: string;
  /** Woher man in den Raum gekommen ist */
  von: string;
  /** Kennungen der gelösten Rätsel und eingesammelten Klangstäbe */
  geloest: string[];
  /** Was sich auch wieder ändern kann: Tür offen, Licht an */
  merker: string[];
  heft: Heft;
}

export function neuerStand(saat: number): Stand {
  return { saat, raum: 'kueche', von: '', geloest: [], merker: [], heft: { gelernt: [], rueck: [], woerter: [], wirkungen: [] } };
}

const texte = (wert: unknown): string[] => (Array.isArray(wert) ? wert.filter((w): w is string => typeof w === 'string') : []);

/** Macht aus etwas Gespeichertem wieder einen Stand. Was nicht passt, fällt weg; ohne Saat gibt es keinen. */
export function liesStand(wert: unknown): Stand | undefined {
  if (typeof wert !== 'object' || wert === null) return undefined;
  const alt = wert as Record<string, unknown>;
  if (typeof alt.saat !== 'number' || typeof alt.raum !== 'string') return undefined;
  const heft = (typeof alt.heft === 'object' && alt.heft !== null ? alt.heft : {}) as Record<string, unknown>;
  return {
    saat: alt.saat,
    raum: alt.raum,
    von: typeof alt.von === 'string' ? alt.von : '',
    geloest: texte(alt.geloest),
    merker: texte(alt.merker),
    heft: {
      gelernt: texte(heft.gelernt) as Paar[],
      rueck: texte(heft.rueck) as Zauber[],
      woerter: texte(heft.woerter) as Wort[],
      wirkungen: texte(heft.wirkungen) as Zauber[],
    },
  };
}
