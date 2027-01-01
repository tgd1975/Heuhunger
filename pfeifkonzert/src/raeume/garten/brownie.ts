import { geh, hupf, schieb, warte, type Szene } from '../../welt/szene';
import type { Ziel, Zauber } from '../../welt/typen';
import type { Welt } from '../../welt/Welt';
import { reihum } from '../helfer';
import type { Antwort, Dingstand } from '../typen';
import { kraehe, type Haltung, type Kraehe } from './kraehen';
import { boden, rede, ruft, SCHLANGE_WEIT, SPATZ_WEIT, SPATZEN_WEIT, T, x, type Gartenteil } from './teil';

/** Brownie im Garten, Kapitel 1: das G von den Krähen */

/** Wo die drei sitzen: Flügel an Flügel, mit Platz, im Schnee */
const HAUS: Kraehe[] = [
  { nr: 1, x: 84, y: 107 },
  { nr: 2, x: 162, y: 107 },
  { nr: 3, x: 124, y: 107 },
];
const GERUECKT: Kraehe[] = [
  { nr: 1, x: 150, y: 103 },
  { nr: 2, x: 172, y: 103 },
  { nr: 3, x: 128, y: 107 },
];
const SCHNEE: Kraehe[] = [
  { nr: 1, x: 208, y: 148 },
  { nr: 2, x: 274, y: 148 },
  { nr: 3, x: 240, y: 148 },
];
/** Wo Brownie im Vogelhaus steht */
const BRETT = { x: 90, y: 107 };
/** So weit links und rechts vom Vogelhaus ist man „beim Vogelhaus“. */
const BEIM_HAUS = 66;
/** Der Spatz neben den Krähen im Schnee */
const SPATZ_DANEBEN = 168;
/** Wo er kassiert, wenn sie anstehen */
const SPATZ_KASSA = 150;

const platz = (w: Welt): boolean => w.geloest('platz');
const unten = (w: Welt): boolean => w.geloest('kraehen-im-schnee');
const hat = (w: Welt): boolean => w.geloest('g-geholt') || w.geloest('stab-g');
const oben = (w: Welt): boolean => w.fluechtig.has('oben');
const lacht = (w: Welt): boolean => unten(w) && !hat(w);
const beimHaus = (w: Welt): boolean => Math.abs(w.x - x(w, 'vogelhaus')) <= BEIM_HAUS;

const kraehen = (w: Welt): Kraehe[] => (unten(w) ? SCHNEE : platz(w) ? GERUECKT : HAUS);
const haltung = (w: Welt): Haltung => (hat(w) ? 'ansteht' : unten(w) ? 'sitzt' : 'haus');

/** Was die Krähen in einer laufenden Szene tun */
type Auftritt = 'hinaustragen' | 'ziehen' | 'gelandet' | 'gibt-her' | 'anstellen';
const AUFTRITT = 'kraehen:';

/**
 * Szenen sagen nur, was die Krähen gerade tun, die Bewegung kommt aus `kraehenDinge`. Mit `w.setze` blieben
 * sie beim Reden stocksteif stehen.
 */
function zeige(w: Welt, was?: Auftritt): void {
  for (const alt of w.fluechtig) if (alt.startsWith(AUFTRITT)) w.fluechtig.delete(alt);
  if (was) w.fluechtig.add(AUFTRITT + was);
}

function kraehenDinge(w: Welt): Record<string, Dingstand> {
  const auftritt = [...w.fluechtig].find((f) => f.startsWith(AUFTRITT))?.slice(AUFTRITT.length) as Auftritt | undefined;
  const liste: Record<string, Dingstand> = {};
  const stelle = (orte: Kraehe[], wie: Haltung, mitG: boolean): void => {
    for (const k of orte) liste[`kraehe${k.nr}`] = kraehe(w, k, wie, mitG);
  };
  switch (auftritt) {
    case 'hinaustragen':
      // Die zwei kleinen haben sie links und rechts.
      stelle(
        [
          { nr: 1, x: BRETT.x - 28, y: BRETT.y },
          { nr: 2, x: BRETT.x + 28, y: BRETT.y },
        ],
        'zieht',
        false,
      );
      // Die große macht ein Stück zur Seite, sonst sieht man die zweite nicht.
      stelle([{ ...GERUECKT[2], x: 150 }], 'haus', true);
      break;
    case 'ziehen':
      stelle(
        [
          { nr: 3, x: 122, y: 107 },
          { nr: 1, x: 148, y: 105 },
          { nr: 2, x: 174, y: 103 },
        ],
        'zieht',
        true,
      );
      break;
    case 'gelandet':
      stelle(SCHNEE, 'sitzt', false);
      break;
    case 'gibt-her':
      stelle([SCHNEE[0], SCHNEE[1]], 'sitzt', false);
      stelle([SCHNEE[2]], 'haus', false);
      break;
    case 'anstellen':
      stelle(SCHNEE, 'ansteht', false);
      break;
    default:
      stelle(kraehen(w), haltung(w), !unten(w));
      // Ist eine oben, schauen die zwei streng herüber.
      if (oben(w)) {
        for (const k of [GERUECKT[0], GERUECKT[1]]) liste[`kraehe${k.nr}`] = { zustand: 'streng', x: k.x, y: k.y - (w.t % 90 < 8 ? 2 : 0) };
      }
  }
  return liste;
}

