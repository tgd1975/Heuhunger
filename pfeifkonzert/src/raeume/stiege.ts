import daten from '../../daten/raeume/stiege.json';
import T from '../../daten/texte/stiege.json';
import { geh, gespraech, sag, warte, type Szene } from '../welt/szene';
import { BUCHSTABEN, toeneVon } from '../welt/melodien';
import type { Ziel, Zauber } from '../welt/typen';
import { ueberall } from '../welt/ueberall';
import type { Welt } from '../welt/Welt';
import { reihum } from './helfer';
import type { Antwort, Dingstand, Raum } from './typen';

/** Die Stiege, Kapitel 3, für beide: Frau Masche und CAFE */

/** Acht Stufen mit den Buchstaben C D E F G A H C. Stufe i beginnt mitten in ihrer Setzstufe, aus „weg“ gerechnet. */
const STUFEN = Array.from({ length: 8 }, (_, i) => {
  const [unten] = daten.weg[1 + 2 * i];
  const [oben, tritt] = daten.weg[2 + 2 * i];
  return { ab: (unten + oben) / 2, tritt };
});

/** Welche Stufe: 0 = das tiefe C, 7 = das hohe, -1 noch am Boden */
export const stufe = (x: number): number => STUFEN.filter((s) => x >= s.ab).length - 1;

/** Bis hierher kommt man, solange das Netz zu ist: eine Stufe davor. */
const NETZ_HAELT = 18;
const CAFE = [...'CAFE'].map((b) => BUCHSTABEN.indexOf(b));

const offen = (w: Welt): boolean => w.geloest('cafe');
/** Frau Masche hat gesagt, was sie sich wünscht. */
const gefragt = (w: Welt): boolean => w.gemerkt('masche-gefragt') && !offen(w);

/** Drei Töne aus CAFE und ein anderer */
export function fastCafe(toene: readonly number[]): boolean {
  const rest = [...CAFE];
  let treffer = 0;
  for (const ton of toene) {
    const i = rest.indexOf(ton);
    if (i < 0) continue;
    rest.splice(i, 1);
    treffer++;
  }
  return treffer === 3;
}

/** Auf welcher Stufe man zuletzt war, merkt sich die Welt nur bis zum Neuladen. */
function tritt(w: Welt, klingt: boolean): void {
  const jetzt = stufe(w.x);
  const merker = `stiege.stufe.${jetzt}`;
  if (w.fluechtig.has(merker)) return;
  for (let i = -1; i < STUFEN.length; i++) w.fluechtig.delete(`stiege.stufe.${i}`);
  w.fluechtig.add(merker);
  if (klingt && jetzt >= 0) w.ereignis({ art: 'summ', nr: jetzt });
}

/** Auf der sechsten Stufe: Frau Masche strickt und schaut nicht auf. */
function* begegnung(w: Welt): Szene {
  yield geh(w.wer, w.dingDaten('netz').x - NETZ_HAELT - 6);
  w.figuren[w.wer].blick = 1;
  yield* gespraech(T.patschen, true);
  yield* gespraech(T.vorbei[w.wer], true);
  w.setze('masche', 'schaut');
  yield* gespraech(T.wunsch, true);
  yield* gespraech(T.geraten[w.wer]);
  w.merke('masche-gefragt');
}

/** CAFE: Das Netz geht auf wie ein Vorhang, und Frau Masche zupft an zwei Fäden. */
function* auf(w: Welt): Szene {
  w.klang('netz-auf');
  w.setze('masche', 'schaut');
  w.setze('netz', 'offen1');
  yield warte(0.5);
  w.setze('netz', 'offen2');
  yield warte(0.6);
  yield* gespraech(T.auf);
  w.setze('masche', 'zupft');
  // Nur LAUT kommt ins Heft, die Rückseite pfeift man selbst.
  for (const zauber of ['laut', 'leise'] as const) {
    w.setze('faden', zauber);
    w.klang(`faden-${zauber}`);
    yield warte(0.4);
    for (const nr of toeneVon(w.melodien, zauber)) {
      w.ereignis({ art: 'summ', nr });
      yield warte(0.45);
    }
    yield warte(0.3);
  }
  w.setze('faden', 'ruhig');
  w.setze('masche', 'schaut');
  w.lerne('laut');
  yield* gespraech(T.faeden);
  w.lerneWort('cafe');
  w.merke('masche-gefragt');
  w.loese('cafe');
}

