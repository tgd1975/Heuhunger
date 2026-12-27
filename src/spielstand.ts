import garten from '../daten/garten.json';

export interface Eintrag {
  name: string;
  punkte: number;
}

interface Stand {
  ton: boolean;
  leckerli: number;
  getroffen: boolean;
  rekorde: Record<string, Eintrag[]>;
}

const SCHLUESSEL = 'heuhunger';
const LEER: Stand = { ton: true, leckerli: 0, getroffen: false, rekorde: {} };

function lade(): Stand {
  try {
    return { ...LEER, ...JSON.parse(localStorage.getItem(SCHLUESSEL) ?? '{}') };
  } catch {
    return { ...LEER };
  }
}

export const stand = lade();

export function sichere(): void {
  try {
    localStorage.setItem(SCHLUESSEL, JSON.stringify(stand));
  } catch {
    // Privater Modus oder voller Speicher: Das Spiel läuft ohne Speichern weiter.
  }
}

export function rekorde(level: string): Eintrag[] {
  return stand.rekorde[level] ?? [];
}

/** Trägt ein Ergebnis ein und liefert den Platz (ab 1) oder 0, wenn es nicht reicht. */
export function trageRekordEin(level: string, eintrag: Eintrag): number {
  const liste = [...rekorde(level), eintrag].sort((a, b) => b.punkte - a.punkte).slice(0, garten.plaetze);
  stand.rekorde[level] = liste;
  sichere();
  return liste.indexOf(eintrag) + 1;
}

export function istFrei(menuepunkt: string): boolean {
  if (menuepunkt === 'zuzweit') return stand.getroffen;
  if (menuepunkt === 'garten') return stand.leckerli >= garten.level[0].leckerli;
  return true;
}