/** Ein Spatz hüpft aufs Brett und wieder herunter, solange dort Platz ist. */
function spatz(w: Welt): Dingstand {
  const hier = x(w, 'spatz');
  if (hat(w)) return { x: SPATZ_KASSA, zustand: 'kassiert' };
  if (unten(w)) return { x: SPATZ_DANEBEN, zustand: Math.floor(w.t / 40) % 3 ? 'sitzt' : 'hupft' };
  if (!platz(w) || oben(w)) return { zustand: w.t % 140 < 12 ? 'hupft' : 'sitzt' };
  const takt = w.t % 210;
  const oberkante = { x: 68, y: 106 };
  const weg = (a: number): Dingstand => ({
    zustand: 'hupft',
    x: Math.round(hier + (oberkante.x - hier) * a),
    y: Math.round(boden(w) + (oberkante.y - boden(w)) * a - Math.sin(Math.PI * a) * 10),
  });
  if (takt < 70) return 'sitzt';
  if (takt < 90) return weg((takt - 70) / 20);
  if (takt < 150) return { zustand: 'summt', ...oberkante };
  if (takt < 170) return weg(1 - (takt - 150) / 20);
  return 'sitzt';
}

function* schnee(w: Welt): Szene {
  yield geh('brownie', x(w, 'spalt') - 40);
  yield* rede(w, T.schnee);
  w.pose('brownie', 'fressen', 0.9);
  w.klang('papier');
  yield warte(1);
  yield* rede(w, T.schnee_nix);
  w.merke('garten-schnee');
}

function* vogelhaus(w: Welt): Szene {
  w.blick = 160;
  w.figuren.brownie.blick = -1;
  yield warte(0.5);
  yield* rede(w, T.vogelhaus);
  w.merke('kraehen-begruesst');
}

/** FINSTER: Zwei rücken nach hinten, die große nicht. */
function* ruecken(w: Welt): Szene {
  w.figuren.brownie.blick = w.x > x(w, 'vogelhaus') ? -1 : 1;
  w.pose('brownie', 'finster', 2.6);
  w.blick = 150;
  yield warte(0.8);
  w.klang('kraechzen');
  w.setze('kraehe2', { x: GERUECKT[1].x, y: GERUECKT[1].y });
  w.setze('kraehe1', { y: GERUECKT[0].y });
  yield schieb('kraehe1', GERUECKT[0].x, 1);
  yield warte(0.5);
  yield* rede(w, T.platz);
  w.loese('platz');
}

/** Zwei nehmen sie an Helm und Hintern und heben sie hinaus. */
function* hinaus(w: Welt): Szene {
  w.fluechtig.delete('oben');
  w.figuren.brownie.y = BRETT.y;
  zeige(w, 'hinaustragen');
  w.klang('kraechzen');
  w.pose('brownie', 'staunen', 0.8);
  yield warte(0.8);
  yield hupf('brownie', BRETT.x + 14, boden(w), 0.6, 30);
  w.klang('plumps-schnee');
  w.haltung('brownie', 'sitzen');
  yield warte(0.5);
  zeige(w);
  yield* rede(w, T.leicht);
  w.merke('hinausgeworfen');
}

