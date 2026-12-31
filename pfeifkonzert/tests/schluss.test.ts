import { describe, expect, it } from 'vitest';
import HINWEISE from '../daten/hinweise.json';
import T from '../daten/texte/schluss.json';
import M from '../daten/texte/mai.json';
import WERTE from '../daten/werte.json';
import { toeneVon } from '../src/welt/melodien';
import { neuerStand, type Stand } from '../src/welt/stand';
import type { Wer, Zauber } from '../src/welt/typen';
import { Testspieler } from './Testspieler';
import { bisZurLetztenStille, durchsKonzert, leise, mitDemC, schluss } from './wege-schluss';

const ZAUBER: Zauber[] = ['auf', 'zu', 'hell', 'finster', 'leicht', 'schwer', 'hart', 'weich', 'laut', 'leise'];
const FIGUREN: Wer[] = ['muffin', 'brownie'];

const zweiter = (s: Testspieler): Testspieler => {
  const neu = new Testspieler(s.wer, 1, structuredClone(s.gespeichert ?? s.welt.stand) as Stand);
  neu.fertig();
  return neu;
};

function antwort(s: Testspieler, zauber: Zauber): string[] {
  const ab = s.gesagt.length;
  for (const ton of toeneVon(s.welt.melodien, zauber)) s.tu({ ton });
  for (let i = 0; i < 60 * 15 && s.gesagt.length === ab; i++) s.tu();
  if (!s.welt.wartetAufWeiter) for (let i = 0; i < 20; i++) s.tu();
  return s.gesagt.slice(ab);
}

const toene = (s: Testspieler) => s.ereignisse.flatMap((e) => (e.art === 'ton' || e.art === 'summ' ? [`${e.art} ${e.nr}`] : []));

describe('Schluss: die Lösung', () => {
  for (const wer of FIGUREN) {
    it(`${wer}: Stab in die Uhr, Pfeifkonzert, sechs Gongs, LEISE, Heu`, () => {
      const s = mitDemC(wer);
      expect(s.welt.tonzahl).toBe(7);
      const gepfiffen = bisZurLetztenStille(s);
      // Jeden zweiten Ton pfeift man selber, den achten auch.
      expect(gepfiffen).toEqual([0, 2, 4, 6, 7]);
      // Zuerst klingt der Haken, dann acht Töne im Wechsel, den achten beide zusammen.
      expect(toene(s).slice(-10)).toEqual(['summ 7', 'ton 0', 'summ 1', 'ton 2', 'summ 3', 'ton 4', 'summ 5', 'ton 6', 'ton 7', 'summ 7']);
      expect(s.welt.geloest('pfeifkonzert')).toBe(true);
      expect(s.welt.tonzahl).toBe(8);
      expect(s.gesagt).toContain(T.gongs);
      expect(s.welt.geloest('leise')).toBe(false);
      leise(s);
      durchsKonzert(s);
      expect(s.welt.geloest('schluss')).toBe(true);
      expect(s.welt.raum.id).toBe('feierabend');
      expect(s.ereignisse.filter((e) => e.art === 'durch')).toHaveLength(1);
      expect(s.gespeichert!.geloest).toContain('schluss');
      expect(s.gespeichert!.raum).toBe('feierabend');
      expect(s.gesagt).toContain('HEU!');
      expect(s.welt.musik()).toBe('schluss');
    });

    it(`${wer}: Die Uhr wartet, so lange es dauert`, () => {
      const s = mitDemC(wer);
      s.waehle('uhr');
      s.tu({ stupsen: true });
      for (let i = 0; i < 60 * 60 && s.welt.erwartet === undefined; i++) s.tu(s.welt.wartetAufWeiter ? { weiter: true } : {});
      expect(s.welt.musik()).toBeNull();
      s.warte(600);
      expect(s.welt.erwartet).toBe(0);
      // Daneben gegriffen ändert nichts.
      s.tu({ ton: 3 });
      s.tu({ ton: 5 });
      expect(s.welt.erwartet).toBe(0);
      durchsKonzert(s);
      s.warte(600);
      expect(s.welt.geloest('leise')).toBe(false);
      leise(s);
      durchsKonzert(s);
      expect(s.welt.geloest('schluss')).toBe(true);
    });

    it(`${wer}: geht mit jeder Saat`, () => {
      for (let saat = 2; saat < 20; saat++) {
        const s = mitDemC(wer, saat);
        schluss(s);
        durchsKonzert(s);
        expect(s.welt.geloest('schluss'), `Saat ${saat}`).toBe(true);
      }
    });
  }

  it('ein Heft, das beim Konzert offen ist, geht an seinem Ende zu', () => {
    const s = mitDemC('muffin');
    s.waehle('uhr');
    s.tu({ stupsen: true });
    for (let i = 0; i < 60 * 60 && s.welt.erwartet === undefined; i++) s.tu(s.welt.wartetAufWeiter ? { weiter: true } : {});
    s.tu({ heft: true });
    expect(s.welt.heft.offen).toBe(true);
    // Weitergepfiffen wird auch bei offenem Heft.
    for (let i = 0; i < 60 * 240 && s.welt.laeuftSzene; i++) {
      const w = s.welt;
      if (w.erwartet !== undefined) s.tu({ ton: w.erwartet });
      else s.tu(w.wartetAufWeiter ? { weiter: true } : {});
    }
    expect(s.welt.geloest('pfeifkonzert')).toBe(true);
    expect(s.welt.heft.offen).toBe(false);
  });

  it('beim Jubel steht Muffin frei vor der Uhr, auch nach dem Neuladen', () => {
    const s = mitDemC('brownie');
    bisZurLetztenStille(s);
    const [muffin, asseln] = [s.welt.figuren.muffin.x, s.welt.ding('asselreihe')!];
    // Die Asselreihe ist 300 breit, links von ihr muss er stehen.
    expect(muffin + 18).toBeLessThan(asseln.x - 150);
    s.neuLaden();
    expect(s.welt.figuren.muffin.x).toBe(muffin);
  });

  it('das tiefe C gilt auch als das hohe', () => {
    const s = mitDemC('muffin');
    s.waehle('uhr');
    s.tu({ stupsen: true });
    for (let i = 0; i < 60 * 240 && s.welt.laeuftSzene; i++) {
      const w = s.welt;
      if (w.erwartet !== undefined) s.tu({ ton: w.erwartet === 7 ? 0 : w.erwartet });
      else s.tu(w.wartetAufWeiter ? { weiter: true } : {});
    }
    expect(s.welt.geloest('pfeifkonzert')).toBe(true);
  });
});

