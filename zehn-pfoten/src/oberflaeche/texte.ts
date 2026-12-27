import texte from '../../daten/texte.json';

type Schluessel = { [K in keyof typeof texte]: (typeof texte)[K] extends string ? K : never }[keyof typeof texte];

/** Setzt {namen} in einen Text ein. */
export function fuelle(text: string, werte: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (ganz, name: string) => String(werte[name] ?? ganz));
}

export function t(name: Schluessel, werte: Record<string, string | number> = {}): string {
  return fuelle(texte[name], werte);
}

/** Millisekunden als Sekunden mit einer Stelle, mit Komma. */
export function sekunden(ms: number): string {
  return (ms / 1000).toFixed(1).replace('.', ',');
}
