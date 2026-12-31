import { lade, sichere } from '../../gemeinsam/speicher';
import { liesStand, type Stand } from './welt/stand';
import type { Wer } from './welt/typen';

const NAME = 'pfeifkonzert';

/** Je Figur ein Stand. Felder nicht umbenennen, sonst verlieren Leute ihren Fortschritt. */
interface Alles {
  muffin: Partial<Stand>;
  brownie: Partial<Stand>;
  /** Mit wem man durch ist */
  durch: string[];
  /** Wen man zuletzt gespielt hat */
  letzte: string;
}

const leer = (): Alles => ({ muffin: {}, brownie: {}, durch: [], letzte: '' });
const alles = (): Alles => lade<Alles>(NAME, leer());

export const standVon = (wer: Wer): Stand | undefined => liesStand(alles()[wer]);
export const durch = (): Wer[] => alles().durch.filter((w): w is Wer => w === 'muffin' || w === 'brownie');
export const letzte = (): Wer | undefined => {
  const wer = alles().letzte;
  return wer === 'muffin' || wer === 'brownie' ? wer : undefined;
};

export function speichere(wer: Wer, stand: Stand): void {
  sichere(NAME, { ...alles(), [wer]: stand, letzte: wer });
}

export function merkeDurch(wer: Wer): void {
  const a = alles();
  if (!a.durch.includes(wer)) sichere(NAME, { ...a, durch: [...a.durch, wer] });
}

/** VON VORN: Spielstand und Heft dieser Figur sind weg, die andere bleibt. */
export function loesche(wer: Wer): void {
  sichere(NAME, { ...alles(), [wer]: {} });
}

export function loescheAlles(): void {
  sichere(NAME, leer());
}

/** Eine neue Saat für die Melodien. Hier darf gewürfelt werden, die Simulation selber tut es nie. */
export const neueSaat = (): number => Math.floor(Math.random() * 0xffffffff) + 1;
