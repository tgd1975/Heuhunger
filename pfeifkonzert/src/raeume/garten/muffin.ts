import { geh, hupf, schieb, warte, type Szene } from '../../welt/szene';
import type { Ziel, Zauber } from '../../welt/typen';
import type { Welt } from '../../welt/Welt';
import { reihum } from '../helfer';
import type { Antwort, Dingstand } from '../typen';
import { kraehe, type Kraehe } from './kraehen';
import { boden, rede, ruft, SCHLANGE_WEIT, SPATZ_WEIT, SPATZEN_WEIT, T, x, type Gartenteil } from './teil';

/** Muffin im Garten, Kapitel 2: das H aus dem Eis */

/** Die Krähen stehen an, eine hinter der anderen. */
const SCHLANGE: Kraehe[] = [
  { nr: 1, x: 208, y: 148 },
  { nr: 2, x: 274, y: 148 },
  { nr: 3, x: 241, y: 148 },
];
/** Abstand der Flocken auf dem Weg, je Flocke ein DACH */
const FLOCKE = 21;

/** Auf den Flocken, also nicht am Boden darunter */
const AUF = 'auf-den-flocken';
/** Am Fuß der Flocken: Von hier geht es nach rechts hinauf. */
const AM_FUSS = 'am-fuss';

const hart = (w: Welt): boolean => w.geloest('flocken-hart');
const weich = (w: Welt): boolean => w.geloest('eis-weich');
const hat = (w: Welt): boolean => w.geloest('h-geholt') || w.geloest('stab-h');
const auf = (w: Welt): boolean => w.fluechtig.has(AUF);
const weg = (w: Welt): number[][] => w.raum.daten.weg!;
const fuss = (w: Welt): number => weg(w)[0][0];
const spitze = (w: Welt): number => weg(w)[weg(w).length - 1][0];

/** Die Fußlinie: am Boden, oder auf den Flocken dem Weg nach */
export function hoehe(w: Welt, stelle: number): number {
  if (!auf(w)) return boden(w);
  let [vx, vy] = weg(w)[0];
  if (stelle <= vx) return vy;
  for (const [nx, ny] of weg(w).slice(1)) {
    if (stelle <= nx) return Math.round(vy + ((ny - vy) * (stelle - vx)) / (nx - vx));
    [vx, vy] = [nx, ny];
  }
  return vy;
}

export const grenzen = (w: Welt): [number, number] | undefined => (auf(w) ? [20, spitze(w)] : undefined);

/** Ein neuer Schritt auf den Flocken: DACH. */
function dach(w: Welt): void {
  const nr = `flocke:${Math.floor((w.x - fuss(w)) / FLOCKE)}`;
  if (w.fluechtig.has(nr)) return;
  for (const alt of w.fluechtig) if (alt.startsWith('flocke:')) w.fluechtig.delete(alt);
  w.fluechtig.add(nr);
  w.sprich('muffin', T.dach);
  w.klang('eis-klirrt');
}

/** Mit den Pfeiltasten geht es von selbst hinauf. Wer etwas antippt, will nur dann hinauf, wenn es oben ist. */
const hinaufGemeint = (w: Welt): boolean => !w.angetippt || w.angetippt.ziel === 'flocken' || w.angetippt.ziel === 'eiszapfen';

function steige(w: Welt): void {
  if (w.x <= fuss(w)) {
    w.fluechtig.delete(AUF);
    w.fluechtig.add(AM_FUSS);
  } else if (w.fluechtig.delete(AM_FUSS) && hart(w) && !weich(w) && hinaufGemeint(w)) w.fluechtig.add(AUF);
  if (!auf(w)) return;
  if (w.figuren.muffin.geht) dach(w);
  if (w.x >= spitze(w) - 4) w.merke('oben-gewesen');
}

function* gratis(w: Welt): Szene {
  w.blick = 270;
  w.figuren.muffin.blick = -1;
  yield schieb('spatz', w.x - 30, 0.8, ['hupft']);
  w.setze('spatz', 'kassiert');
  yield* rede(w, T.gratis);
  w.merke('gratis');
}

