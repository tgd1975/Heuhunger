import { mitteX, trifft, unten } from '../src/welt/geometrie';
import type { Brocken } from '../src/welt/Brocken';
import type { Wer } from '../src/welt/typen';
import type { Welt } from '../src/welt/Welt';
import { druecke, erkunde, spalte, wuerfel } from './Erkunder';

/** Ein Handgriff im Plan: Diese Figur bringt das Ziel zustande, während die andere stillhält. */
interface Handgriff {
  wer: Wer;
  was: string;
  ziel: (w: Welt) => boolean;
  weite?: (w: Welt) => number;
  /** Darf dabei fressen. Sonst frisst der Zufall dauernd weg, was man noch braucht. */
  frisst?: boolean;
  /** Muss dafür schauen. */
  schaut?: boolean;
  /** Darf misslingen, dann gibt es noch einen anderen Weg. */
  vielleicht?: boolean;
}

/** Ein Abschnitt ist geschafft, sobald `bis` gilt. Vorher werden die offenen Handgriffe der Reihe nach erledigt. */
interface Abschnitt {
  bis: (w: Welt) => boolean;
  griffe: Handgriff[];
}

type Lage = (w: Welt) => boolean;

const an = (zeichen: string): Lage => (w) => w.schalter.some((s) => s.zeichen === zeichen && s.an);
const fertig: Lage = (w) => w.fertig;
/** Oben und unten kann dieselbe Ziffer stehen, das sind zwei Gatter. */
const durch = (ziffer: string, wer: Wer): Lage => (w) => w.gatter.some((g) => g.ziffer === ziffer && g.rastet && (wer === 'muffin') === g.oben > 90);

const geht = (wer: Wer, x: number, was: string, ziel: Lage, mehr: Partial<Handgriff> = {}): Handgriff => ({ wer, was, ziel, weite: (w) => Math.abs(spalte(w, wer) - x) / 3, ...mehr });

const schalter = (wer: Wer, zeichen: string, x: number, frisst = false): Abschnitt => ({
  bis: an(zeichen),
  griffe: [geht(wer, x, `schaltet ${zeichen}`, an(zeichen), { frisst })],
});

/** Muffin sitzt auf der Platte, Brownie geht durch. */
const sitzt = (platte: string, x: number, ziffer: string, tor: number): Abschnitt => ({
  bis: durch(ziffer, 'brownie'),
  griffe: [geht('muffin', x, `setzt sich auf ${platte}`, an(platte)), geht('brownie', tor + 2, `geht durch ${ziffer}`, durch(ziffer, 'brownie'))],
});

/** Der Kohlrabi, der schon unten bei Muffin liegt. */
const unterer = (w: Welt): Brocken | undefined => w.brocken.find((b) => b.art === 'kohlrabi' && !b.weg && b.aufBoden && unten(b) > 150);

/** Brownie holt ihn aus dem Kastl, Muffin schiebt ihn auf die Platte. Liegt er dumm, frisst er ihn auf, und es geht von vorne los. */
const kohlrabi = (platte: string, x: number, kastl: number, ziffer: string, tor: number, werDurch: Wer[]): Abschnitt => {
  const liegt: Lage = (w) => {
    const k = unterer(w);
    return k !== undefined && w.schalter.some((s) => s.zeichen === platte && s.an && trifft(k, s));
  };
  return {
    bis: (w) => werDurch.every((wer) => durch(ziffer, wer)(w)),
    griffe: [
      geht('brownie', kastl, 'holt den Kohlrabi', (w) => unterer(w) !== undefined),
      {
        wer: 'muffin', was: 'schiebt den Kohlrabi auf die Platte', ziel: liegt, vielleicht: true,
        weite: (w) => {
          const k = unterer(w);
          return k ? Math.abs(mitteX(k) / 16 - 0.5 - x) + Math.abs(spalte(w, 'muffin') - (mitteX(k) / 16 - 2)) / 3 : 99;
        },
      },
      ...werDurch.map((wer) => geht(wer, tor + 2, `geht durch ${ziffer}`, durch(ziffer, wer), { vielleicht: true })),
      {
        wer: 'muffin', was: 'frisst den Kohlrabi auf', frisst: true, ziel: (w) => unterer(w) === undefined,
        weite: (w) => (unterer(w) ? Math.abs(mitteX(unterer(w)!) - mitteX(w.hole('muffin')!)) / 32 : 0),
      },
    ],
  };
};

/** Brownie stellt sich vor die hohle Strecke, Muffin schaut, und solange es leuchtet, geht sie hinüber. */
const hinueber = (vor: number, ab: number, x: number, bis: Lage): Abschnitt => ({
  bis: (w) => bis(w) || spalte(w, 'brownie') > ab,
  griffe: [
    geht('brownie', vor, `stellt sich vor ${vor}`, (w) => Math.abs(spalte(w, 'brownie') - vor) < 2 && w.hole('brownie')!.aufBoden),
    { wer: 'muffin', was: 'schaut', schaut: true, ziel: (w) => w.sondiert > 9 },
    geht('brownie', x, `geht bis ${ab}`, (w) => bis(w) || spalte(w, 'brownie') > ab, { vielleicht: true }),
  ],
});

