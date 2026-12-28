import { afterAll, describe, expect, test } from 'vitest';
import type { Wer } from '../src/welt/typen';
import type { Welt } from '../src/welt/Welt';
import { neueWelt } from '../tests/Erkunder';
import { druecktWild, loese as loeseGetrennt, ort, PLAENE } from '../tests/Loeser';
import { ladeZuZweit } from '../tests/zuzweit-level';
import { gestellt, stufen, unfug } from './Lagen';
import { beschreibe, loese } from './Loeser';
import { RATGEBER } from './rat';
import { lage } from './Suche';

/**
 * Sucht Lagen, aus denen es nicht mehr weitergeht. Aufruf: `npm run sackgassen`, auf Wunsch mit
 * LEVEL=2-2,4-4  LAGEN=200 (boshafte Lagen je Level)  SAAT=1  ZUZWEIT=1 (zwei Personen)  GESTELLT=0 (nur boshafte)
 */
const { LEVEL, LAGEN = '200', SAAT = '1', ZUZWEIT, GESTELLT = '1' } = process.env;
const zuZweit = ZUZWEIT === '1';
const gewollt = LEVEL?.split(',');
const BEIDE: Wer[] = ['muffin', 'brownie'];

interface Zeile { level: string; art: string; lagen: number; geloest: number; umwege: number; sekunden: number }
const tabelle: Zeile[] = [];
const offen: string[] = [];

function pruefe(level: string, art: string, lagen: Iterable<{ name: string; w: Welt }>): void {
  const z: Zeile = { level, art, lagen: 0, geloest: 0, umwege: 0, sekunden: 0 };
  const anfang = Date.now();
  for (const { name, w } of lagen) {
    const wie = beschreibe(w);
    const { am, weg, versuche } = loese(w);
    z.lagen++;
    if (am) z.geloest++;
    else offen.push(`${level} ${art} ${name}: ${wie} (${versuche} Versuche)`);
    if (weg.some((s) => s.startsWith('UMWEG')) && am) z.umwege++;
  }
  z.sekunden = Math.round((Date.now() - anfang) / 1000);
  tabelle.push(z);
  console.log(`${level} ${art}: ${z.geloest} von ${z.lagen} gelöst, ${z.umwege} mit Umweg, ${z.sekunden} s`);
  expect(offen.filter((s) => s.startsWith(`${level} ${art}`))).toEqual([]);
}

/** Boshafte Lagen, jede anders als alle davor. */
function* boshaft(id: string, wieviele: number): Generator<{ name: string; w: Welt }> {
  const von = stufen(id, zuZweit);
  const bekannt = new Set<string>();
  for (let saat = Number(SAAT); bekannt.size < wieviele; saat++) {
    const w = unfug(von, saat);
    const k = lage(w, BEIDE, 16);
    if (bekannt.has(k)) continue;
    bekannt.add(k);
    yield { name: `Saat ${saat}`, w };
  }
}

describe.each(Object.keys(RATGEBER).filter((id) => !gewollt || gewollt.includes(id)))('%s', (id) => {
  test.runIf(GESTELLT === '1')('beide in allen Abschnitten', () => pruefe(id, 'gestellt', gestellt(id, zuZweit)));
  test.runIf(Number(LAGEN) > 0)('nach boshaftem Spiel', () => pruefe(id, 'boshaft', boshaft(id, Number(LAGEN))));
});

/** Die Level mit getrennten Wegen haben ihren eigenen Plan. */
describe.each(Object.keys(PLAENE).filter((id) => (gewollt ? gewollt.includes(id) : zuZweit)))('%s', (id) => {
  test('nach wildem Tastendrücken', () => {
    const anfang = Date.now();
    let gelöst = 0;
    const lagen = Math.ceil(Number(LAGEN) / PLAENE[id].length);
    for (let n = 0; n < lagen; n++) {
      PLAENE[id].forEach((_, abschnitt) => {
        const w = druecktWild(loeseGetrennt(neueWelt(ladeZuZweit(id)), abschnitt), 40, Number(SAAT) + n * 7 + abschnitt);
        const wie = ort(w);
        try {
          if (!w.fertig) loeseGetrennt(w);
          gelöst++;
        } catch (fehler) {
          offen.push(`${id} wild ${n}/${abschnitt}: ${wie} (${(fehler as Error).message})`);
        }
      });
    }
    tabelle.push({ level: id, art: 'wild', lagen: lagen * PLAENE[id].length, geloest: gelöst, umwege: 0, sekunden: Math.round((Date.now() - anfang) / 1000) });
    expect(offen.filter((s) => s.startsWith(`${id} wild`))).toEqual([]);
  });
});

afterAll(() => {
  console.table(tabelle);
  if (offen.length) console.log(`OFFEN:\n${offen.join('\n')}`);
});
