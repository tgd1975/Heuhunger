import type { Wer } from '../../gemeinsam/figuren/wer';
import { lade, sichere } from '../../gemeinsam/speicher';
import { LEVEL } from './leveldaten';

const NAME = 'hatschi';

/** Wer spielt: eine Figur fürs ganze Spiel, oder beide. Zugleich die Kennung im Spielstand. */
export type Durchgang = Wer | 'zuzweit';
export type Punkte = Partial<Record<Wer, number>>;

interface Lauf {
  /** Kennung des nächsten Levels */
  level: string;
  punkte: Punkte;
}

/** Felder nicht umbenennen, sonst ist der Fortschritt weg. */
const stand = lade(NAME, {
  /** Je Durchgang, wo es weitergeht */
  laeufe: {} as Record<string, Lauf>,
  /** Meiste Punkte je Durchgang */
  best: {} as Record<string, number>,
  vorspann: false,
  /** Level, deren Hinweise schon erledigt sind */
  hinweise: [] as string[],
  /** Zu zweit: wer links sitzt */
  links: 'muffin' as string,
});

/** Nummer des Levels, bei dem es weitergeht. 0 heißt von vorn. */
export function weiterBei(d: Durchgang): number {
  return Math.max(0, LEVEL.findIndex((l) => l.id === stand.laeufe[d]?.level));
}

export function punkteBisher(d: Durchgang): Punkte {
  const { muffin = 0, brownie = 0 } = stand.laeufe[d]?.punkte ?? {};
  return { muffin: Number(muffin) || 0, brownie: Number(brownie) || 0 };
}

export function merkeLauf(d: Durchgang, level: number, punkte: Punkte): void {
  stand.laeufe[d] = { level: LEVEL[level].id, punkte: { ...punkte } };
  sichere(NAME, stand);
}

export function bestleistung(d: Durchgang): number {
  return Number(stand.best[d]) || 0;
}

/** Durchgespielt: Der Lauf ist zu Ende. Liefert, ob es eine neue Bestleistung ist. */
export function beendeLauf(d: Durchgang, summe: number): boolean {
  const rekord = summe > bestleistung(d);
  if (rekord) stand.best[d] = summe;
  delete stand.laeufe[d];
  sichere(NAME, stand);
  return rekord;
}

export function vorspannGesehen(): boolean {
  return stand.vorspann;
}

export function merkeVorspann(): void {
  stand.vorspann = true;
  sichere(NAME, stand);
}

export function hinweisErledigt(id: string): boolean {
  return stand.hinweise.includes(id);
}

export function merkeHinweis(id: string): void {
  if (hinweisErledigt(id)) return;
  stand.hinweise.push(id);
  sichere(NAME, stand);
}

/** Zu zweit: erst wer links sitzt, dann wer rechts. */
export function sitzordnung(): [Wer, Wer] {
  return stand.links === 'brownie' ? ['brownie', 'muffin'] : ['muffin', 'brownie'];
}

export function tauscheSeiten(): void {
  stand.links = sitzordnung()[1];
  sichere(NAME, stand);
}
