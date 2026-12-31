import { describe, expect, it } from 'vitest';
import GERAEUSCHE from '../daten/geraeusche.json';
import WERTE from '../daten/werte.json';
import AMT from '../daten/texte/keller-brownie.json';
import STIEGE from '../daten/texte/stiege.json';
import { BUCHSTABEN, PAARE, RUECKSEITE, toeneVon, wuerfle } from '../src/welt/melodien';
import type { Stand } from '../src/welt/stand';
import type { Wer } from '../src/welt/typen';
import { brich } from '../src/welt/zeilen';
import { vorDemAmt, vorDerStiege } from './staende';
import { Testspieler } from './Testspieler';

/** Im Amt und auf der Stiege: Auf keine Melodie kommt Stille oder zweimal etwas. */

const toene = (wort: string): number[] => [...wort].map((b) => BUCHSTABEN.indexOf(b));

const RUFE: [string, number[]][] = [
  ...PAARE.flatMap((paar) => [paar, RUECKSEITE[paar]]).map((z): [string, number[]] => [z, toeneVon(wuerfle(1), z)]),
  ...['CAFE', 'DACH', 'CHEF', 'HAHA', 'AFFE', 'GAGA', 'CDEF', 'CAFD', 'CCCC'].map((w): [string, number[]] => [w, toene(w)]),
];

/** Alle acht Stäbe, damit auf der Stiege jede Melodie zu pfeifen ist */
const alleToene = (stand: Stand): Stand => ({ ...stand, geloest: [...stand.geloest, 'stab-f', 'stab-g', 'stab-a', 'stab-h', 'stab-c2'] });

interface Lage {
  name: string;
  wer: Wer;
  stand: () => Stand;
  ziele: string[];
  vor?: (s: Testspieler) => void;
}

const amt = (mehr: string[] = []): Stand => {
  const stand = vorDemAmt();
  // Ohne „stab-a“ zu setzen: Das A holt man sich hier.
  stand.geloest = [...stand.geloest, 'stab-f', 'stab-g', 'stab-h', 'stab-c2', ...mehr];
  return stand;
};

const VOR = ['kellerstiege', 'birne', 'asseln', 'schalter1', 'schalter2', 'schalter3', 'asselreihe', 'wand', 'selbst'];

const LAGEN: Lage[] = [
  { name: 'Amt, alle schlafen', wer: 'brownie', stand: amt, ziele: VOR },
  { name: 'Amt, Oberassel hart', wer: 'brownie', stand: () => amt(['asseln']), ziele: [...VOR, 'oberassel', 'formular'] },
  { name: 'Amt, bewilligt', wer: 'brownie', stand: () => amt(['asseln', 'a-geholt']), ziele: [...VOR, 'oberassel', 'formular'] },
  ...(['muffin', 'brownie'] as const).flatMap((wer): Lage[] => {
    const eigene = wer === 'brownie' ? ['selbst'] : [];
    const stiege = (mehr: string[] = []): Stand => {
      const stand = alleToene(vorDerStiege(wer));
      stand.geloest.push(...mehr);
      return stand;
    };
    const hinauf = (s: Testspieler): void => s.geh(s.welt.dingDaten('masche').x);
    return [
      { name: `Stiege unten, ${wer}`, wer, stand: stiege, ziele: ['hinunter', 'stufen', ...eigene] },
      { name: `vor dem Netz, ${wer}`, wer, stand: stiege, vor: hinauf, ziele: ['stufen', 'netz', 'masche', ...eigene] },
      { name: `Netz offen, ${wer}`, wer, stand: () => stiege(['cafe']), ziele: ['hinunter', 'stufen', 'netz', 'masche', 'tuer', ...eigene] },
    ];
  }),
];

function hin(lage: Lage, ziel: string): Testspieler {
  const s = new Testspieler(lage.wer, 1, lage.stand());
  s.fertig();
  lage.vor?.(s);
  s.waehle(ziel);
  // Ein Spruch von vorhin soll nicht mitzählen.
  s.warte(8);
  return s;
}

describe('Antworten', () => {
  for (const lage of LAGEN) {
    it(`${lage.name}: jedes Ziel gibt auf jede Melodie genau eine Antwort`, () => {
      for (const ziel of lage.ziele) {
        for (const [name, melodie] of RUFE) {
          const s = hin(lage, ziel);
          // Was noch nicht in der Uhr hängt, bleibt stumm: Das A holt man sich erst im Amt.
          if (!melodie.every((t) => s.welt.hatTon(t))) continue;
          const ab = s.ereignisse.length;
          for (const ton of melodie) s.tu({ ton });
          const gesagt = s.ereignisse.slice(ab).filter((e) => e.art === 'sagt');
          const wo = `${ziel} auf ${name}`;
          // Entweder ein Spruch oder eine Szene, die dann selber redet.
          if (s.welt.laeuftSzene) expect(gesagt.length, wo).toBeLessThanOrEqual(1);
          else expect(gesagt.length, wo).toBe(1);
          s.fertig();
          expect(s.welt.laeuftSzene, wo).toBe(false);
        }
      }
    });

    it(`${lage.name}: jedes Ziel lässt sich stupsen, und jedes Geräusch gibt es`, () => {
      for (const ziel of lage.ziele.filter((z) => z !== 'selbst')) {
        const s = hin(lage, ziel);
        const ab = s.ereignisse.length;
        for (let i = 0; i < 3 && s.welt.ziel?.id === ziel; i++) {
          s.tu({ stupsen: true });
          s.fertig();
        }
        const neu = s.ereignisse.slice(ab);
        const hinaus = ['kellerstiege', 'hinunter', 'tuer'].includes(ziel);
        expect(hinaus || neu.some((e) => e.art === 'sagt'), ziel).toBe(true);
        for (const e of s.ereignisse) if (e.art === 'klang') expect(GERAEUSCHE, e.name).toHaveProperty(e.name);
      }
    });
  }
});

describe('Texte', () => {
  const alle = (wert: unknown): string[] =>
    typeof wert === 'string' ? [wert] : typeof wert === 'object' && wert ? Object.values(wert).flatMap(alle) : [];

  it('passen in drei Zeilen', () => {
    for (const text of [...alle(AMT), ...alle(STIEGE)]) expect(brich(text, WERTE.blase.zeichen).length, text).toBeLessThanOrEqual(WERTE.blase.zeilen);
  });
});