/** LEICHT auf sich selbst, und Platz ist: hinauf ins Vogelhaus */
function* hinauf(w: Welt): Szene {
  w.klang('schweben');
  w.figuren.brownie.blick = 1;
  yield hupf('brownie', BRETT.x, BRETT.y, 0.9, 24);
  if (!w.gemerkt('hinausgeworfen')) {
    yield* rede(w, [['brownie', T.hui]], true);
    w.pose('brownie', 'fressen', 2);
    yield* rede(w, T.frisst, true);
    yield* hinaus(w);
    return;
  }
  // Beim zweiten Mal bleibt sie oben, bis sie etwas tut.
  w.fluechtig.delete('gewarnt');
  w.fluechtig.add('oben');
  w.sprich('brownie', T.hui);
}

/** SCHWER oben: Alle drei ziehen, sie frisst inzwischen, und dann sitzen sie im Schnee. */
function* ziehen(w: Welt): Szene {
  w.fluechtig.delete('oben');
  w.bild('schwer');
  w.figuren.brownie.y = BRETT.y;
  w.klang('tuer-auf');
  w.haltung('brownie', 'sitzen');
  zeige(w, 'ziehen');
  yield warte(0.8);
  w.klang('tuer-auf');
  w.haltung('brownie', 'fressen');
  yield* rede(w, T.ziehen);
  w.klang('tuer-auf');
  yield warte(0.6);
  w.klang('plumps-schnee');
  zeige(w, 'gelandet');
  w.setze('spatz', { x: SPATZ_DANEBEN, y: boden(w), zustand: 'sitzt' });
  yield warte(0.6);
  w.haltung('brownie', undefined);
  yield hupf('brownie', 136, boden(w), 0.6, 20);
  w.figuren.brownie.blick = 1;
  w.blick = 190;
  const [kraeheSagt, pff, psst] = T.im_schnee;
  yield* rede(w, [kraeheSagt], true);
  w.klang('kichern');
  yield* rede(w, [pff, psst]);
  w.loese('kraehen-im-schnee');
  zeige(w);
}

/** HELL auf die Spatzen: Die große Krähe rückt das G heraus. */
function* lachen(w: Welt): Szene {
  w.setze('spatzen', 'lacht');
  w.setze('spatz', 'lacht');
  w.klang('kichern');
  yield warte(0.6);
  yield* rede(w, [T.lachen[0]], true);
  yield* rede(w, [T.lachen[1]], true);
  w.klang('kichern');
  yield* rede(w, [T.lachen[2]], true);
  zeige(w, 'gibt-her');
  w.klang('kichern');
  yield warte(0.7);
  w.setze('spatz', { x: SPATZ_KASSA });
  w.setze('stab-g', { zustand: 'g', x: 190, y: 148 });
  w.klang('gong-leise');
  yield* rede(w, [T.lachen[3]], true);
  yield geh('brownie', 178);
  w.figuren.brownie.blick = 1;
  w.pose('brownie', 'stupsen', 0.4);
  w.ereignis({ art: 'summ', nr: 4 });
  yield warte(0.5);
  w.setze('stab-g', 'weg');
  w.haltung('brownie', 'tragen');
  w.setze('spatz', 'kassiert');
  w.setze('spatzen', 'sitzt');
  zeige(w, 'anstellen');
  yield warte(0.6);
  yield* rede(w, T.kassa);
  w.loese('g-geholt');
  zeige(w);
}

/** Am Rückweg unterm Eiszapfen */
function* eiszapfen(w: Welt): Szene {
  const zapfen = x(w, 'eiszapfen');
  w.blick = zapfen - 40;
  yield geh('brownie', zapfen);
  for (let i = 0; i < 3; i++) {
    yield hupf('brownie', zapfen, boden(w), 0.5, 30);
    w.klang('plumps-schnee');
    yield warte(0.15);
  }
  yield* rede(w, T.eis_oben);
  w.klang('eis-klirrt');
  yield* rede(w, T.eis_au);
  w.merke('eiszapfen-probiert');
}

/** Hinspringen, und dann sagt sie etwas dazu. */
function* sprung(w: Welt, hoch: number, text: string, klang?: string): Szene {
  yield hupf('brownie', w.x, boden(w), 0.5, hoch);
  if (klang) w.klang(klang);
  w.sprich('brownie', text);
}