function* bisserl(w: Welt): Szene {
  w.pose('muffin', 'staunen', 1.2);
  yield warte(0.3);
  yield* rede(w, T.bisserl_hoch);
  w.merke('bisserl-hoch');
}

/** HART: Alle Flocken auf einmal klirren und tragen. */
function* frieren(w: Welt): Szene {
  w.klang('eis-klirrt');
  w.setze('flocken', 'klein');
  yield warte(0.25);
  w.setze('flocken', 'hart');
  w.klang('eis-klirrt');
  yield warte(0.7);
  yield* rede(w, T.weiss);
  // Dann geht er dorthin, wo die Stufen anfangen.
  yield geh('muffin', fuss(w) - 8);
  w.figuren.muffin.blick = 1;
  w.fluechtig.add(AM_FUSS);
  w.loese('flocken-hart');
}

/** WEICH von oben: Gatsch, das H fällt, und in der Luke steht wer. */
function* gatsch(w: Welt): Szene {
  w.klang('gatsch');
  w.setze('eiszapfen', 'gatsch');
  yield warte(0.6);
  const zapfen = x(w, 'eiszapfen');
  w.setze('stab-h', { zustand: 'h', x: zapfen, y: 100 });
  for (const y of [112, 128, boden(w) + 1]) {
    yield warte(0.12);
    w.setze('stab-h', { y });
  }
  w.klang('plumps-schnee');
  yield warte(0.8);
  w.blick = x(w, 'luke');
  w.setze('luke', 'bilch');
  w.pose('muffin', 'staunen', 2);
  yield warte(0.9);
  yield* rede(w, T.entschuldigung);
  w.setze('luke', 'leer');
  w.klang('tuer-zu');
  yield warte(0.8);
  yield* rede(w, T.bitte);
  w.loese('eis-weich');
}

/** Unten, das H im Maul */
function* holen(w: Welt): Szene {
  w.pose('muffin', 'stupsen', 0.4);
  w.ereignis({ art: 'summ', nr: 6 });
  yield warte(0.45);
  w.setze('stab-h', 'weg');
  w.haltung('muffin', 'tragen');
  yield schieb('spatz', w.x - 34, 0.9, ['hupft']);
  w.setze('spatz', 'kassiert');
  yield* rede(w, T.oben_schoen);
  w.loese('h-geholt');
}

/** Die harten Flocken angestupst: Er geht an den Fuß und hinauf, bis er über den Krähen steht. So geht es auch mit dem Finger. */
function* hinauf(w: Welt, text: string): Szene {
  if (w.x > fuss(w)) yield geh('muffin', fuss(w) - 8);
  w.sprich('muffin', text);
  w.fluechtig.delete(AM_FUSS);
  w.fluechtig.add(AUF);
  yield geh('muffin', fuss(w) + 5 * FLOCKE);
}

/** Er steigt drauf, sie gibt nach. */
function* einsinken(w: Welt, text: string): Szene {
  const zurueck = w.x;
  yield hupf('muffin', zurueck, 128, 0.35, 6);
  yield hupf('muffin', zurueck, boden(w), 0.3, 0);
  w.klang('plumps-schnee');
  w.sprich('muffin', text);
}

/** Die eine gefrorene Flocke klirrt und trägt ihn einen Moment. */
function* traegt(w: Welt, text: string): Szene {
  const zurueck = w.x;
  const f = w.dingDaten('flocke');
  yield hupf('muffin', f.x, f.y - 12, 0.6, 16);
  w.klang('eis-klirrt');
  w.sprich('muffin', text);
  yield warte(1.2);
  yield hupf('muffin', zurueck, boden(w), 0.5, 10);
}

