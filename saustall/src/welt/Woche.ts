import type { Wer } from './typen';
import type { Welt } from './Welt';

/** Was beide an einem Tag gegeneinander geschafft haben */
export type Tagespunkte = Record<Wer, number>;

export interface Wochenstand {
  /** Gewonnene Tage */
  tage: Record<Wer, number>;
  /** Punkte aller Tage zusammen */
  punkte: Record<Wer, number>;
}

/** Wer von beiden mehr hat. Bei Gleichstand niemand. */
export function vorne({ muffin, brownie }: Record<Wer, number>): Wer | undefined {
  if (muffin === brownie) return undefined;
  return muffin > brownie ? 'muffin' : 'brownie';
}

/** Die Punkte eines Tags, wie ihn die Welt am Ende stehen hat */
export function tagespunkte(welt: Welt): Tagespunkte {
  const punkte = { muffin: 0, brownie: 0 };
  for (const s of welt.seiten) punkte[s.figuren[0].wer] = s.punkte;
  return punkte;
}

/** Ein unentschiedener Tag zählt für niemanden. */
export function wochenstand(woche: Tagespunkte[]): Wochenstand {
  const stand = { tage: { muffin: 0, brownie: 0 }, punkte: { muffin: 0, brownie: 0 } };
  for (const tag of woche) {
    const sieger = vorne(tag);
    if (sieger) stand.tage[sieger]++;
    stand.punkte.muffin += tag.muffin;
    stand.punkte.brownie += tag.brownie;
  }
  return stand;
}

/** Mehr gewonnene Tage, bei gleich vielen mehr Punkte in der Woche, sonst niemand. */
export function wochensieger(woche: Tagespunkte[]): Wer | undefined {
  const { tage, punkte } = wochenstand(woche);
  return vorne(tage) ?? vorne(punkte);
}
