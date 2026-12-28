import lektionsdaten from '../../daten/lektionen.json';
import werte from '../../daten/werte.json';
import { klein } from './zeichen';
import { UMSCHALT } from './tastenwerte';

export interface Lektion {
  nr: number;
  titel: string;
  /** Neue Tasten, klein geschrieben. " " ist die Leertaste, „umschalt“ die Umschalttaste. */
  neu: string[];
  tipp: string;
  /** Häufige Buchstabenfolgen, die extra geübt werden. */
  folgen: string[];
}

export interface Laut {
  laut: string;
  heisst: string;
}

interface Wortdatei {
  laute?: Laut[];
  woerter: string[];
}

export const lektionen: readonly Lektion[] = lektionsdaten;

const dateien = import.meta.glob<Wortdatei>('../../daten/woerter/*.json', { eager: true, import: 'default' });

export function lektion(nr: number): Lektion {
  return lektionen[nr - 1];
}

export function woerter(nr: number): string[] {
  return datei(nr).woerter;
}

export function laute(nr: number): Laut[] {
  return datei(nr).laute ?? [];
}

function datei(nr: number): Wortdatei {
  return dateien[`../../daten/woerter/${String(nr).padStart(2, '0')}.json`];
}

/** Alle Tasten, die nach dieser Lektion bekannt sind. */
export function gelernt(nr: number): string[] {
  return lektionen.slice(0, nr).flatMap((l) => l.neu);
}

/** Nur die Zeichen, ohne Umschalttaste. */
export function zeichenBis(nr: number): string[] {
  return gelernt(nr).filter((t) => t !== UMSCHALT);
}

/** Auch das Leerzeichen muss gelernt sein. */
export function tippbar(text: string, zeichen: readonly string[]): boolean {
  return [...klein(text)].every((z) => zeichen.includes(z));
}

/** Nur die letzte Lektion übt Groß und Klein. Davor geht es ums Finden, da steht alles groß da. */
export function zaehltGross(nr: number): boolean {
  return nr >= werte.ablauf.grossAbLektion;
}