function stupse(w: Welt, ziel: Ziel): Szene | void {
  const s = T.stupsen.muffin;
  const sag = (wer: string, liste: string[], id: string = ziel.id) => ruft(w, wer, reihum(w, `garten.${id}`, liste));
  switch (ziel.id) {
    case 'spalt':
      w.wechsle('vorzimmer');
      return;
    case 'flocken':
      if (!hart(w)) return einsinken(w, s.flocken_weich[0]);
      if (!auf(w) && !weich(w)) return hinauf(w, reihum(w, 'garten.flocken', s.flocken_hart));
      return sag('muffin', s.flocken_hart);
    case 'flocke':
      return traegt(w, s.flocke[0]);
    case 'eiszapfen':
      w.klang('eis-klirrt');
      return auf(w) ? sag('muffin', s.eiszapfen_oben) : sag('muffin', s.eiszapfen_unten);
    case 'spatzen':
    case 'spatz':
      return sag(ziel.id, s.spatzen, 'spatzen');
    case 'kraehen':
      return sag('kraehe', s.kraehen);
    case 'vogelhaus':
      return sag('muffin', s.vogelhaus);
    case 'luke':
      return sag('muffin', weich(w) ? s.luke_danach : s.luke);
    case 'fussspuren':
      return sag('muffin', s.fussspuren);
    case 'stab-h':
      return holen(w);
  }
}

/** HART und WEICH und die anderen auf die Flocken. HART gilt für alle auf einmal. */
function aufFlocken(w: Welt, zauber: Zauber): Antwort {
  const texte = T.pfeifen.muffin as Record<string, string>;
  const sagt = (schluessel: string): void => w.sprich('muffin', texte[schluessel]);
  switch (zauber) {
    case 'hart':
      return hart(w) ? 'schon' : frieren(w);
    case 'weich':
      if (hart(w)) {
        w.klang('eis-klirrt');
        sagt('flocken.weich_hart');
      } else sagt('flocken.weich');
      return 'nein';
    case 'leicht':
      w.klang('schweben');
      w.kurz('flocken', { y: w.dingDaten('flocken').y - 6 }, 1);
      sagt('flocken.leicht');
      return 'wirkt';
    case 'schwer':
      w.klang('plumps-schnee');
      w.kurz('flocke', { y: boden(w) + 2 }, 1.4);
      sagt('flocken.schwer');
      return 'wirkt';
    case 'hell':
      w.klang('eis-klirrt');
      w.kurz('schnee', 'steht2', 1.6);
      w.kurz('flocke', 'klein', 0.3);
      sagt('flocken.hell');
      return 'wirkt';
    case 'auf':
      sagt('flocken.auf');
      return 'nein';
  }
  return undefined;
}

function aufEiszapfen(w: Welt, zauber: Zauber): Antwort {
  const texte = T.pfeifen.muffin as Record<string, string>;
  if (auf(w) && zauber === 'weich') return gatsch(w);
  const text = texte[`${auf(w) ? 'oben' : 'unten'}.${zauber}`];
  if (!text) return undefined;
  if (zauber === 'weich') w.klang('tropfen');
  else if (zauber === 'hart' || zauber === 'leicht') w.klang('eis-klirrt');
  else if (zauber === 'schwer') w.klang('tuer-auf');
  w.sprich('muffin', text);
  return 'nein';
}

