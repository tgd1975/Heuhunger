import { expect, test } from 'vitest';
import daten from '../daten/gespraech.json';
import { naechsterSatz, type Satz } from '../src/darstellung/warteschlange';

const satz = (text: string, seit: number, spalte?: number): Satz => ({ wer: 'muffin', text, seit, spalte });
const SPAET = daten.verfaelltNachSekunden + 1;

test('ein überholter Satz verfällt, der zur späteren Stelle kommt dran', () => {
  const schlange = [satz('alt', 0, 5), satz('neu', SPAET - 1, 20)];
  expect(naechsterSatz(schlange, SPAET)?.text).toBe('neu');
  expect(schlange).toEqual([]);
});

test('ohne einen späteren wartet er, so lange es dauert', () => {
  expect(naechsterSatz([satz('alt', 0, 5)], 10 * SPAET)?.text).toBe('alt');
});

test('wer noch nicht lange wartet, bleibt', () => {
  expect(naechsterSatz([satz('erster', 0, 5), satz('zweiter', 1, 20)], 2)?.text).toBe('erster');
});

test('die Antwort auf das eben Gesagte verfällt nicht', () => {
  const frage = satz('frage', 0, 5);
  expect(naechsterSatz([satz('antwort', 0, 5), satz('neu', 1, 20)], SPAET, frage)?.text).toBe('antwort');
});

test('Sprüche und Antworten auf Ereignisse verfallen nie', () => {
  expect(naechsterSatz([satz('treffen', 0), satz('neu', 1, 20)], 10 * SPAET)?.text).toBe('treffen');
});