/** Die Körndln, sobald niemand mehr Eintritt will */
function* kosten(w: Welt, text: string): Szene {
  const zurueck = w.x;
  yield hupf('brownie', BRETT.x + 16, BRETT.y, 0.7, 24);
  w.haltung('brownie', 'fressen');
  w.sprich('brownie', text);
  yield warte(1.4);
  w.haltung('brownie', undefined);
  yield hupf('brownie', Math.max(BRETT.x + 16, zurueck), boden(w), 0.5, 14);
}

/** Kein Platz: hinauf und gleich wieder herunter */
function* besetzt(w: Welt): Szene {
  const zurueck = w.x;
  w.klang('schweben');
  yield hupf('brownie', zurueck, 112, 0.45, 4);
  w.klang('kraechzen');
  yield hupf('brownie', zurueck, boden(w), 0.35, 0);
  w.klang('plumps-schnee');
  w.sprich('kraehe', T.pfeifen.brownie['selbst.besetzt']);
}

function stupse(w: Welt, ziel: Ziel): Szene | void {
  const s = T.stupsen.brownie;
  const sag = (wer: string, liste: string[], id: string = ziel.id) => ruft(w, wer, reihum(w, `garten.${id}`, liste));
  if (ziel.id === 'spalt') {
    w.wechsle('vorzimmer');
    return;
  }
  // Wer oben steht und etwas anrührt, wird hinausgeworfen.
  // Beim ersten Mal droht die große nur: Das war meist noch der Druck aufs „weiter“.
  if (oben(w)) {
    if (w.fluechtig.has('gewarnt')) return hinaus(w);
    w.fluechtig.add('gewarnt');
    return ruft(w, 'kraehe', s.oben[0]);
  }
  switch (ziel.id) {
    case 'flocken':
      w.pose('brownie', 'fressen', 0.8);
      return sag('brownie', s.flocken);
    case 'spatzen':
    case 'spatz': {
      const wer = ziel.id;
      if (lacht(w)) return sag(wer, s.spatzen_schnee, 'spatzen_schnee');
      if (hat(w)) return sag(wer, s.spatzen_danach, 'spatzen_danach');
      return sag(wer, s.spatzen, 'spatzen');
    }
    case 'kraehen':
      if (hat(w)) return sag('kraehe', s.kraehen_danach, 'kraehen_danach');
      if (unten(w)) return sag('kraehe', s.kraehen_schnee, 'kraehen_schnee');
      if (platz(w)) return sag('kraehe', s.kraehe_gross, 'kraehe_gross');
      return sag('kraehe', s.kraehen);
    case 'selbst':
      if (!platz(w) || unten(w) || !beimHaus(w)) return;
      return sprung(w, 26, s.brett[0]);
    case 'brett':
      return sprung(w, 26, s.brett[0]);
    case 'koerndln':
      return kosten(w, s.koerndln[0]);
    case 'eiszapfen':
      return sprung(w, 30, reihum(w, 'garten.eiszapfen', s.eiszapfen), 'eis-klirrt');
  }
}

/** FINSTER, ZU, AUF und die anderen auf die Krähen, je nachdem, wo sie gerade sind */
function aufKraehen(w: Welt, zauber: Zauber): Antwort {
  const texte = T.pfeifen.brownie as Record<string, string>;
  const sagt = (schluessel: string, wer = 'kraehe'): void => ruft(w, wer, texte[schluessel]);
  if (hat(w)) return undefined;
  if (unten(w)) {
    if (zauber === 'auf') sagt('schnee.auf');
    else if (zauber === 'hell') {
      // Daneben prustet ein Spatz und hält sich den Schnabel zu.
      w.kurz('spatz', { zustand: 'lacht', x: SPATZ_DANEBEN, y: boden(w) - 3 }, 2.2);
      w.klang('kichern');
      w.sprich('kraehe', texte['schnee.hell']);
      return 'wirkt';
    } else sagt('schnee.sonst');
    return 'nein';
  }
  switch (zauber) {
    case 'finster':
      if (!platz(w)) return ruecken(w);
      sagt('kraehen.finster');
      return 'nein';
    case 'hell':
      w.kurz('spatz', 'lacht', 1.8);
      w.klang('kichern');
      w.sprich('kraehe', texte['kraehen.hell']);
      return 'nein';
    case 'auf':
    case 'zu':
      sagt(`kraehen.${zauber}`);
      return 'nein';
    case 'leicht':
      for (const k of kraehen(w)) w.kurz(`kraehe${k.nr}`, { y: k.y - 7 }, 0.6);
      sagt(w.zaehle('garten.kraehen.leicht') ? 'kraehen.leicht_wieder' : 'kraehen.leicht', 'kleine-kraehe');
      return 'wirkt';
    case 'schwer':
      w.klang('tuer-auf');
      w.kurz('vogelhaus', { y: w.dingDaten('vogelhaus').y + 1 }, 1);
      w.sprich('kraehe', texte['kraehen.schwer']);
      return 'wirkt';
  }
  return undefined;
}

