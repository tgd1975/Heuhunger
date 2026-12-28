import { describe, expect, it } from 'vitest';
import werte from '../daten/werte.json';
import { lektionen } from '../src/uebung/lektionen';
import type { Blattregen } from '../src/uebung/Blattregen';
import { Regen } from '../src/uebung/Regen';
import { Sturm } from '../src/uebung/Sturm';
import { gross, klein } from '../src/uebung/zeichen';
import { zufallsfolge } from './hilfen';

const BILD = 16;

/** Tippt alle `ms` einen Anschlag. 0 = tippt gar nicht. */
function spiele(regen: Blattregen, ms: number, beiBild?: () => void): number {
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

  it('wird langsamer, wenn etwas landet, und nie schneller als am Anfang', () => {
    const langsam = new Regen(4, {}, zufallsfolge());
    spiele(langsam, 0);
    expect(langsam.fallzeit).toBe(werte.regen.laengstens);
    const flott = new Regen(4, {}, zufallsfolge());
    spiele(flott, 300);
    expect(flott.fallzeit).toBe(werte.regen.fallzeitMs);
    const erholt = new Regen(4, {}, zufallsfolge(), werte.regen.laengstens);
    spiele(erholt, 300);
    expect(erholt.fallzeit).toBeLessThan(werte.regen.laengstens);
  });

  it('wer zwei Sekunden je Buchstabe braucht, fängt alles, mit drei noch das meiste', () => {
    for (const { nr } of lektionen) {
      const fange = (ms: number): Regen => {
        const r = new Regen(nr, {}, zufallsfolge(5));
        spiele(r, ms);
        return r;
      };
      expect(fange(2000).gefressen, String(nr)).toBe(0);
      const langsam = fange(3000);
      expect(langsam.gefangen, String(nr)).toBeGreaterThan(langsam.gefressen);
    }
  });

  it('zeigt in jeder Lektion nur Großbuchstaben und verlangt nie die Umschalttaste', () => {
    for (const { nr } of lektionen) {
      const r = new Regen(nr, {}, zufallsfolge(nr));
      r.aktualisiere(BILD);
      const [blatt] = r.blaetter;
      expect(blatt.zeile.anzeige).toBe([...blatt.wort].map(gross).join(''));
      for (const z of klein(blatt.wort)) r.tippe(z, 1);
      expect(r.gefangen, String(nr)).toBe(1);
    }
  });

  it('bringt nur kurze Wörter', () => {
    for (const { nr } of lektionen) {
      const r = new Regen(nr, {}, zufallsfolge(nr));
      spiele(r, 300, () => {
        for (const b of r.blaetter) expect(b.wort.length).toBeLessThanOrEqual(werte.regen.hoechstensZeichen);
      });
    }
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

describe('Salatsturm', () => {
  it('ist aus, wenn Muffin satt ist', () => {
    const s = new Sturm(4, {}, zufallsfolge());
    spiele(s, 0);
    expect([s.gefangen, s.gefressen]).toEqual([0, werte.sturm.satt]);
    expect(s.anteil).toBe(1);
  });

  it('wird immer schneller, die Wörter werden länger', () => {
    const s = new Sturm(10, {}, zufallsfolge(3));
    const woerter: string[] = [];
    let fallzeit = s.fallzeit;
    spiele(s, 180, () => {
      expect(s.fallzeit).toBeLessThanOrEqual(fallzeit);
      fallzeit = s.fallzeit;
      for (const b of s.blaetter) if (b.nr === woerter.length) woerter.push(b.wort);
    });
    const schnitt = (l: string[]): number => l.reduce((n, w) => n + w.length, 0) / l.length;
    expect(fallzeit).toBeLessThan(werte.sturm.fallzeitMs / 2);
    expect(Math.max(...woerter.slice(0, 4).map((w) => w.length))).toBeLessThanOrEqual(werte.sturm.laenge.start);
    expect(schnitt(woerter.slice(-8))).toBeGreaterThan(schnitt(woerter.slice(0, 8)) + 2);
  });

  it('wer flotter tippt, kommt weiter, und einmal ist für jeden Schluss', () => {
    const [langsam, mittel, flott] = [1000, 500, 200].map((ms) => {
      const s = new Sturm(7, {}, zufallsfolge(2));
      spiele(s, ms);
      return s.gefangen;
    });
    expect(langsam).toBeGreaterThanOrEqual(5);
    expect(mittel).toBeGreaterThan(langsam);
    expect(flott).toBeGreaterThan(mittel);
  });

  it('Großbuchstaben braucht man nie', () => {
    const s = new Sturm(10, {}, zufallsfolge());
    s.aktualisiere(BILD);
    const [blatt] = s.blaetter;
    for (const z of klein(blatt.wort)) s.tippe(z, 1);
    expect(s.gefangen).toBe(1);
  });
});