describe('Schluss: Brownie ist leise', () => {
  it('ab dem hohen C ohne Rufzeichen, bis zum HEU!', () => {
    const s = mitDemC('brownie');
    const ab = s.gesagt.length;
    schluss(s);
    durchsKonzert(s);
    const seit = s.ereignisse.flatMap((e) => (e.art === 'sagt' ? [e] : [])).slice(ab);
    const heu = seit.findIndex((e) => e.wer === 'brownie' && e.text === 'HEU!');
    expect(heu).toBeGreaterThan(0);
    for (const e of seit.slice(0, heu)) if (e.wer === 'brownie') expect(e.text).not.toContain('!');
  });
});

describe('Schluss: Neuladen', () => {
  for (const wer of FIGUREN) {
    it(`${wer}: mitten im Pfeifkonzert geht es vor der Uhr wieder los`, () => {
      const s = mitDemC(wer);
      s.waehle('uhr');
      s.tu({ stupsen: true });
      for (let i = 0; i < 60 * 60 && s.welt.erwartet === undefined; i++) s.tu(s.welt.wartetAufWeiter ? { weiter: true } : {});
      const stand = s.gespeichert ?? s.welt.stand;
      expect(stand.geloest).not.toContain('c2-in-die-uhr');
      const neu = new Testspieler(wer, 1, structuredClone(stand));
      neu.fertig();
      schluss(neu);
      durchsKonzert(neu);
      expect(neu.welt.geloest('schluss')).toBe(true);
    });

    it(`${wer}: nach dem Konzert wartet die Uhr auch nach dem Neuladen`, () => {
      const s = mitDemC(wer);
      bisZurLetztenStille(s);
      const neu = zweiter(s);
      expect(neu.welt.geloest('pfeifkonzert')).toBe(true);
      expect(neu.welt.raum.id).toBe('vorzimmer');
      expect(neu.welt.x).toBe(s.welt.x);
      expect(neu.welt.figur.y ?? neu.welt.hoehe(neu.welt.x)).toBe(s.welt.figur.y ?? s.welt.hoehe(s.welt.x));
      expect(neu.welt.dinge()).toHaveLength(s.welt.dinge().length);
      leise(neu);
      durchsKonzert(neu);
      expect(neu.welt.geloest('schluss')).toBe(true);
    });

    it(`${wer}: nach dem Abspann sitzen beide beim Heu`, () => {
      const s = mitDemC(wer);
      schluss(s);
      durchsKonzert(s);
      const neu = zweiter(s);
      expect(neu.welt.raum.id).toBe('feierabend');
      // Sie sitzen nebeneinander, nicht aufeinander.
      expect(Math.abs(neu.welt.figuren.muffin.x - neu.welt.figuren.brownie.x)).toBeGreaterThan(30);
      const ab = neu.gesagt.length;
      neu.stupse('heu');
      expect(neu.gesagt.length).toBeGreaterThan(ab);
      expect(neu.welt.raum.id).toBe('feierabend');
    });
  }
});

