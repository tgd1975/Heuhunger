import menue from '../../daten/menue.json';

const M = menue.masse;

export type Richtung = 'hoch' | 'runter' | 'links' | 'rechts';

export interface Feld {
  kennung: string;
  /** 0 links, 1 rechts, -1 über die ganze Breite */
  spalte: number;
  x: number;
  y: number;
  b: number;
  h: number;
}

export interface Plan {
  /** Wo das Brett am Bild beginnt und wie hoch es ist */
  y: number;
  hoehe: number;
  felder: Feld[];
}

/**
 * Zwei Spalten und darunter ein Eintrag über die ganze Breite. Gezeigt wird nur, was in `gebaut` steht,
 * die anderen Plätze bleiben weg. Alle Maße sind am Brett gerechnet.
 */
export function plane(gebaut: readonly string[]): Plan {
  const spalten = [menue.links, menue.rechts].map((s) => s.filter((k) => gebaut.includes(k)));
  const halb = (M.breite - 3 * M.rand) / 2;
  const felder: Feld[] = spalten.flatMap((s, spalte) =>
    s.map((kennung, i) => ({ kennung, spalte, x: M.rand + spalte * (halb + M.rand), y: M.rand + i * (M.eintrag + M.abstand), b: halb, h: M.eintrag })),
  );
  let unten = M.rand + Math.max(...spalten.map((s) => s.length)) * (M.eintrag + M.abstand) - M.abstand;
  if (gebaut.includes(menue.breit)) {
    felder.push({ kennung: menue.breit, spalte: -1, x: M.rand, y: unten + M.abstand + M.trenner, b: M.breite - 2 * M.rand, h: M.breit });
    unten += M.abstand + M.trenner + M.breit;
  }
  const hoehe = unten + M.rand;
  return { y: Math.min(M.hoechstensY, M.bisY - hoehe), hoehe, felder };
}

/** Wohin ein Pfeil führt. Hinauf und hinunter geht es in der Spalte rundherum, auch über den breiten Eintrag. */
export function nachbar({ felder }: Plan, nr: number, richtung: Richtung): number {
  const hier = felder[nr];
  if (richtung === 'links' || richtung === 'rechts') {
    // Auf dem breiten Eintrag führt seitwärts nichts weiter.
    const drueben = felder.filter((f) => hier.spalte >= 0 && f.spalte === 1 - hier.spalte);
    if (!drueben.length) return nr;
    const naechstes = drueben.reduce((a, b) => (Math.abs(b.y - hier.y) < Math.abs(a.y - hier.y) ? b : a));
    return felder.indexOf(naechstes);
  }
  // Vom breiten Eintrag aus geht es in die linke Spalte.
  const spalte = Math.max(0, hier.spalte);
  const reihe = felder.filter((f) => f.spalte === spalte || f.spalte < 0);
  const i = reihe.indexOf(hier);
  return felder.indexOf(reihe[(i + (richtung === 'runter' ? 1 : reihe.length - 1)) % reihe.length]);
}