const amHeu = (wer: Wer): Lage => (w) => w.fertig || w.ziele.some((z) => trifft(w.hole(wer)!, z));
const heim = (x: number): Abschnitt => ({
  bis: (w) => w.fertig,
  griffe: [geht('muffin', x, 'geht zum Heu', amHeu('muffin')), geht('brownie', x, 'geht zum Heu', amHeu('brownie'))],
});

/** Was in welcher Reihenfolge geschehen muss. Die Tasten dazu findet der Löser selbst, von jeder Lage aus. */
export const PLAENE: Record<string, Abschnitt[]> = {
  'z1-1': [schalter('muffin', 'r', 29), schalter('brownie', 'h', 38), heim(55)],
  'z1-2': [sitzt('a', 12, '1', 15), kohlrabi('b', 29, 23, '2', 34, ['muffin']), sitzt('c', 46, '3', 47), schalter('brownie', 'h', 51), heim(61)],
  'z1-3': [
    hinueber(17, 34, 37, an('h')), schalter('brownie', 'h', 37), schalter('muffin', 'r', 55),
    hinueber(17, 34, 37, an('i')), hinueber(52, 71, 73, an('i')), schalter('brownie', 'i', 73),
    // Ist sie noch einmal umgekehrt, muss er noch einmal schauen.
    hinueber(17, 34, 37, fertig), hinueber(52, 71, 73, fertig), heim(78),
  ],
  'z1-4': [
    schalter('muffin', 'r', 29, true), kohlrabi('a', 43, 37, '2', 48, ['muffin', 'brownie']),
    schalter('muffin', 's', 70, true), schalter('brownie', 'h', 75), heim(81),
  ],
};

/** Spielt das Level von dieser Lage aus weiter, höchstens so viele Abschnitte. Wirft einen Fehler, wenn es nicht mehr geht. */
export function loese(start: Welt, abschnitte?: number, runden = 4000): Welt {
  let w = start;
  for (const a of PLAENE[start.level.id].slice(0, abschnitte)) {
    for (let versuch = 0; !a.bis(w); versuch++) {
      if (versuch > 12) throw new Error(`${w.level.id}: Abschnitt endet nicht (${a.griffe.map((g) => g.was).join(', ')}). ${ort(w)}`);
      for (const g of a.griffe) {
        if (a.bis(w)) break;
        const { gefunden } = erkunde(w, { ...g, ohne: [...(g.frisst ? [] : ['fressen' as const]), ...(g.schaut ? [] : ['sinn' as const])], runden: g.vielleicht ? runden / 8 : runden, saat: 11 + versuch });
        if (gefunden) w = gefunden;
        else if (!g.vielleicht) throw new Error(`${w.level.id}: ${g.wer} ${g.was}: geht nicht. ${ort(w)}`);
      }
    }
  }
  return w;
}

export function ort(w: Welt): string {
  const futter = w.brocken.filter((b) => !b.weg && b.art === 'kohlrabi').map((b) => `Kohlrabi${b.stufe}@${(mitteX(b) / 16 - 0.5).toFixed(1)}/${(unten(b) / 16).toFixed(1)}`);
  return [
    ...w.figuren.map((f) => `${f.wer} S${spalte(w, f.wer).toFixed(1)} Z${(unten(f) / 16).toFixed(1)}`),
    ...futter,
    w.schalter.map((s) => s.zeichen + (s.an ? '+' : '-')).join(' '),
    w.gatter.map((g) => g.ziffer + (g.rastet ? '+' : '-')).join(' '),
  ].join(' | ');
}

/** Beide drücken so lange irgendetwas. */
export function druecktWild(w: Welt, sekunden: number, saat: number): Welt {
  const zufall = wuerfel(saat * 7919);
  const griffe = [['rechts'], ['links'], ['rechts', 'sprung'], ['links', 'sprung'], ['rechts', 'runter'], ['fressen'], ['hoch'], ['sinn'], []] as const;
  const haelt = { muffin: { griff: griffe[0] as readonly string[], noch: 0 }, brownie: { griff: griffe[0] as readonly string[], noch: 0 } };
  const eingabe = (wer: Wer) => {
    const frisch = haelt[wer].noch-- <= 0;
    if (frisch) haelt[wer] = { griff: griffe[Math.floor(zufall() * griffe.length)], noch: 3 + Math.floor(zufall() * 40) };
    return druecke([...haelt[wer].griff] as Parameters<typeof druecke>[0], frisch);
  };
  for (let i = 0; i < sekunden * 60 && !w.fertig; i++) {
    w.schritt({ muffin: eingabe('muffin'), brownie: eingabe('brownie') });
    w.ereignisse = [];
    for (const k of [...w.figuren, ...w.brocken.filter((b) => !b.weg)]) {
      const drin = k.x > 8 && k.x + k.b < w.karte.breite * 16 - 8 && k.y > -80 && k.y + k.h <= w.karte.hoehe * 16;
      if (!drin) throw new Error(`etwas verlässt das Level: ${ort(w)}`);
    }
  }
  return w;
}