/** C D E F: Die Stufen leuchten der Reihe nach. */
function* leuchten(w: Welt): Szene {
  w.sprich(w.wer, T.cdef[w.wer]);
  for (const [nr, s] of STUFEN.entries()) {
    w.setze('stufenlicht', { zustand: 'an', x: Math.round(s.ab + 15), y: s.tritt + 3 });
    w.ereignis({ art: 'summ', nr });
    yield warte(0.2);
  }
  w.setze('stufenlicht', 'weg');
}

/** Durch die Tür auf den Dachboden */
function* hinein(w: Welt): Szene {
  yield sag(w.wer, T.stupsen.tuer[w.wer]);
  w.setze('tuer', 'offen');
  w.klang('tuer-auf');
  yield warte(0.6);
  w.wechsle('dachboden');
}

function stupse(w: Welt, ziel: Ziel): Szene | void {
  const s = T.stupsen;
  switch (ziel.id) {
    case 'hinunter':
      w.wechsle('vorzimmer');
      return;
    case 'stufen':
      return w.sprich(w.wer, s.stufen[w.wer]);
    case 'netz':
      return w.sprich(w.wer, (offen(w) ? s.netz_offen : s.netz)[w.wer]);
    case 'masche':
      w.kurz('masche', 'schaut', 2);
      return w.sprich('masche', offen(w) ? s.masche_danach : reihum(w, 'stiege.masche', s.masche));
    case 'tuer':
      if (offen(w)) return hinein(w);
  }
}

/** Muffin pfeift das Netz an, ein Ding. */
function netz(w: Welt, zauber: Zauber): Antwort {
  const text = (T.pfeifen.netz as Record<string, string | undefined>)[zauber];
  // Dass es hält, sagt sie nur, solange es hält.
  if (!text || (offen(w) && (zauber === 'leicht' || zauber === 'weich'))) return undefined;
  w.sprich('masche', text);
  const jolt = (stand: Dingstand) => w.kurz('netz', stand, 0.25);
  switch (zauber) {
    case 'auf':
      w.klang('faden-leise');
      jolt({ x: w.dingDaten('netz').x + 2 });
      return 'nein';
    case 'hart':
    case 'schwer':
      w.klang('eis-klirrt');
      jolt({ y: w.dingDaten('netz').y + 1 });
      return 'nein';
    case 'hell':
    case 'finster':
      w.klang(zauber === 'hell' ? 'licht-an' : 'licht-aus');
      // Länger als die Blase davor, die das Lampion zudeckt.
      w.kurz('lampion', zauber === 'hell' ? 'hell' : 'dunkel', 6);
      return 'wirkt';
  }
  return 'nein';
}

/** Brownie pfeift Frau Masche an, eine von den Leuten. */
function masche(w: Welt, zauber: Zauber): Antwort {
  const text = (T.pfeifen.masche as Record<string, string | undefined>)[zauber];
  // „Vorbei darfst du nicht“ stimmt nach CAFE nicht mehr.
  if (!text || (offen(w) && zauber === 'leicht')) return undefined;
  w.sprich('masche', text);
  if (zauber === 'hell') {
    w.klang('kichern');
    w.kurz('masche', 'schaut', 1.5);
    return 'wirkt';
  }
  if (zauber === 'leicht') {
    w.kurz('masche', { y: w.dingDaten('masche').y - 4 }, 0.8);
    return 'wirkt';
  }
  return 'nein';
}

