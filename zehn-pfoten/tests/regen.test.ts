import { describe, expect, it } from 'vitest';
import werte from '../daten/werte.json';
import { lektionen } from '../src/uebung/lektionen';
import { Regen } from '../src/uebung/Regen';
import { klein } from '../src/uebung/zeichen';
import { zufallsfolge } from './hilfen';

const BILD = 16;

/** Tippt alle `ms` einen Anschlag. 0 = tippt gar nicht. */
function spiele(regen: Regen, ms: number, beiBild?: () => void): number {
  let zeit = 0;
  let naechster = ms;
  while (!regen.fertig) {
    regen.aktualisiere(BILD);
    zeit += BILD;
    if (ms && zeit >= naechster) {
      const blatt = regen.ziel ?? [...regen.blaetter].sort((a, b) => b.weg - a.weg)[0];
      if (blatt) regen.tippe(blatt.zeile.soll!, zeit);
      naechster += ms;
    }
    beiBild?.();
    if (zeit > 20 * 60000) throw new Error('Der Regen hört nicht auf');
  }
  return zeit;
}

describe('Salatregen', () => {
  it.each(lektionen.map((l) => l.nr))('Lektion %i lässt sich ganz fangen', (nr) => {
    const r = new Regen(nr, {}, zufallsfolge(nr));
    spiele(r, 300);
    expect([r.gefangen, r.gefressen]).toEqual([werte.regen.blaetter, 0]);
  });

  it('ohne Tippen frisst Muffin alles, es gibt trotzdem Punkte und kein Ende vor der Zeit', () => {
    const r = new Regen(4, {}, zufallsfolge());
    spiele(r, 0);
    expect([r.gefangen, r.gefressen]).toEqual([0, werte.regen.blaetter]);
    expect(r.punkte).toBe(werte.regen.blaetter * werte.regen.punkte.gefressen);
  });

  it('je weiter oben das Blatt, desto mehr Punkte', () => {
    const fange = (weg: number): number => {
      const r = new Regen(4, {}, zufallsfolge());
      r.aktualisiere(BILD);
      const [blatt] = r.blaetter;
      blatt.weg = weg;
      for (let i = 1; r.gefangen === 0; i++) r.tippe(blatt.zeile.soll!, i * 300);
      return r.punkte - blatt.wort.length * werte.regen.punkte.jeZeichen - werte.regen.punkte.fehlerfrei;
    };
    const { frueh } = werte.regen.punkte;
    expect([0, 0.5, 0.999].map(fange)).toEqual([frueh, frueh / 2, 0]);
  });

  it('wird langsamer, wenn etwas landet, und schneller, wenn man fängt', () => {
    const langsam = new Regen(4, {}, zufallsfolge());
    spiele(langsam, 0);
    expect(langsam.fallzeit).toBe(werte.regen.laengstens);
    const flott = new Regen(4, {}, zufallsfolge());
    spiele(flott, 300);
    expect(flott.fallzeit).toBeLessThan(werte.regen.fallzeitMs);
    expect(flott.fallzeit).toBeGreaterThanOrEqual(werte.regen.kuerzestens);
  });

  it('auch wer eine Sekunde je Buchstabe braucht, fängt das meiste', () => {
    const r = new Regen(6, {}, zufallsfolge(5));
    spiele(r, 1000);
    expect(r.gefangen).toBeGreaterThan(r.gefressen);
  });

  it('nie beginnen zwei Blätter gleich', () => {
    const r = new Regen(9, {}, zufallsfolge(8));
    let meiste = 0;
    spiele(r, 0, () => {
      const anfang = r.blaetter.map((b) => klein(b.wort[0]));
      expect(new Set(anfang).size).toBe(anfang.length);
      meiste = Math.max(meiste, anfang.length);
    });
    expect(meiste).toBeGreaterThan(1);
  });

  it('eine falsche Taste ändert nichts, Loslassen merkt sich die Stelle', () => {
    const r = new Regen(4, {}, zufallsfolge());
    r.aktualisiere(BILD);
    const [blatt] = r.blaetter;
    expect(r.tippe('0', 1).antwort).toBe('falsch');
    expect(r.ziel).toBeUndefined();
    r.tippe(blatt.zeile.soll!, 2);
    expect(r.ziel).toBe(blatt);
    r.tippe('0', 3);
    expect(blatt.zeile.stelle).toBe(1);
    r.lassLos();
    expect(r.ziel).toBeUndefined();
    r.tippe(blatt.zeile.soll!, 4);
    expect(blatt.zeile.stelle).toBe(2);
  });
});
