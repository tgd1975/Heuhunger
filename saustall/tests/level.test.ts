import { describe, expect, test } from 'vitest';
import moebel from '../daten/moebel.json';
import { zufallAus } from '../../gemeinsam/zufall';
import { LEVEL } from '../src/leveldaten';
import { plane } from '../src/welt/Regen';
import type { Eingaben, Moebelart, Wer } from '../src/welt/typen';
import { Welt } from '../src/welt/Welt';
import { DINGE, sorteVon, WERTE } from '../src/welt/werte';
import { spiele, tipp } from './hilfen';

/** Schritte zwischen zwei Entscheidungen: flink, und so gemütlich wie jemand beim ersten Mal. */
const FLINK = 1;
const GEMUETLICH = 45;

describe.each(LEVEL.map((l) => [l.tag, l] as const))('%s', (_, level) => {
  test('jedes Ding ist bekannt und hat sein Möbel', () => {
    for (const was of Object.keys(level.dinge)) {
      expect(was in DINGE, was).toBe(true);
      const sorte = sorteVon(was);
      if (sorte !== 'leckerli') expect(level.moebel.some((m: Moebelart) => moebel.nimmt[m] === sorte), was).toBe(true);
    }
    expect(level.moebel).toContain('bett');
  });

  test('es fällt immer dasselbe, und jede Sorte kommt vor', () => {
    const liste = plane(level, 288);
    expect(plane(level, 288)).toEqual(liste);
    expect(liste).toHaveLength(level.anzahl);
    expect(new Set(liste.map((t) => sorteVon(t.was)))).toEqual(new Set(Object.keys(level.dinge).map(sorteVon)));
  });

  test.each(['muffin', 'brownie'] as Wer[])('zu schaffen mit %s, auch gemütlich', (wer) => {
    for (const traege of [FLINK, GEMUETLICH]) {
      const welt = spiele(level, [wer], [traege]);
      expect(welt.phase).toBe('tuer');
      expect(welt.urteil(welt.seiten[0]), `Rest ${welt.seiten[0].rest}`).not.toBe('saustall');
      expect(welt.seiten[0].punkte).toBeGreaterThan(1000);
    }
  });

  test('wer nichts tut, lebt im Saustall', () => {
    const welt = new Welt(level, ['muffin']);
    while (welt.phase !== 'tuer') welt.schritt({});
    expect(welt.urteil(welt.seiten[0])).toBe('saustall');
  });

  test('gegeneinander gewinnt, wer flinker ist, egal auf welcher Seite', () => {
    for (const wer of [['muffin', 'brownie'], ['brownie', 'muffin']] as Wer[][]) {
      expect(spiele(level, wer, [FLINK, 160]).sieger).toBe(wer[0]);
      expect(spiele(level, wer, [160, FLINK]).sieger).toBe(wer[1]);
    }
  });

  test('bei wildem Drücken bleibt alles im Bild, und nichts geht verloren', () => {
    for (const wer of [['muffin'], ['muffin', 'brownie']] as Wer[][]) {
      const welt = new Welt(level, wer);
      const z = zufallAus(77);
      let e: Eingaben = {};
      let mist = 0;
      while (welt.phase !== 'tuer') {
        if (welt.zeit % 7 === 0) e = Object.fromEntries(wer.map((w) => [w, tipp(...(['links', 'rechts', 'runter', 'sprung', 'tun'] as const).filter(() => z() < 0.35))]));
        welt.schritt(e);
        for (const s of welt.seiten) {
          for (const d of s.dinge) expect(d.x >= 0 && d.x <= 320 && d.y > 0 && d.y <= WERTE.zimmer.boden, `${d.was} ${d.x} ${d.y}`).toBe(true);
          expect(s.figur.korb.length).toBeLessThanOrEqual(WERTE.korb.platz);
          expect(s.punkte).toBeGreaterThanOrEqual(0);
        }
        for (const k of welt.nimmEreignisse()) if (k.art === 'schickt') mist += k.anzahl;
      }
      const alles = welt.seiten.reduce((n, s) => n + s.bilanz.eingeraeumt + s.bilanz.gefressen + s.bilanz.unterm + s.rest, 0);
      expect(alles).toBe(level.anzahl * wer.length + mist);
    }
  });
});