export const stiege: Raum = {
  id: 'stiege',
  name: T.name,
  daten,

  musik: () => 'stiege',
  grenzen: (w) => [12, offen(w) ? daten.breite - 14 : w.dingDaten('netz').x - NETZ_HAELT],

  anDerGrenze(w, seite) {
    if (seite === -1) w.wechsle('vorzimmer');
  },

  ankunft(w, von) {
    return von === 'dachboden' ? w.dingDaten('tuer').x - 14 : 20;
  },

  dinge(w) {
    return {
      netz: offen(w) ? 'offen2' : 'ganz',
      masche: Math.floor(w.t / 40) % 2 ? 'strickt2' : 'strickt1',
    };
  },

  ziele(w) {
    const x = (name: string): number => w.dingDaten(name).x;
    const unter = STUFEN[Math.max(0, stufe(w.x))];
    return [
      { id: 'hinunter', art: 'ding', x: 12, kasten: [0, 112, 28, 36], ausgang: true, vorrang: -0.75 },
      { id: 'stufen', art: 'ding', x: w.x, kasten: [Math.round(unter.ab - 2), unter.tritt, 34, 16], vorrang: -0.5 },
      // Bei Muffin folgen die Dinge, bei Brownie die Leute: Danach steht vorne, wer gerade dran ist.
      // Nur der linke Teil: Das ganze Netz reicht bis vor die Tür und würde jeden Tipp dorthin schlucken.
      { id: 'netz', art: 'ding', x: x('netz') - 26, weit: 8, kasten: [x('netz') - 60, 20, 42, 72], vorrang: w.wer === 'muffin' ? 1 : 0 },
      { id: 'masche', art: 'jemand', x: x('masche'), weit: 8, vorrang: w.wer === 'brownie' ? 1 : 0 },
      { id: 'tuer', art: 'ding', x: x('tuer'), vorrang: offen(w) ? 2 : 0 },
    ];
  },

  stupse,

  pfeife(w, ziel, zauber) {
    if (ziel.id === 'netz' && w.wer === 'muffin') return netz(w, zauber);
    if (ziel.id === 'masche' && w.wer === 'brownie') return masche(w, zauber);
    return undefined;
  },

  vorab(w, ruf) {
    // CAFE wirkt auf der ganzen Stiege, egal was ausgesucht ist.
    if (ruf.art === 'wort' && ruf.wort === 'cafe') {
      if (!offen(w)) return auf(w);
      ueberall(w, undefined, 'schon');
      return true;
    }
    if (ruf.art === 'jux' && ruf.jux === 'cdef') return leuchten(w);
    if (ruf.art === 'schief' && gefragt(w) && fastCafe(w.kasterl.toene)) {
      w.kurz('masche', 'schaut', 2);
      w.sprich('masche', T.fast);
      return true;
    }
    return false;
  },

  buchstabe(w, b) {
    if (b !== 'K' || !gefragt(w)) return false;
    w.sprich('masche', T.k);
    return true;
  },

  sprecher(w, wer) {
    // Über ihrem Kopf, sonst zeigt der Spitz der Blase auf den, der davorsteht.
    return wer === 'masche' ? { x: w.dingDaten('masche').x - 8, y: 36 } : undefined;
  },

  schritt(w) {
    tritt(w, true);
    const nr = stufe(w.x);
    if (nr >= 1 && !w.gemerkt('stiege-gestaunt')) {
      w.merke('stiege-gestaunt');
      w.sprich(w.wer, T.gestaunt[w.wer]);
    }
    if (nr >= 5 && !offen(w) && !w.gemerkt('masche-gefragt')) w.starte(begegnung(w));
  },

  betreten(w) {
    tritt(w, false);
  },

  raetsel: [
    {
      id: 'hinauf',
      nr: 300,
      offen: (w) => w.geloest('treffen-2'),
      fertig: (w) => w.raum.id === 'stiege' || w.gemerkt('masche-gefragt') || offen(w),
    },
    // Auf der Stiege, bevor Frau Masche etwas gefragt hat
    { id: 'stufen', nr: 305, offen: (w) => w.raum.id === 'stiege', fertig: (w) => w.gemerkt('masche-gefragt') || offen(w) },
    { id: 'cafe', nr: 310, offen: (w) => w.gemerkt('masche-gefragt'), fertig: offen, nurIn: 'stiege' },
  ],
};
