import type { Richtung } from '../../../gemeinsam/oberflaeche/Auswahl';
import ansicht from '../../daten/ansicht.json';

const M = ansicht.tageauswahl;

export interface Feld {
  /** 0 links, 1 rechts, -1 über die ganze Breite */
  spalte: number;
  x: number;
  y: number;
  b: number;
  h: number;
}

export interface Tageplan {
  /** Die Tage der Reihe nach, dahinter „Zurück“ */
  felder: Feld[];
  /** Wo die zwei Zeilen zum gewählten Tag beginnen */
  infoY: number;
  hoehe: number;
}

/**
 * Zwei Spalten zu fünf Tagen (E-8): Montag bis Freitag links, der Rest rechts. So bleibt jeder Tag an seinem Platz,
 * wenn neue dazukommen. Darunter Platz für den gewählten Tag und „Zurück“. Alle Maße sind an der Tafel gerechnet.
 */
export function plane(tage: number): Tageplan {
  const halb = (M.breite - 3 * M.rand) / 2;
  const felder: Feld[] = Array.from({ length: tage }, (_, i) => {
    const spalte = Math.floor(i / M.jeSpalte);
    return { spalte, x: M.rand + spalte * (halb + M.rand), y: M.kopf + (i % M.jeSpalte) * M.zeile, b: halb, h: M.zeile - 1 };
  });
  const infoY = M.kopf + Math.min(tage, M.jeSpalte) * M.zeile + 4;
  const zurueckY = infoY + M.info;
  felder.push({ spalte: -1, x: M.zurueckRand, y: zurueckY, b: M.breite - 2 * M.zurueckRand, h: M.zurueck });
  return { felder, infoY, hoehe: zurueckY + M.zurueck + M.rand - 1 };
}

/** Wohin ein Pfeil führt. Hinauf und hinunter geht es in der Spalte rundherum, auch über „Zurück“. */
export function nachbar({ felder }: Tageplan, nr: number, richtung: Richtung): number {
  const hier = felder[nr];
  if (richtung === 'links' || richtung === 'rechts') {
    // Von „Zurück“ führt seitwärts nichts weiter.
    const drueben = felder.filter((f) => hier.spalte >= 0 && f.spalte === 1 - hier.spalte);
    if (!drueben.length) return nr;
    return felder.indexOf(drueben.reduce((a, b) => (Math.abs(b.y - hier.y) < Math.abs(a.y - hier.y) ? b : a)));
  }
  // Von „Zurück“ aus geht es in die linke Spalte.
  const spalte = Math.max(0, hier.spalte);
  const reihe = felder.filter((f) => f.spalte === spalte || f.spalte < 0);
  return felder.indexOf(reihe[(reihe.indexOf(hier) + (richtung === 'runter' ? 1 : reihe.length - 1)) % reihe.length]);
}
