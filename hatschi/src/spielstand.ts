import type { Wer } from '../../gemeinsam/figuren/wer';
import { lade, sichere } from '../../gemeinsam/speicher';
import { LEVEL } from './leveldaten';
import { gesamtliste, platzFuer, trageEin, type Eintrag } from '../../gemeinsam/rangliste';

const NAME = 'hatschi';
export const PLAETZE = 5;
/** So viele Level hatte die Probe. Wer dort eine Bestleistung hat, war durch. */
const PROBELEVEL = 3;

/** Wer spielt: eine Figur fürs ganze Spiel, oder beide. Zugleich die Kennung im Spielstand. */
export type Durchgang = Wer | 'zuzweit';
export type Punkte = Partial<Record<Wer, number>>;

interface Lauf {
  /** Kennung des nächsten Levels */
  level: string;
  punkte: Punkte;
  /** Gesammelte Buchstaben von HEU */
  buchstaben?: string;
  /** Kennung des letzten geschafften Levels. Geht vor `level`, damit neue Level von selbst anschließen. */
  nach?: string;
}

/** Felder nicht umbenennen, sonst ist der Fortschritt weg. */
const stand = lade(NAME, {
  /** Je Durchgang, wo es weitergeht */
  laeufe: {} as Record<string, Lauf>,
  /** Meiste Punkte in einem Zug, je Durchgang */
  best: {} as Record<string, number>,
  /** Je Durchgang die Kennung des letzten geschafften Levels */
  geschafft: {} as Record<string, string>,
  /** Je Durchgang und Level die Bestenliste */
  listen: {} as Record<string, Record<string, Eintrag[]>>,
  /** Zuletzt eingetippte Namen */
  name: '',
  nameZuZweit: '',
  vorspann: false,
  /** Level und Anlässe, deren Hinweise schon erledigt sind */
  hinweise: [] as string[],
  /** Zu zweit: wer links sitzt */
  links: 'muffin' as string,
});

const nummer = (id: string | undefined): number => LEVEL.findIndex((l) => l.id === id);

/** Nummer des Levels, bei dem der angefangene Lauf weitergeht. 0 heißt, es gibt keinen. */
export function weiterBei(d: Durchgang): number {
  const lauf = stand.laeufe[d];
  const nr = lauf?.nach ? nummer(lauf.nach) + 1 : Math.max(0, nummer(lauf?.level));
  return nr < LEVEL.length ? nr : 0;
}

/** So viele Level sind geschafft, der Reihe nach. Auch Spielstände der Probe zählen. */
export function geschafftBis(d: Durchgang): number {
  const probe = bestleistung(d) > 0 ? PROBELEVEL : 0;
  return Math.max(nummer(stand.geschafft[d]) + 1, nummer(stand.laeufe[d]?.level), probe);
}

/** Nummer des letzten Levels, das offen steht. */
export function offenBis(d: Durchgang): number {
  return Math.min(LEVEL.length - 1, geschafftBis(d));
}

export function punkteBisher(d: Durchgang): Punkte {
  const { muffin = 0, brownie = 0 } = stand.laeufe[d]?.punkte ?? {};
  return { muffin: Number(muffin) || 0, brownie: Number(brownie) || 0 };
}

export function buchstabenBisher(d: Durchgang): string {
  return String(stand.laeufe[d]?.buchstaben ?? '');
}

/** Ein Level ist geschafft: Fortschritt, Lauf und Bestleistung merken. */
export function merkeGeschafft(d: Durchgang, level: number, punkte: Punkte, buchstaben: string): void {
  if (level + 1 > geschafftBis(d)) stand.geschafft[d] = LEVEL[level].id;
  const summe = (p: Punkte): number => (p.muffin ?? 0) + (p.brownie ?? 0);
  // Wer zwischendurch ein altes Level spielt, verliert den weiter fortgeschrittenen Lauf nicht.
  const alt = weiterBei(d);
  if (level + 1 > alt || (level + 1 === alt && summe(punkte) >= summe(punkteBisher(d)))) {
    stand.laeufe[d] = { level: LEVEL[level + 1]?.id ?? '', nach: LEVEL[level].id, punkte: { ...punkte }, buchstaben };
  }
  stand.best[d] = Math.max(bestleistung(d), summe(punkte));
  sichere(NAME, stand);
}

export function bestleistung(d: Durchgang): number {
  return Number(stand.best[d]) || 0;
}

// --- Bestenlisten --------------------------------------------------------------------

export function liste(d: Durchgang, level: string): Eintrag[] {
  return stand.listen[d]?.[level] ?? [];
}

export function gesamt(d: Durchgang): Eintrag[] {
  return gesamtliste(stand.listen[d] ?? {}, PLAETZE);
}

export function platz(d: Durchgang, level: string, punkte: number): number {
  return platzFuer(liste(d, level), punkte, PLAETZE);
}

export function merkeEintrag(d: Durchgang, level: string, eintrag: Eintrag): void {
  stand.listen[d] = { ...stand.listen[d], [level]: trageEin(liste(d, level), eintrag, PLAETZE) };
  sichere(NAME, stand);
}

/** Den eben gemachten Eintrag umbenennen. */
export function benenneUm(d: Durchgang, level: string, platz: number, name: string): void {
  const eintrag = liste(d, level)[platz - 1];
  if (eintrag) eintrag.name = name;
  sichere(NAME, stand);
}

export function letzterName(d: Durchgang): string {
  return d === 'zuzweit' ? stand.nameZuZweit : stand.name;
}

export function merkeName(d: Durchgang, name: string): void {
  stand[d === 'zuzweit' ? 'nameZuZweit' : 'name'] = name;
  sichere(NAME, stand);
}

// --- Sonstiges -----------------------------------------------------------------------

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
