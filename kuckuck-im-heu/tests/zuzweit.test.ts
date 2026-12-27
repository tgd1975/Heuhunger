import { describe, expect, test } from 'vitest';
import { werteAus } from '../src/regeln/auswertung';
import type { Runde } from '../src/regeln/Runde';
import type { Taste } from '../src/regeln/typen';
import { LEERTASTE, Satz } from '../src/regeln/Satz';
import { ALLE_SAETZE, bis, neueRunde, spiele, zaehle } from './hilfen';

function mitHalter(saat = 1): Runde {
  const runde = neueRunde('zuzweit', saat);
  bis(runde, () => {
    const g = runde.gaeste.find((x) => x.phase === 'da' || x.phase === 'nase');
    if (g && g.wer !== 'roboter') runde.druecke(g.taste);
    return runde.gaeste.some((x) => x.phase === 'wartet');
  });
  return runde;
}

describe('halten und tippen', () => {
  test.each(ALLE_SAETZE)('%s: während des Haltens schaut ein zweiter heraus, an einer Taste, die daneben geht', (_name, satz) => {
    for (let saat = 1; saat <= 10; saat++) {
      const { runde, ereignisse } = spiele('zuzweit', { reaktionMs: () => 550 }, saat, satz);
      expect(zaehle(ereignisse, 'aufgegessen'), `Saat ${saat}`).toBeGreaterThanOrEqual(3);
      let gehalten: Taste | undefined;
      let dazu = 0;
      for (const e of ereignisse) {
        if (e.art === 'haelt') gehalten = e.gast.taste;
        if (e.art === 'aufgegessen') gehalten = undefined;
        if (e.art === 'auftauchen' && gehalten) expect(satz.neben(gehalten)).toContain(e.gast.taste);
        if (e.art === 'treffer' && e.zuZweit) dazu++;
      }
      expect(dazu).toBeGreaterThanOrEqual(6);
      expect(werteAus(runde).quote).toBe(1);
    }
  });

  test('gehalten werden nur die Lauftasten', () => {
    expect(new Satz('links').haltbar).toEqual(['A', 'D']);
    for (const id of ['pfeile', 'rechts']) expect(new Satz(id).haltbar).toEqual(['LINKS', 'RECHTS']);
  });

  test('die Leertaste kommt beim Laufen besonders oft', () => {
    let leer = 0;
    let andere = 0;
    for (let saat = 1; saat <= 20; saat++) {
      const { ereignisse } = spiele('zuzweit', { reaktionMs: () => 550 }, saat, new Satz('pfeile', true));
      for (const e of ereignisse) if (e.art === 'treffer' && e.zuZweit) e.gast.taste === LEERTASTE ? leer++ : andere++;
    }
    expect(leer / (leer + andere)).toBeGreaterThan(0.22);
    expect(leer / (leer + andere)).toBeLessThan(0.5);
  });

  test('loslassen: Das Blatt bleibt, noch einmal halten geht ohne Strafe und ohne neue Punkte', () => {
    const runde = mitHalter();
    const halter = runde.gaeste.find((g) => g.phase === 'wartet')!;
    runde.druecke(halter.taste);
    expect(runde.gehalten).toBe(halter.taste);
    const { punkte } = runde;
    runde.lasse(halter.taste);
    runde.druecke(halter.taste);
    expect(runde.punkte).toBe(punkte);
    for (let i = 0; i < 20; i++) runde.schritt(50);
    const blatt = halter.blatt!;
    expect(blatt).toBeLessThan(1);
    runde.lasse(halter.taste);
    for (let i = 0; i < 10; i++) runde.schritt(50);
    expect(halter.phase).toBe('wartet');
    expect(halter.blatt).toBe(blatt);
    runde.druecke(halter.taste);
    expect(halter.phase).toBe('haelt');
    expect(runde.punkte).toBe(punkte);
  });

  test('wer nach dem Loslassen nicht mehr will, hat niemanden verpasst', () => {
    const runde = mitHalter();
    const halter = runde.gaeste.find((g) => g.phase === 'wartet')!;
    runde.druecke(halter.taste);
    runde.schritt(100);
    runde.lasse(halter.taste);
    const verpasst = runde.verpasst;
    bis(runde, () => !runde.gaeste.includes(halter));
    expect(runde.verpasst).toBe(verpasst);
  });

  test('wer nur tippt und nie hält, kommt trotzdem gut durch', () => {
    const { runde } = spiele('zuzweit', { reaktionMs: () => 600, haelt: false });
    expect(werteAus(runde).quote).toBe(1);
    expect(runde.punkte).toBeGreaterThan(1000);
  });

  test('in den anderen Stufen will niemand gehalten werden', () => {
    for (const id of ['mit', 'ohne']) expect(zaehle(spiele(id, { reaktionMs: () => 600 }).ereignisse, 'haelt')).toBe(0);
  });
});