/** Was die Spatzen dabei tun */
function aufSpatzen(w: Welt, ziel: Ziel, zauber: Zauber): Antwort {
  const texte = T.pfeifen.brownie as Record<string, string>;
  const wer = ziel.id;
  if (zauber === 'hell') {
    if (lacht(w)) return lachen(w);
    if (hat(w)) return undefined;
    ruft(w, wer, texte['spatzen.hell']);
    return 'nein';
  }
  const text = texte[`spatzen.${zauber}`];
  if (!text) return undefined;
  const regung: Partial<Record<Zauber, [number, number, number]>> = {
    finster: [-5, 0, 1.6],
    auf: [0, -5, 0.5],
    zu: [0, 2, 1.6],
    leicht: [0, -14, 0.8],
    schwer: [0, 7, 1.8],
  };
  const [dx, dy, s] = regung[zauber] ?? [0, 0, 1];
  const jetzt = spatz(w);
  const steht = typeof jetzt === 'object' && jetzt.x !== undefined ? jetzt.x : x(w, 'spatz');
  w.kurz('spatzen', { x: x(w, 'spatzen') + dx, y: w.dingDaten('spatzen').y + dy }, s);
  w.kurz('spatz', { x: steht + dx, y: boden(w) + dy, zustand: dy < 0 ? 'hupft' : 'sitzt' }, s);
  ruft(w, wer, text);
  return 'wirkt';
}

function aufSelbst(w: Welt, zauber: Zauber): Antwort {
  const texte = T.pfeifen.brownie as Record<string, string>;
  if (oben(w)) {
    if (zauber !== 'leicht') return undefined;
    w.pose('brownie', 'hupfen', 0.6);
    w.klang('klopfen');
    w.sprich('brownie', texte['selbst.tock']);
    return 'wirkt';
  }
  if (zauber === 'schwer') {
    // Bis zum Helm im Schnee. Beim nächsten Schritt ist sie wieder heraußen.
    w.figuren.brownie.y = boden(w) + 9;
    w.haltung('brownie', 'ducken');
    w.klang('plumps-schnee');
    w.sprich('brownie', texte['selbst.schwer']);
    return 'wirkt';
  }
  if (zauber === 'finster') {
    if (!platz(w) && !unten(w) && beimHaus(w)) return ruecken(w);
    w.pose('brownie', 'finster', 1.5);
    return undefined;
  }
  if (zauber === 'leicht') {
    if (!unten(w) && beimHaus(w)) return platz(w) ? hinauf(w) : besetzt(w);
    w.pose('brownie', 'hupfen', 0.8);
  }
  return undefined;
}

