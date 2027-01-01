import { describe, expect, it } from 'vitest';
import VORZIMMER from '../daten/texte/vorzimmer.json';
import { Testspieler } from './Testspieler';

describe('Vorspiel', () => {
  for (const wer of ['muffin', 'brownie'] as const) {
    it(`${wer} pfeift, die Oma steht auf, und dann ist es still`, () => {
      const s = new Testspieler(wer);
      expect(s.welt.musik()).toBe('kueche-anfang');
      s.vorspiel();
      expect(s.welt.geloest('pfiff')).toBe(true);
      expect(s.welt.tonzahl).toBe(0);
      expect(s.welt.musik()).toBeNull();
      expect(s.gesagt).toContain('DAS WAR DAS LEISESTE, WAS DU JE GESAGT HAST.');
      expect(s.gesagt).toContain('UND DIE FÜNF MINUTEN KOMMEN NICHT.');
    });
  }
});

describe('Kapitel 1: Muffin im Keller', () => {
  it('geht ganz durch bis zum F in der Uhr', () => {
    const s = new Testspieler('muffin');
    s.bisZumHeft();
    expect(s.welt.tonzahl).toBe(3);
    expect(s.welt.musik()).toBe('haus-3');
    s.muffinKellertuer();
    expect(s.welt.geloest('zu')).toBe(true);
    s.lerneHell();
    s.muffinInDenKeller();
    expect(s.welt.raum.id).toBe('keller');
    expect(s.welt.raum.finster!(s.welt)).toBe(true);
    s.muffinBerg();
    expect(s.welt.geloest('berg')).toBe(true);
    s.muffinLade();
    expect(s.welt.geloest('lade')).toBe(true);
    expect(s.gesagt).toContain('GEFUNDEN IM VORZIMMER. ABGEGEBEN VON: WAR MÜDE.');
    expect(s.gesagt).toContain('SO. UND DAS F KOMMT IN DIE UHR.');
    s.muffinZurUhr();
    expect(s.welt.geloest('stab-f')).toBe(true);
    expect(s.welt.geloest('f-in-die-uhr')).toBe(true);
    // Gleich nach dem F kommt Brownie mit dem G dazu: Jetzt hängen C bis G.
    expect(s.welt.geloest('treffen-1')).toBe(true);
    expect(s.welt.tonzahl).toBe(5);
    expect(s.gesagt).toContain('ICH HAB DAS G! UND KÖRNDLN!');
    expect(s.gesagt).toContain('FORMULARE.');
  });

  it('geht mit jeder Saat', () => {
    for (let saat = 2; saat < 30; saat++) {
      const s = new Testspieler('muffin', saat);
      s.bisZumHeft();
      s.muffinKapitel1();
      expect(s.welt.geloest('f-in-die-uhr'), `Saat ${saat}`).toBe(true);
    }
  });
});

describe('Kapitel 1: Brownie bis zum Spalt', () => {
  it('am Spalt redet der Käfer, solange er noch wach ist', () => {
    const s = new Testspieler('brownie');
    s.bisZumHeft();
    s.brownieKaeferAuf();
    const vorher = s.gesagt.length;
    s.stupse('spalt');
    expect(s.gesagt.slice(vorher)).toEqual([VORZIMMER.surrt]);
    expect(s.welt.raum.id).toBe('vorzimmer');
  });

  it('weckt den Käfer, lernt HELL, probiert es an Muffin aus und will in den Garten', () => {
    const s = new Testspieler('brownie');
    s.bisZumHeft();
    s.brownieBisZumGarten();
    expect(s.welt.geloest('kaefer-auf')).toBe(true);
    expect(s.welt.geloest('zu')).toBe(true);
    expect(s.welt.gemerkt('muffin-gekichert')).toBe(true);
    expect(s.gesagt).toContain('HIHI. ... DAS WAR ICH NICHT.');
    // Den Garten baut jemand anderer: Entweder ist man dort, oder der Anschluss meldet sich.
    expect(s.welt.raum.id === 'garten' || s.ereignisse.some((e) => e.art === 'anschluss' && e.raum === 'garten')).toBe(true);
  });
});
