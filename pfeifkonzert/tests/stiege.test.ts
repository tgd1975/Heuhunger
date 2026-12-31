import { describe, expect, it } from 'vitest';
import { BUCHSTABEN, toeneVon } from '../src/welt/melodien';
import { fastCafe, stufe } from '../src/raeume/stiege';
import type { Wer } from '../src/welt/typen';
import { vorDerStiege } from './staende';
import { Testspieler } from './Testspieler';

const FIGUREN = ['muffin', 'brownie'] as const;

const neu = (wer: Wer, saat = 1): Testspieler => {
  const s = new Testspieler(wer, saat, vorDerStiege(wer, saat));
  s.fertig();
  return s;
};

const toene = (wort: string): number[] => [...wort].map((b) => BUCHSTABEN.indexOf(b));

/** Hinauf, bis Frau Masche alles gesagt hat */
const zurMasche = (s: Testspieler): void => {
  s.geh(s.welt.dingDaten('masche').x);
  expect(s.welt.gemerkt('masche-gefragt')).toBe(true);
};

/** Was zu sehen ist, die Nadeln klappern immer */
const bild = (s: Testspieler): string[] => s.welt.dinge().map((d) => `${d.name} ${d.zustand?.replace(/strickt\d/, 'strickt')} ${d.x} ${d.y}`);

describe('Kapitel 3: die Stiege', () => {
  for (const wer of FIGUREN) {
    it(`${wer} kommt mit CAFE vorbei und durch die Tür`, () => {
      const s = neu(wer);
      expect(s.welt.musik()).toBe('stiege');
      expect(s.welt.begleiter).toBeUndefined();
      expect(s.welt.figuren[s.welt.andere].da).toBe(false);
      s.stiege();
      expect(s.welt.geloest('cafe')).toBe(true);
      expect(s.welt.kann('laut')).toBe(true);
      // LEISE bleibt im Heft leer, bis man es selbst pfeift.
      expect(s.welt.stand.heft.rueck).not.toContain('leise');
      expect(s.welt.stand.heft.woerter).toContain('cafe');
      expect(s.gesagt).toContain('UND SEI NETT ZU IHM.');
      expect(s.gesagt).toContain(wer === 'muffin' ? 'DÜRFTE ICH VORBEI?' : 'HIER GIBT ES NUR MICH, SCHATZERL.');
      expect(s.gesagt).toContain(wer === 'muffin' ? 'EIN CAFE.' : 'DANN EIN CAFE!');
      expect(s.gesagt).not.toContain(wer === 'muffin' ? 'EIN NETZ!' : 'DÜRFTE ICH VORBEI?');
      // Oben steht die Tür offen: Dahinter wartet der Dachboden.
      s.stupse('tuer');
      expect(s.gesagt).toContain(wer === 'muffin' ? 'DAHINTER IST ER.' : "AUFGEHT'S!");
      expect(s.welt.raum.id === 'dachboden' || s.ereignisse.some((e) => e.art === 'anschluss' && e.raum === 'dachboden')).toBe(true);
    });

    it(`${wer} steht nach der Begrüßung gleich richtig zum Pfeifen`, () => {
      const s = neu(wer);
      zurMasche(s);
      // Ohne einen Schritt mehr: Muffin am Netz, Brownie bei Frau Masche.
      expect(s.welt.ziel?.id).toBe(wer === 'muffin' ? 'netz' : 'masche');
    });

    it(`${wer} hört jede Stufe beim Drauftreten`, () => {
      const s = neu(wer);
      const ab = s.ereignisse.length;
      s.geh(130);
      const gehoert = () => s.ereignisse.slice(ab).flatMap((e) => (e.art === 'summ' ? [e.nr] : []));
      expect(gehoert()).toEqual([0, 1, 2]);
      s.geh(20);
      expect(gehoert()).toEqual([0, 1, 2, 1, 0]);
      expect(stufe(20)).toBe(-1);
      expect(stufe(s.welt.dingDaten('tuer').x)).toBe(7);
    });

    it(`${wer} kommt ohne CAFE nicht vorbei, aber immer wieder hinunter`, () => {
      const s = neu(wer);
      zurMasche(s);
      s.geh(320);
      expect(s.welt.x).toBeLessThanOrEqual(222);
      s.geh(0);
      expect(s.welt.raum.id).toBe('vorzimmer');
      // Antippen geht auch.
      const finger = neu(wer);
      finger.stupse('hinunter');
      expect(finger.welt.raum.id).toBe('vorzimmer');
    });

    it(`${wer} zeigt nach dem Neuladen dasselbe Bild`, () => {
      const s = neu(wer);
      s.stiege();
      s.warte(5);
      const vorher = bild(s);
      s.neuLaden();
      expect(bild(s)).toEqual(vorher);
      // Kein zweites Mal dieselbe Begrüßung, und der Weg bleibt frei.
      const ab = s.gesagt.length;
      s.geh(300);
      expect(s.welt.x).toBeGreaterThan(280);
      expect(s.gesagt.slice(ab)).not.toContain('NA ALSO.');
    });
  }

  it('wirkt von ganz unten und auf jedes Ziel', () => {
    for (const ziel of ['hinunter', 'stufen']) {
      const s = neu('muffin');
      s.waehle(ziel);
      s.tippe(toene('CAFE'));
      expect(s.welt.geloest('cafe'), ziel).toBe(true);
    }
    const s = neu('brownie');
    zurMasche(s);
    for (const ziel of ['masche', 'netz', 'stufen']) {
      const nochmal = neu('brownie');
      zurMasche(nochmal);
      nochmal.waehle(ziel);
      nochmal.tippe(toene('CAFE'));
      expect(nochmal.welt.geloest('cafe'), ziel).toBe(true);
    }
  });

  it('antwortet auf drei Töne aus CAFE und einen anderen mit FAST', () => {
    expect(fastCafe(toene('CAFD'))).toBe(true);
    expect(fastCafe(toene('CAFF'))).toBe(true);
    expect(fastCafe(toene('CAFE'))).toBe(false);
    expect(fastCafe(toene('FACE'))).toBe(false);
    expect(fastCafe(toene('CADD'))).toBe(false);
    const s = neu('muffin');
    s.tippe(toene('CAFD'));
    // Vor der Frage ist das nur ein schiefer Pfiff.
    expect(s.gesagt).not.toContain('FAST. DER KAFFEE IST NOCH DÜNN.');
    zurMasche(s);
    s.tippe(toene('CAFD'));
    expect(s.welt.blase).toMatchObject({ wer: 'masche', text: 'FAST. DER KAFFEE IST NOCH DÜNN.' });
  });

  it('beantwortet die Taste K', () => {
    for (const wer of FIGUREN) {
      const s = neu(wer);
      s.tu({ buchstabe: 'K' });
      expect(s.welt.blase).toMatchObject({ wer, text: 'EIN K HAB ICH NICHT. ES GEHT AUCH OHNE.' });
      zurMasche(s);
      s.tu({ buchstabe: 'K' });
      expect(s.welt.blase).toMatchObject({ wer: 'masche', text: 'EIN K HAB ICH NICHT. ES GEHT AUCH OHNE.' });
    }
  });

  it('lässt bei C D E F die Stufen leuchten', () => {
    for (const wer of FIGUREN) {
      const s = neu(wer);
      const ab = s.ereignisse.length;
      for (const ton of toene('CDEF')) s.tu({ ton });
      const licht = new Set<number>();
      for (let i = 0; i < 180; i++) {
        s.tu();
        const d = s.welt.ding('stufenlicht');
        if (d) licht.add(d.x);
      }
      expect(licht.size).toBe(8);
      expect(s.welt.ding('stufenlicht')).toBeUndefined();
      expect(s.ereignisse.slice(ab).filter((e) => e.art === 'summ')).toHaveLength(8);
      expect(s.gesagt).toContain(wer === 'muffin' ? 'DAS IST DIE STIEGE. DIE HAB ICH SCHON.' : 'DAS IST DIE STIEGE! DIE STEHT SCHON DA!');
    }
  });

  it('zupft an den Fäden: erst LAUT, dann rückwärts', () => {
    const s = neu('muffin');
    const ab = s.ereignisse.length;
    s.stiege();
    const gezupft = s.ereignisse.slice(ab).flatMap((e) => (e.art === 'summ' ? [e.nr] : []));
    const laut = toeneVon(s.welt.melodien, 'laut');
    expect(gezupft.slice(-8)).toEqual([...laut, ...[...laut].reverse()]);
  });
});

