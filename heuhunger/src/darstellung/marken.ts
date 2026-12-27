import type { Leveldaten } from '../welt/typen';

/**
 * Ordnet jeder Gatter- und Stegziffer eine Farbmarke 1 bis 4 zu. Gatter behalten ihre
 * eigene Ziffer, Stege bekommen, was noch frei ist.
 */
export function verteileMarken(level: Leveldaten): Map<string, number> {
  const marken = new Map<string, number>();
  const ziele = [...new Set(Object.values(level.verbindungen ?? {}).flat())];
  for (const z of ziele) if (Number(z) <= 4) marken.set(z, Number(z));
  for (const z of ziele) {
    if (marken.has(z)) continue;
    const frei = [1, 2, 3, 4].find((m) => ![...marken.values()].includes(m));
    marken.set(z, frei ?? ((Number(z) - 1) % 4) + 1);
  }
  return marken;
}
