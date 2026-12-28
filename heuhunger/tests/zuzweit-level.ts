import { readFileSync } from 'node:fs';
import type { Leveldaten } from '../src/welt/typen';
import type { Paar } from './Paar';
import { Spieler } from './Spieler';

/** Die eigenen Level zu zweit liegen neben denen der Geschichte. */
export const ladeZuZweit = (id: string): Leveldaten => JSON.parse(readFileSync(new URL(`../daten/level-zuzweit/${id}.json`, import.meta.url), 'utf8')) as Leveldaten;

/** „Allein weiter“ im Pausemenü: Ab hier spielt eine Person beide Figuren, in derselben Welt. */
export function alleinWeiter(paar: Paar): Spieler {
  paar.welt.spieleAllein('muffin');
  const s = new Spieler(paar.welt.level);
  Object.assign(s, { welt: paar.welt });
  return s;
}