export const brownie: Gartenteil = {
  dinge(w) {
    const liste: Record<string, Dingstand> = {
      flocken: 'weich',
      fussspuren: w.gemerkt('kraehen-begruesst') ? 'da' : 'weg',
      spatz: spatz(w),
      spatzen: lacht(w) ? (w.t % 120 < 14 ? 'hupft' : 'sitzt') : w.t % 260 < 16 ? 'hupft' : 'sitzt',
    };
    return { ...liste, ...kraehenDinge(w) };
  },

  ziele(w) {
    const wo = spatz(w);
    const spatzX = typeof wo === 'object' && wo.x !== undefined ? wo.x : x(w, 'spatz');
    const ziele: Ziel[] = [
      { id: 'spalt', art: 'ding', x: x(w, 'spalt'), ausgang: true },
      { id: 'flocken', art: 'ding', x: 273, weit: 70 },
      { id: 'eiszapfen', art: 'ding', x: x(w, 'eiszapfen'), vorrang: 1 },
      { id: 'spatzen', art: 'jemand', x: x(w, 'spatzen'), weit: SPATZEN_WEIT },
      // Beim Hüpfen zählt die Mitte seiner Bahn, so zappeln die Eckerl nicht.
      { id: 'spatz', art: 'jemand', x: platz(w) && !unten(w) ? x(w, 'spatz') : spatzX, weit: SPATZ_WEIT },
    ];
    const gross = platz(w) && !unten(w);
    ziele.push({
      id: 'kraehen',
      art: 'jemand',
      x: unten(w) ? SCHNEE[2].x : x(w, 'vogelhaus'),
      weit: unten(w) ? SCHLANGE_WEIT : 44,
      vorrang: 1,
      dinge: gross && !oben(w) ? ['kraehe3'] : ['kraehe1', 'kraehe2', 'kraehe3'],
    });
    if (gross) ziele.push({ id: 'brett', art: 'ding', x: BRETT.x, kasten: [64, 100, 54, 12] });
    // Oben steht sie mitten in den Körndln, dort sind sie in Reichweite.
    if (oben(w) || hat(w)) ziele.push({ id: 'koerndln', art: 'ding', x: x(w, 'koerndln'), weit: oben(w) ? 4 : 0 });
    return ziele;
  },

  stupse,

  pfeife(w, ziel, zauber) {
    switch (ziel.id) {
      case 'selbst':
        return aufSelbst(w, zauber);
      case 'kraehen':
        return aufKraehen(w, zauber);
      case 'spatzen':
      case 'spatz':
        return aufSpatzen(w, ziel, zauber);
      case 'flocken':
      case 'eiszapfen':
        w.sprich('brownie', T.pfeifen.brownie.kalt);
        return 'nein';
    }
    return undefined;
  },

  betreten(w) {
    zeige(w);
    w.merke('im-garten');
    if (!w.gemerkt('garten-schnee')) return schnee(w);
    // Wer mit dem G neu lädt, bevor er beim Eiszapfen war, bekommt das hier.
    if (hat(w) && !w.gemerkt('eiszapfen-probiert')) return eiszapfen(w);
  },

  schritt(w) {
    if (!w.gemerkt('kraehen-begruesst') && !unten(w) && w.x <= 210) w.starte(vogelhaus(w));
    else if (hat(w) && !w.gemerkt('eiszapfen-probiert') && w.x >= x(w, 'eiszapfen') - 30 && w.x < x(w, 'spalt') - 20) w.starte(eiszapfen(w));
  },

  summen(w) {
    return platz(w) && !unten(w) && !oben(w) ? [{ paar: 'leicht', ding: 'spatz', x: x(w, 'spatz'), weit: 10 }] : [];
  },

  raetsel: [
    {
      id: 'zum-vogelhaus',
      nr: 135,
      wer: 'brownie',
      offen: (w) => w.gemerkt('im-garten'),
      fertig: (w) => w.gemerkt('kraehen-begruesst') || platz(w) || hat(w),
    },
    { id: 'kraehen-finster', nr: 140, wer: 'brownie', offen: (w) => w.gemerkt('kraehen-begruesst'), fertig: (w) => platz(w) || hat(w), nurIn: 'garten' },
    { id: 'leicht-selbst', nr: 150, wer: 'brownie', offen: platz, fertig: (w) => w.gemerkt('hinausgeworfen') || unten(w) || hat(w), nurIn: 'garten' },
    { id: 'schwer-selbst', nr: 160, wer: 'brownie', offen: (w) => w.gemerkt('hinausgeworfen'), fertig: (w) => unten(w) || hat(w), nurIn: 'garten' },
    // Durch den Spalt hört man die Spatzen noch, weiter drinnen nicht.
    { id: 'spatzen-hell', nr: 170, wer: 'brownie', offen: unten, fertig: hat, nurIn: ['garten', 'vorzimmer'] },
  ],
};

/** Wer oben steht und gehen will, wird hinausgeworfen. */
export const vonOben = (w: Welt): Szene | void => {
  if (oben(w)) return hinaus(w);
};

/** SCHWER oben gilt, egal was gerade ausgesucht ist. */
export const schwerOben = (w: Welt): Szene | void => {
  if (oben(w)) return ziehen(w);
};

/** Brownie im Vogelhaus steht fest, wo sie ist. */
export const festOben = (w: Welt): [number, number] | undefined => (oben(w) ? [BRETT.x, BRETT.x] : undefined);

/** Unterm freien Stück Brett meint sie zuerst sich selbst. */
export const selbstZuerst = (w: Welt): boolean => oben(w) || (platz(w) && !unten(w) && Math.abs(w.x - 96) <= 40);