describe('Schluss: jedes Ziel antwortet', () => {
  for (const wer of FIGUREN) {
    for (const name of ['mit dem hohen C', 'wenn die Uhr wartet']) {
      it(`${wer}, ${name}: auf jede Melodie genau eine Antwort`, () => {
        const von = mitDemC(wer);
        if (name === 'wenn die Uhr wartet') bisZurLetztenStille(von);
        // Vor der Uhr sind die anderen Ziele die des Vorzimmers, hier zählt, was der Schluss ändert.
        const ziele = name === 'mit dem hohen C' ? ['uhr'] : von.welt.alleZiele().map((z) => z.id);
        expect(ziele.length).toBeGreaterThan(0);
        for (const ziel of ziele) {
          for (const zauber of ZAUBER) {
            const s = zweiter(von);
            s.waehle(ziel);
            expect(antwort(s, zauber), `${ziel} ${zauber}`).toHaveLength(1);
          }
        }
      });
    }

    it(`${wer}: Wer vorher noch herumpfeift, kommt trotzdem ans Ende`, () => {
      const von = mitDemC(wer);
      const ziele = von.welt.alleZiele().filter((z) => !z.ausgang && z.id !== 'kellertuer' && z.id !== 'spalt' && z.id !== 'tuer-kueche');
      for (const [i, ziel] of ziele.entries()) {
        von.waehle(ziel.id);
        von.pfeife(ZAUBER[i % ZAUBER.length]);
      }
      expect(von.welt.raum.id).toBe('vorzimmer');
      schluss(von);
      durchsKonzert(von);
      expect(von.welt.geloest('schluss')).toBe(true);
    });
  }
});

describe('Schluss: die Hinweise', () => {
  const hinweise = HINWEISE as unknown as Record<string, Record<string, string[] | string>>;
  const warten = (s: Testspieler) => s.warte(WERTE.hinweise.sekunden + 4);

  for (const wer of FIGUREN) {
    it(`${wer}: zur Uhr, beim Konzert und für LEISE`, () => {
      const s = mitDemC(wer);
      expect(s.welt.hinweise.aktuell()?.id).toBe('c2-in-die-uhr');
      for (const satz of hinweise['c2-in-die-uhr'][wer] as string[]) {
        warten(s);
        expect(s.gesagt).toContain(satz);
      }
      s.waehle('uhr');
      s.tu({ stupsen: true });
      for (let i = 0; i < 60 * 60 && s.welt.erwartet === undefined; i++) s.tu(s.welt.wartetAufWeiter ? { weiter: true } : {});
      expect(s.welt.hinweise.aktuell()?.id).toBe('pfeifkonzert');
      expect(s.welt.hinweise.loesung()).toBe(hinweise.pfeifkonzert.loesung);
      warten(s);
      // Zuerst blinkt der Stab stärker, dann pfeift ihn die andere Figur vor.
      expect(s.welt.fluechtig.has('stab-stark')).toBe(true);
      const ab = s.ereignisse.length;
      warten(s);
      expect(s.ereignisse.slice(ab).some((e) => e.art === 'summ' && e.nr === s.welt.erwartet)).toBe(true);
      durchsKonzert(s);
      const id = wer === 'muffin' ? 'leise-uhr' : 'leise-alle';
      expect(s.welt.hinweise.aktuell()?.id).toBe(id);
      for (const satz of hinweise[id][wer] as string[]) {
        warten(s);
        expect(s.gesagt).toContain(satz);
      }
      expect(s.welt.hinweise.loesung()).not.toMatch(/[{}]/);
    });
  }
});

describe('Im Mai', () => {
  for (const wer of FIGUREN) {
    it(`läuft für ${wer} durch bis zur Figurenwahl`, () => {
      const stand = neuerStand(1);
      stand.raum = 'mai';
      const s = new Testspieler(wer, 1, stand);
      s.fertig();
      expect(s.gesagt).toEqual([M.behalt[1], ...M.frage.map((f) => f[1]), M.morgen[1], M.zu[1]]);
      expect(s.ereignisse.filter((e) => e.art === 'hinaus')).toHaveLength(1);
      // Die Welt läuft noch ein paar Schritte, bis die Figurenwahl da ist.
      s.warte(5);
      expect(s.ereignisse.filter((e) => e.art === 'gespeichert')).toEqual([]);
    });
  }
});