export const muffin: Gartenteil = {
  dinge(w) {
    const liste: Record<string, Dingstand> = {
      flocken: hart(w) ? 'hart' : 'weich',
      eiszapfen: weich(w) ? 'gatsch' : 'mit',
      // Der Spatz geht vor der Schlange auf und ab.
      spatz: { x: 164 + Math.round(Math.sin(w.t / 50) * 10), zustand: Math.floor(w.t / 45) % 3 ? 'kassiert' : 'hupft' },
      spatzen: w.t % 260 < 16 ? 'hupft' : 'sitzt',
    };
    if (weich(w) && !hat(w)) liste['stab-h'] = 'h';
    for (const k of SCHLANGE) liste[`kraehe${k.nr}`] = kraehe(w, k, 'ansteht');
    return liste;
  },

  ziele(w) {
    const flocken: Ziel = { id: 'flocken', art: 'ding', x: 273, weit: 70, vorrang: 1 };
    const zapfen: Ziel = { id: 'eiszapfen', art: 'ding', x: x(w, 'eiszapfen'), vorrang: w.x >= spitze(w) - 11 ? 2 : 0 };
    if (auf(w)) {
      // Von oben kommt man nur an das, was oben ist.
      const luke: Ziel = { id: 'luke', art: 'ding', x: x(w, 'luke'), weit: 50, vorrang: weich(w) ? 2 : 0 };
      return weich(w) ? [flocken, luke] : [flocken, zapfen, luke];
    }
    const ziele: Ziel[] = [
      { id: 'spalt', art: 'ding', x: x(w, 'spalt'), ausgang: true },
      { id: 'spatzen', art: 'jemand', x: x(w, 'spatzen'), weit: SPATZEN_WEIT },
      { id: 'spatz', art: 'jemand', x: 164, weit: SPATZ_WEIT },
      { id: 'vogelhaus', art: 'ding', x: x(w, 'vogelhaus'), weit: 30 },
      { id: 'kraehen', art: 'jemand', x: SCHLANGE[2].x, weit: SCHLANGE_WEIT, dinge: ['kraehe1', 'kraehe2', 'kraehe3'] },
      { id: 'fussspuren', art: 'ding', x: x(w, 'fussspuren'), weit: 40 },
      flocken,
    ];
    if (!hart(w)) ziele.push({ id: 'flocke', art: 'ding', x: x(w, 'flocke'), vorrang: 1 });
    if (!weich(w)) ziele.push(zapfen);
    if (weich(w) && !hat(w)) ziele.push({ id: 'stab-h', art: 'stab', x: x(w, 'eiszapfen'), vorrang: 3, dinge: ['stab-h'] });
    return ziele;
  },

  stupse,

  pfeife(w, ziel, zauber) {
    const texte = T.pfeifen.muffin as Record<string, string>;
    switch (ziel.id) {
      case 'flocken':
      case 'flocke':
        return aufFlocken(w, zauber);
      case 'eiszapfen':
        return aufEiszapfen(w, zauber);
      case 'vogelhaus':
        if (zauber === 'leicht') {
          w.klang('schweben');
          w.kurz('vogelhaus', { y: w.dingDaten('vogelhaus').y - 5 }, 1.4);
          w.kurz('koerndln', { x: x(w, 'koerndln') + 8, y: w.dingDaten('koerndln').y - 4 }, 1.4);
          ruft(w, 'spatz', texte['vogelhaus.leicht']);
          return 'wirkt';
        }
        if (zauber !== 'hell') return undefined;
        w.sprich('muffin', texte['vogelhaus.hell']);
        return 'nein';
      case 'kraehen':
      case 'spatzen':
      case 'spatz':
        w.sprich('muffin', texte.voegel);
        return 'nein';
    }
    return undefined;
  },

  betreten(w) {
    for (const merker of [AUF, AM_FUSS]) w.fluechtig.delete(merker);
    w.merke('muffin-im-garten');
  },

  schritt(w) {
    steige(w);
    if (auf(w)) return;
    if (!w.gemerkt('gratis') && !hat(w) && w.x <= 335) w.starte(gratis(w));
    else if (w.gemerkt('gratis') && !w.gemerkt('bisserl-hoch') && !weich(w) && w.x >= x(w, 'eiszapfen') - 24 && w.x <= x(w, 'eiszapfen') + 24) {
      w.starte(bisserl(w));
    }
  },

  summen(w) {
    return weich(w) ? [] : [{ paar: 'hart', ding: 'eiszapfen', x: x(w, 'eiszapfen'), weit: 6 }];
  },

  raetsel: [
    { id: 'flocken-hart', nr: 210, wer: 'muffin', offen: (w) => w.gemerkt('muffin-im-garten'), fertig: (w) => hart(w) || hat(w), nurIn: 'garten' },
    { id: 'hinauf-flocken', nr: 220, wer: 'muffin', offen: hart, fertig: (w) => w.gemerkt('oben-gewesen') || weich(w) || hat(w), nurIn: 'garten' },
    { id: 'eis-weich', nr: 230, wer: 'muffin', offen: (w) => w.gemerkt('oben-gewesen'), fertig: (w) => weich(w) || hat(w), nurIn: 'garten' },
    { id: 'h-holen', nr: 240, wer: 'muffin', offen: (w) => weich(w) && auf(w), fertig: hat, nurIn: 'garten' },
    { id: 'h-unten', nr: 240, wer: 'muffin', offen: (w) => weich(w) && !auf(w), fertig: hat, nurIn: 'garten' },
  ],
};
