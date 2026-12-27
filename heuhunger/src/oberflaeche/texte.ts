import de from '../../daten/texte/de.json';

const alle = de as Record<string, string>;

/** Ein Text der Oberfläche; {n} wird durch `n` ersetzt. */
export function t(name: string, n?: number | string): string {
  const text = alle[name] ?? name;
  return n === undefined ? text : text.replace('{n}', String(n));
}
