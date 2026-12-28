import { describe, expect, test } from 'vitest';
import { Blase } from '../src/welt/blasen/Blase';
import { Kette } from '../src/welt/blasen/Kette';
import type { Welt } from '../src/welt/Welt';
import { WERTE } from '../src/welt/werte';
import { bad, laufe, neueWelt, reihe } from './hilfen';

/** Ein Lurch, der in seiner Kammer bleibt. */
const RUHIG = bad({ 17: reihe(33, '######'), 18: reihe(33, '#'), 19: reihe(33, '#'), 20: reihe(5, 'M', 33, '#', 36, 'l') });

/** Stellt den Lurch genau auf die Figur. */
function stosseZusammen(w: Welt): void {
  Object.assign(w.gegner[0], { x: w.figuren[0].x, y: w.figuren[0].y });
}

describe('Herzen', () => {
  test('ein Zusammenstoß kostet eines, dann geht es unverwundbar am Startplatz weiter', () => {
    const w = neueWelt(RUHIG);
    const f = w.figuren[0];
    f.x = 100;
    stosseZusammen(w);
    const e = laufe(w, WERTE.herzen.purzelZeit + 2);
    expect(e.map((x) => x.art)).toEqual(expect.arrayContaining(['erwischt', 'zurueck']));
    expect(f.herzen).toBe(2);
    expect(f.x).toBe(f.start.x);
    expect(f.unverwundbar).toBeGreaterThan(100);
    stosseZusammen(w);
    laufe(w, 20);
    expect(f.herzen).toBe(2);
  });

  test('ein gefangener Lurch tut nichts', () => {
    const w = neueWelt(RUHIG);
    w.gegner[0].gefangen = true;
    stosseZusammen(w);
    laufe(w, 20);
    expect(w.figuren[0].herzen).toBe(3);
  });

  test('beim dritten Mal ist das Level vorbei', () => {
    const w = neueWelt(RUHIG);
    for (let i = 0; i < 3; i++) {
      w.figuren[0].unverwundbar = 0;
      stosseZusammen(w);
      laufe(w, WERTE.herzen.purzelZeit + 5);
    }
    expect(w.ablauf.phase).toBe('gescheitert');
  });
});

describe('Trödeln', () => {
  test('nach einer Minute kommt erst die Mahnung, dann der Roboter', () => {
    const w = neueWelt(RUHIG);
    expect(laufe(w, WERTE.ablauf.troedelZeit - 1).some((e) => e.art === 'beeil')).toBe(false);
    expect(laufe(w, 2).some((e) => e.art === 'beeil')).toBe(true);
    expect(w.ablauf.roboter).toBeUndefined();
    laufe(w, WERTE.ablauf.roboterNach);
    expect(w.ablauf.roboter).toBeDefined();
  });

  const mitRoboter = (): Welt => {
    const w = neueWelt(RUHIG);
    w.ablauf.troedelt = WERTE.ablauf.troedelZeit + WERTE.ablauf.roboterNach - 1;
    laufe(w, 1);
    return w;
  };

  test('er kommt der Figur nach, erwischt sie irgendwann und zieht dann wieder ab', () => {
    const w = mitRoboter();
    const e = laufe(w, 700);
    expect(e.some((x) => x.art === 'erwischt')).toBe(true);
    expect(w.figuren[0].herzen).toBe(2);
    expect(w.ablauf.roboter).toBeUndefined();
  });

  test('er ist langsamer als beide Figuren', () => {
    expect(WERTE.roboter.hoechstTempo).toBeLessThan(WERTE.figur.muffin.tempo * 0.7);
  });

  test('er saugt leere Blasen ein, volle nicht', () => {
    const w = mitRoboter();
    const r = w.ablauf.roboter!;
    r.y = 60;
    const lege = (x: number): Blase => {
      const b = new Blase(x, 'muffin', 'klein', x, 70, 1);
      b.fliegt = false;
      b.vx = 0;
      w.bad.blasen.push(b);
      return b;
    };
    const [leer, voll] = [lege(150), lege(175)];
    w.gegner[0].gefangen = true;
    voll.inhalt.push(w.gegner[0]);
    const e = laufe(w, 60);
    expect(e.some((x) => x.art === 'schluckt')).toBe(true);
    expect(w.bad.blasen).not.toContain(leer);
    expect(w.bad.blasen).toContain(voll);
  });
});

describe('Ende des Levels', () => {
  const platze = (w: Welt): void => {
    const b = new Blase(1, 'muffin', 'klein', 200, 80, 1);
    b.inhalt.push(w.gegner[0]);
    w.gegner[0].gefangen = true;
    w.bad.blasen.push(b);
    w.bad.platze(b, new Kette('muffin'));
  };

  test('danach bleiben sechs Sekunden zum Einsammeln', () => {
    const w = neueWelt(RUHIG);
    platze(w);
    expect(laufe(w, 1).some((e) => e.art === 'sauber')).toBe(true);
    laufe(w, WERTE.ablauf.sammelZeit - 10);
    expect(w.ablauf.phase).toBe('sammelt');
    laufe(w, 10);
    expect(w.ablauf.phase).toBe('geschafft');
  });

  test('ist alles aufgegessen, geht es gleich weiter', () => {
    const w = neueWelt(RUHIG);
    platze(w);
    laufe(w, 200, () => {
      const f = w.beute.futter[0];
      if (f) Object.assign(w.figuren[0], { x: f.x, y: f.y });
      return {};
    });
    expect(w.ablauf.phase).toBe('geschafft');
  });
});
