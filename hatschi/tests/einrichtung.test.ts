import { describe, expect, test } from 'vitest';
import { WERTE } from '../src/welt/werte';
import { bad, druck, laufe, neueWelt, reihe } from './hilfen';

describe('Bröselbretter', () => {
  const keks = bad({ 9: reihe(10, 'M'), 10: reihe(5, '%'.repeat(12)), 20: reihe(36, 'B') });

  test('unter den Füßen knirscht es, dann bricht es weg, später wächst es nach', () => {
    const w = neueWelt(keks);
    const e = laufe(w, WERTE.broesel.haelt + 40);
    expect(e.map((x) => x.art)).toEqual(expect.arrayContaining(['knirscht', 'broeselt']));
    expect(w.figuren[0].y).toBeGreaterThan(80);
    expect(w.karte.weg.size).toBeGreaterThan(0);
    laufe(w, WERTE.broesel.fehlt + 40);
    expect(w.karte.weg.size).toBe(0);
  });

  test('ohne jemanden darauf hält es ewig', () => {
    const w = neueWelt(bad({ 10: reihe(5, '%'.repeat(12)) }));
    expect(laufe(w, 600).some((x) => x.art === 'knirscht')).toBe(false);
  });
});

describe('Federn', () => {
  const hoechster = (feder: boolean): number => {
    const w = neueWelt(bad({ 20: reihe(3, 'M', 4, feder ? 'F' : '.', 36, 'B') }));
    let oben = 999;
    laufe(w, 90, () => {
      oben = Math.min(oben, w.figuren[0].y);
      return feder ? { muffin: druck('rechts') } : { muffin: druck('sprung') };
    });
    return oben;
  };

  test('eine Feder trägt höher als jeder Sprung', () => expect(hoechster(true)).toBeLessThan(hoechster(false) - 24));

  test('auch Lurche werden geschleudert', () => {
    const w = neueWelt(bad({ 20: reihe(3, 'M', 20, 'lF', 36, 'B') }));
    let oben = 999;
    laufe(w, 500, () => {
      oben = Math.min(oben, w.gegner[0].y);
      return {};
    });
    expect(oben).toBeLessThan(130);
  });
});

describe('Umschwung', () => {
  test('die Strömung dreht sich um, und das wird vorher angesagt', () => {
    const rechts = Array.from({ length: 22 }, () => '>'.repeat(40));
    const links = rechts.map((z) => z.replaceAll('>', '<'));
    const w = neueWelt({ ...bad(), stroemung: rechts, stroemung2: links, umschwungAlle: 200 });
    const vorher = laufe(w, 199).filter((e) => e.art === 'umschwung');
    expect(vorher).toEqual([{ art: 'umschwung', jetzt: false }]);
    expect(w.karte.andersherum).toBe(false);
    expect(laufe(w, 2).filter((e) => e.art === 'umschwung')).toEqual([{ art: 'umschwung', jetzt: true }]);
    expect(w.karte.andersherum).toBe(true);
    laufe(w, 200);
    expect(w.karte.andersherum).toBe(false);
  });
});

test('wo der Saugroboter wohnt, fährt er bald los, sonst erst beim Trödeln', () => {
  const lurch = bad({ 2: reihe(20, 'l'), 3: reihe(1, '='.repeat(38)) });
  const ab = (daheim: boolean): boolean => {
    const w = neueWelt({ ...lurch, roboterDaheim: daheim });
    w.figuren[0].unverwundbar = 9999;
    laufe(w, WERTE.roboter.daheimNach + 10);
    return w.ablauf.roboter !== undefined;
  };
  expect(ab(true)).toBe(true);
  expect(ab(false)).toBe(false);
});
