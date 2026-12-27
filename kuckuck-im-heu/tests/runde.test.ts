import { describe, expect, test } from 'vitest';
import regeln from '../daten/regeln.json';
import { werteAus } from '../src/regeln/auswertung';
import type { Gast } from '../src/regeln/typen';
import { ALLE_SAETZE, bis, leereTaste, LINKS, neueRunde, spiele, zaehle } from './hilfen';

const STUFEN = ['mit', 'ohne', 'zuzweit'];
const SAATEN = [1, 2, 3, 4, 5, 6, 7, 8];

describe.each(ALLE_SAETZE.flatMap(([name, satz]) => STUFEN.map((id) => ({ name, satz, id }))))('$name, Stufe $id', ({ satz, id }) => {
  test.each(SAATEN)('eine gute Runde geht sich aus (Saat %i)', (saat) => {
    const { runde, ereignisse } = spiele(id, { reaktionMs: () => 600 }, saat, satz);
    const e = werteAus(runde);
    expect(runde.zeit).toBeGreaterThanOrEqual(regeln.rundeMs);
    expect(zaehle(ereignisse, 'ende')).toBe(1);
    expect(e.quote).toBe(1);
    expect(e.treffer).toBeGreaterThan(25);
    expect(e.laengsteSerie).toBe(e.treffer);
    expect(e.mittelMs).toBeGreaterThan(590);
    expect(e.mittelMs).toBeLessThan(640);
  });

  test('wer gar nichts drückt, verliert nichts und wird nicht gehetzt', () => {
    const { runde, ereignisse } = spiele(id, { reaktionMs: () => Infinity }, 1, satz);
    expect(runde.punkte).toBe(0);
    expect(runde.anpassung).toBe(regeln.tempo.kleinstes);
    expect(zaehle(ereignisse, 'verpasst')).toBeGreaterThan(5);
  });

  test('ein gemütliches Kind erwischt trotzdem die meisten', () => {
    for (const saat of SAATEN) {
      const { runde } = spiele(id, { reaktionMs: () => 1700 }, saat, satz);
      expect(werteAus(runde).quote, `Saat ${saat}`).toBeGreaterThan(0.75);
    }
  });

  test('jeden gibt es nur einmal, und nie sitzen zwei im selben Loch', () => {
    const runde = neueRunde(id, 3, satz);
    while (!runde.vorbei) {
      runde.schritt(50);
      expect(new Set(runde.gaeste.map((g) => g.wer)).size).toBe(runde.gaeste.length);
      expect(new Set(runde.gaeste.map((g) => g.taste)).size).toBe(runde.gaeste.length);
      if (runde.gaeste[0]?.alter > 500) runde.druecke(runde.gaeste[0].taste);
    }
  });
});

test('nach dem Ende zählt nichts mehr', () => {
  const { runde } = spiele('mit', { reaktionMs: () => 600 });
  const { punkte, daneben } = runde;
  for (const t of LINKS.tasten) runde.druecke(t);
  expect(runde.punkte).toBe(punkte);
  expect(runde.daneben).toBe(daneben);
});

test('daneben: Die Serie reißt, das kostet ein paar Punkte, die richtige Taste wird gemerkt', () => {
  const runde = neueRunde('mit');
  bis(runde, () => runde.gaeste.length > 0);
  runde.druecke(runde.gaeste[0].taste);
  bis(runde, () => runde.gaeste.some((g) => g.phase === 'da'));
  const { punkte } = runde;
  expect(runde.serie).toBe(1);
  const gast = runde.gaeste.find((g) => g.phase === 'da')!;
  runde.nimmEreignisse();
  const leer = leereTaste(runde);
  runde.druecke(leer);
  expect(runde.nimmEreignisse()).toEqual([{ art: 'daneben', taste: leer, richtig: gast.taste, abzug: regeln.punkte.fehlgriff }]);
  expect(runde.punkte).toBe(punkte - regeln.punkte.fehlgriff);
  expect(runde.serie).toBe(0);
  expect(runde.stand[gast.taste].fehler).toBe(1);
  expect(runde.stand[leer].fehler).toBe(0);
});

test('zweimal schnell gedrückt ist kein Fehler', () => {
  const runde = neueRunde('mit');
  bis(runde, () => runde.gaeste.length > 0);
  const { taste } = runde.gaeste[0];
  runde.druecke(taste);
  runde.druecke(taste);
  expect(runde.daneben).toBe(0);
  expect(runde.serie).toBe(1);
});

test('wer gerade abtaucht, nimmt den Salat noch', () => {
  const runde = neueRunde('mit');
  bis(runde, () => runde.gaeste.some((g) => g.phase === 'geht'));
  runde.druecke(runde.gaeste[0].taste);
  expect(runde.serie).toBe(1);
});

test('Brownie taucht oft gleich nebenan wieder auf, Muffin kündigt sich oft an', () => {
  let nebenan = 0;
  let brownies = 0;
  let nasen = 0;
  let muffins = 0;
  for (const saat of SAATEN) {
    const { ereignisse } = spiele('mit', { reaktionMs: () => 600 }, saat);
    const gaeste: Gast[] = ereignisse.flatMap((e) => (e.art === 'auftauchen' ? [e.gast] : []));
    gaeste.forEach((g, i) => {
      const davor = gaeste[i - 1];
      if (davor?.wer !== 'brownie') return;
      brownies++;
      if (g.wer === 'brownie' && LINKS.nachbarn(davor.taste).includes(g.taste)) nebenan++;
    });
    const runde = neueRunde('mit', saat);
    let zuletzt = 0;
    while (!runde.vorbei) {
      runde.schritt(20);
      for (const g of runde.gaeste) {
        if (g.nr <= zuletzt || g.wer !== 'muffin') continue;
        zuletzt = g.nr;
        muffins++;
        if (g.phase === 'nase') nasen++;
      }
    }
  }
  expect(nebenan / brownies).toBeGreaterThan(0.5);
  expect(nasen / muffins).toBeGreaterThan(0.5);
  expect(nasen).toBeLessThan(muffins);
});