describe('Hinweise an der Stiege', () => {
  for (const wer of FIGUREN) {
    it(`${wer} hört, wie man CAFE schreibt, wenn es dauert`, () => {
      const s = neu(wer);
      zurMasche(s);
      expect(s.welt.hinweise.aktuell()?.id).toBe('cafe');
      s.warte(48);
      s.warte(48);
      expect(s.gesagt).toContain(wer === 'muffin' ? 'WIE SCHREIBT MAN CAFE?' : 'WIE SCHREIBT MAN CAFE?!');
      expect(s.gesagt).toContain(wer === 'muffin' ? 'DIE STUFEN HABEN BUCHSTABEN. DIE TÖNE AUCH.' : 'C HAB ICH! A HAB ICH AUCH!');
      expect(s.welt.hinweise.loesung()).toBe('PFEIF C A F E.');
    });

    it(`${wer} wird nach dem zweiten Treffen hinaufgeschickt`, () => {
      const stand = vorDerStiege(wer);
      stand.raum = 'vorzimmer';
      stand.von = '';
      const s = new Testspieler(wer, 1, stand);
      s.fertig();
      expect(s.welt.hinweise.aktuell()?.id).toBe('hinauf');
      s.warte(48);
      s.warte(48);
      expect(s.gesagt).toContain(wer === 'muffin' ? 'ZULETZT IST JETZT.' : 'HINAUF! ENDLICH!');
      expect(s.gesagt).toContain(wer === 'muffin' ? 'ACHT STUFEN.' : 'DIE STIEGE! DA!');
    });
  }
});
