import { Ding } from '../src/welt/Ding';
import type { Seite } from '../src/welt/Seite';
import { NICHTS, type Eingabe, type Ereignis, type Leveldaten, type Wer } from '../src/welt/typen';
import { Welt } from '../src/welt/Welt';
import { Testspieler } from './Testspieler';

/** Alle Möbel, und es fällt fast nichts herunter: zum Prüfen einzelner Regeln. */
export const LEER: Leveldaten = {
  id: 'probe',
  tag: 'PROBE',
  name: 'PROBE',
  moebel: ['kasten', 'kuebel', 'kiste', 'bett', 'laden'],
  saat: 1,
  anzahl: 1,
  abstand: [100, 100],
  gleiches: 0,
  dinge: { socke: 1 },
};

type Taste = 'links' | 'rechts' | 'runter' | 'sprung' | 'tun';

/** Gerade erst gedrückt */
export function tipp(...tasten: Taste[]): Eingabe {
  const an = (t: Taste): boolean => tasten.includes(t);
  return { links: an('links'), rechts: an('rechts'), runter: an('runter'), sprung: an('sprung'), neu: { sprung: an('sprung'), tun: an('tun') } };
}

/** Schon länger gedrückt */
export const halte = (...tasten: Taste[]): Eingabe => ({ ...tipp(...tasten), neu: NICHTS.neu });

export function laufe(welt: Welt, schritte: number, e: Eingabe = NICHTS, wer: Wer = welt.wer[0]): Ereignis[] {
  const liste: Ereignis[] = [];
  for (let i = 0; i < schritte; i++) {
    welt.schritt({ [wer]: e });
    liste.push(...welt.nimmEreignisse());
  }
  return liste;
}

/** Eine Seite, auf der von selbst nichts mehr fällt. */
export function stille(wer: Wer[] = ['muffin']): Welt {
  const welt = new Welt(LEER, wer);
  // Die eine Socke kommt nie dran, sonst ginge gleich die Tür auf.
  for (const s of welt.seiten) Object.assign(s, { regen: [{ was: 'socke', ab: 1e9, ort: 0.5, seite: 1 }] });
  return welt;
}

export function lege(seite: Seite, was: string, x: number, lage: 'faellt' | 'liegt' = 'faellt', y?: number): Ding {
  const d = new Ding(was, x, 1, 0, 320);
  d.lage = lage;
  d.y = y ?? (lage === 'liegt' ? 166 : 80);
  seite.dinge.push(d);
  return d;
}

export function mitte(seite: Seite, art: string): number {
  const m = seite.moebel.find((k) => k.art === art)!;
  return m.x + m.b / 2;
}

/** Spielt einen Tag bis zur Kontrolle. */
export function spiele(level: Leveldaten, wer: Wer[], traege: number[] = [1, 1]): Welt {
  const welt = new Welt(level, wer);
  const spieler = welt.seiten.map((s, i) => new Testspieler(s, traege[i]));
  while (welt.phase !== 'tuer' && welt.zeit < 20000) welt.schritt(Object.fromEntries(spieler.map((s, i) => [wer[i], s.eingabe()])));
  return welt;
}
