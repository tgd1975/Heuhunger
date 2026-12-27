import garten from '../daten/garten.json';
import { reihenfolge } from './leveldaten';

export interface Eintrag {
  name: string;
  punkte: number;
}

export interface Auszeichnungen {
  leckerli: boolean;
  teller: boolean;
  unerwischt: boolean;
}

interface Stand {
  ton: boolean;
  getroffen: boolean;
  rekorde: Record<string, Eintrag[]>;
  /** Geschaffte Level der Geschichte. */
  geschafft: string[];
  auszeichnungen: Record<string, Auszeichnungen>;
  /** Je Level die Nummern der schon gefundenen Leckerli, damit keines doppelt zählt. */
  gefunden: Record<string, number[]>;
  /** Zuletzt eingetragener Name für die Bestenliste. */
  name: string;
}

/** Vorschau und Release liegen auf derselben Adresse, sollen sich den Spielstand aber nicht teilen. */
const SCHLUESSEL = location.pathname.includes('/vorschau/') ? 'heuhunger-vorschau' : 'heuhunger';
export const KEINE: Auszeichnungen = { leckerli: false, teller: false, unerwischt: false };

function leer(): Stand {
  return { ton: true, getroffen: false, rekorde: {}, geschafft: [], auszeichnungen: {}, gefunden: {}, name: '' };
}

/** Übernimmt aus alten oder beschädigten Ständen nur, was zur heutigen Form passt. */
function lade(): Stand {
  const neu = leer();
  try {
    const alt: unknown = JSON.parse(localStorage.getItem(SCHLUESSEL) ?? '{}');
    if (typeof alt !== 'object' || alt === null) return neu;
    for (const [name, wert] of Object.entries(alt)) {
      const vorlage = (neu as unknown as Record<string, unknown>)[name];
      if (wert === null || typeof wert !== typeof vorlage || Array.isArray(wert) !== Array.isArray(vorlage)) continue;
      (neu as unknown as Record<string, unknown>)[name] = wert;
    }
  } catch {
    // Unlesbar oder gesperrt: neu anfangen.
  }
  return neu;
}

export const stand = lade();

/** Nur für die Entwicklung: ?frei=1 */
let allesFrei = false;
export function gibAllesFrei(): void {
  allesFrei = true;
}

export function sichere(): void {
  try {
    localStorage.setItem(SCHLUESSEL, JSON.stringify(stand));
  } catch {
    // Privater Modus oder voller Speicher: Das Spiel läuft ohne Speichern weiter.
  }
}

// --- Fortschritt ---------------------------------------------------------------

export function leckerliGesamt(): number {
  return Object.values(stand.gefunden).reduce((n, liste) => n + liste.length, 0);
}

export function istLevelFrei(id: string): boolean {
  if (allesFrei) return true;
  const beet = garten.level.find((l) => l.id === id);
  if (beet) return leckerliGesamt() >= beet.leckerli;
  const platz = reihenfolge.geschichte.indexOf(id);
  return platz === 0 || stand.geschafft.includes(id) || stand.geschafft.includes(reihenfolge.geschichte[platz - 1]);
}

export function istGartenFrei(): boolean {
  return istLevelFrei(garten.level[0].id);
}

/** Merkt ein geschafftes Level. Auszeichnungen gehen nicht mehr verloren. */
export function merkeLevel(id: string, neu: Auszeichnungen, leckerli: number[]): void {
  if (!stand.geschafft.includes(id)) stand.geschafft.push(id);
  const alt = stand.auszeichnungen[id] ?? KEINE;
  stand.auszeichnungen[id] = {
    leckerli: alt.leckerli || neu.leckerli,
    teller: alt.teller || neu.teller,
    unerwischt: alt.unerwischt || neu.unerwischt,
  };
  stand.gefunden[id] = [...new Set([...(stand.gefunden[id] ?? []), ...leckerli])];
  sichere();
}

// --- Rekorde -------------------------------------------------------------------

export function rekorde(level: string): Eintrag[] {
  return stand.rekorde[level] ?? [];
}

/** Welchen Platz diese Punkte bekämen, 0 wenn keinen. */
export function rekordPlatz(level: string, punkte: number): number {
  if (punkte <= 0) return 0;
  const platz = rekorde(level).filter((e) => e.punkte >= punkte).length + 1;
  return platz <= garten.plaetze ? platz : 0;
}

/** Trägt ein Ergebnis ein und liefert den Platz (ab 1) oder 0, wenn es nicht reicht. */
export function trageRekordEin(level: string, eintrag: Eintrag): number {
  const liste = [...rekorde(level), eintrag].sort((a, b) => b.punkte - a.punkte).slice(0, garten.plaetze);
  stand.rekorde[level] = liste;
  sichere();
  return liste.indexOf(eintrag) + 1;
}
