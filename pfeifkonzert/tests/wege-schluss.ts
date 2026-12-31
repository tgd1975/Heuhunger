import { neuerStand, type Stand } from '../src/welt/stand';
import type { Wer, Zauber } from '../src/welt/typen';
import { Testspieler } from './Testspieler';

/**
 * Dachboden und Schluss: Sprung mit gesetztem Stand (Garten, Stiege und Treffen baut wer anderer),
 * und die Wege von dort, über dieselben Eingaben wie ein Mensch.
 */

const ANFANG = ['pfiff', 'hut', 'stab-c', 'stab-d', 'stab-e', 'klangstaebe', 'heft', 'zu'];
const BISHER: Record<Wer, { geloest: string[]; merker: string[] }> = {
  muffin: {
    geloest: [
      ...['kellertuer', 'licht', 'berg', 'lade', 'stab-f', 'f-in-die-uhr', 'treffen-1'],
      ...['flocken-hart', 'eis-weich', 'h-geholt', 'stab-h', 'h-in-die-uhr', 'treffen-2', 'cafe'],
    ],
    merker: ['aufgeteilt', 'keller-begruesst'],
  },
  brownie: {
    geloest: [
      ...['kaefer-auf', 'platz', 'kraehen-im-schnee', 'g-geholt', 'stab-g', 'g-in-die-uhr', 'treffen-1'],
      ...['asseln', 'a-geholt', 'stab-a', 'a-in-die-uhr', 'treffen-2', 'cafe'],
    ],
    merker: ['aufgeteilt', 'muffin-gekichert', 'im-garten'],
  },
};

/** So kommt man die Stiege hinauf: vor der Tür zum Dachboden, mit allen Melodien im Heft */
export function vorDemDachboden(wer: Wer, saat = 1): Stand {
  const stand = neuerStand(saat);
  stand.raum = 'dachboden';
  stand.von = 'stiege';
  stand.geloest = [...ANFANG, ...BISHER[wer].geloest];
  stand.merker = [...BISHER[wer].merker];
  stand.heft = { gelernt: ['auf', 'hell', 'leicht', 'hart', 'laut'], rueck: ['zu'], woerter: ['cafe'], wirkungen: [] };
  return stand;
}

export function aufDemDachboden(wer: Wer, saat = 1): Testspieler {
  const s = new Testspieler(wer, saat, vorDemDachboden(wer, saat));
  s.fertig();
  return s;
}

/** Mit dem hohen C zurück im Vorzimmer */
export function mitDemC(wer: Wer, saat = 1): Testspieler {
  const stand = vorDemDachboden(wer, saat);
  stand.raum = 'vorzimmer';
  stand.geloest.push(...(wer === 'muffin' ? ['dach-laterne', 'dach-luke', 'dach-nest'] : ['bilch-finster', 'bilch-zu', 'bilch-weich']), 'bilch', 'stab-c2');
  stand.merker.push('bilch-begruesst', 'sterne-weg', ...(wer === 'muffin' ? ['hut-ab'] : ['laterne-genommen']));
  const s = new Testspieler(wer, saat, stand);
  s.fertig();
  return s;
}

export type Handgriff = [ziel: string, zauber: Zauber];

export const DREI: Record<Wer, Handgriff[]> = {
  muffin: [
    ['laterne', 'finster'],
    ['luke', 'zu'],
    ['nest', 'weich'],
  ],
  brownie: [
    ['bilch', 'finster'],
    ['bilch', 'zu'],
    ['bilch', 'weich'],
  ],
};

/** D-A-C-H und C-H-E-F, als Klangstäbe von links gezählt */
export const WORT: Record<Wer, number[]> = { muffin: [1, 5, 0, 6], brownie: [0, 6, 2, 3] };

export function handgriff(s: Testspieler, [ziel, zauber]: Handgriff): void {
  s.waehle(ziel);
  s.pfeife(zauber);
}

/** Alle sechs Reihenfolgen */
export function reihenfolgen<T>([a, b, c]: T[]): T[][] {
  return [
    [a, b, c],
    [a, c, b],
    [b, a, c],
    [b, c, a],
    [c, a, b],
    [c, b, a],
  ];
}

export function dachbodenKapitel(s: Testspieler, reihenfolge = DREI[s.wer]): void {
  for (const griff of reihenfolge) handgriff(s, griff);
  s.tippe(WORT[s.wer]);
}

/** Weiterdrücken, und wartet die Uhr auf einen Ton, ihn pfeifen. Endet, wenn die Szene aus ist. */
export function durchsKonzert(s: Testspieler, gepfiffen: number[] = []): number[] {
  for (let i = 0; i < 60 * 240; i++) {
    const w = s.welt;
    if (w.erwartet !== undefined) {
      gepfiffen.push(w.erwartet);
      s.tu({ ton: w.erwartet });
    } else if (w.wartetAufWeiter) s.tu({ weiter: true });
    else if (w.laeuftSzene) s.tu();
    else return gepfiffen;
  }
  throw new Error('Die Szene hört nicht auf.');
}

/** Den achten Stab hintragen: Alles bis dorthin, wo die Uhr auf LEISE wartet. */
export function bisZurLetztenStille(s: Testspieler): number[] {
  s.waehle('uhr');
  s.tu({ stupsen: true });
  return durchsKonzert(s);
}

export function leise(s: Testspieler): void {
  if (s.wer === 'muffin') s.waehle('uhr');
  s.pfeife('leise');
}

export function schluss(s: Testspieler): void {
  bisZurLetztenStille(s);
  leise(s);
}
