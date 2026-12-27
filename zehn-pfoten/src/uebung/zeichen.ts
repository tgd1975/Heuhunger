/** Was von einer Tastenmeldung des Browsers gebraucht wird. */
export interface Tastenmeldung {
  key: string;
  ctrlKey?: boolean;
  altKey?: boolean;
  metaKey?: boolean;
  repeat?: boolean;
  isComposing?: boolean;
}

export type Steuerung = 'hoch' | 'runter' | 'links' | 'rechts' | 'ok' | 'zurueck' | 'rueck' | 'umschalt' | 'feststell';
export type Taste = { art: 'zeichen'; zeichen: string } | { art: 'steuer'; steuer: Steuerung };

const STEUER: Record<string, Steuerung> = {
  ArrowUp: 'hoch', ArrowDown: 'runter', ArrowLeft: 'links', ArrowRight: 'rechts',
  Enter: 'ok', Escape: 'zurueck', Backspace: 'rueck', Shift: 'umschalt', CapsLock: 'feststell',
};

/** Übersetzt eine Tastenmeldung. Kürzel, Wiederholungen und tote Tasten ergeben nichts. */
export function deute(m: Tastenmeldung): Taste | undefined {
  if (m.ctrlKey || m.altKey || m.metaKey || m.repeat || m.isComposing) return undefined;
  if (Object.hasOwn(STEUER, m.key)) return { art: 'steuer', steuer: STEUER[m.key] };
  if ([...m.key].length !== 1) return undefined;
  return { art: 'zeichen', zeichen: ohneAkzent(m.key) };
}

/** Eine versehentliche tote Taste macht aus e ein é. Das soll niemandem schaden. */
function ohneAkzent(z: string): string {
  return /[äöüß]/i.test(z) ? z : z.normalize('NFD')[0];
}

export function klein(z: string): string {
  return z.toLowerCase();
}

/** Wie toUpperCase, nur bleibt das scharfe S, was es ist. */
export function gross(z: string): string {
  return z === 'ß' ? z : z.toUpperCase();
}

export function istGross(z: string): boolean {
  return z !== klein(z);
}

/** Stimmt das getippte Zeichen? Groß und klein zählt nur, wenn `genau` gilt. */
export function passt(soll: string, ist: string, genau: boolean): boolean {
  return genau ? soll === ist : klein(soll) === klein(ist);
}
