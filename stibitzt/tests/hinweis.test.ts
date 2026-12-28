import { expect, test } from 'vitest';
import texte from '../daten/texte.json';
import { Runde } from '../src/regeln/Runde';
import type { Tragen } from '../src/regeln/Tragen';
import { wuerfel } from './Testhand';

test('ein Irrtum über die Bedienung gibt ein Wort dazu und keinen Lärm', () => {
  const runde = new Runde('tragen', wuerfel(5));
  const { x, y } = (runde.griff as Tragen).stuecke[0];
  runde.druecke({ x, y });
  runde.lasse({ x, y });
  const hinweis = runde.nimmEreignisse().find((e) => e.art === 'hinweis');
  expect(hinweis).toMatchObject({ text: 'halten' });
  expect(texte.halten).toBe('TASTE GEDRÜCKT HALTEN!');
  expect(runde.laerm).toBe(0);
});
