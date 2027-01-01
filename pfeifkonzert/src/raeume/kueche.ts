import daten from '../../daten/raeume/kueche.json';
import T from '../../daten/texte/kueche.json';
import { geh, gespraech, musikHalt, schieb, warte, type Szene } from '../welt/szene';
import type { Wer, Ziel, Zauber } from '../welt/typen';
import type { Welt } from '../welt/Welt';
import { reihum } from './helfer';
import type { Antwort, Dingstand, Raum } from './typen';

/** Wo die beiden am Anfang am Gitter stehen */
const GITTER: Record<Wer, number> = { muffin: 92, brownie: 122 };
/** So weit kommt man ohne Hut: bis zum Ende vom Tisch. */
const tischende = (w: Welt): number => w.dingDaten('tisch').x - 52;
/** Wo die Oma steht, wenn sie die Hand am Griff hat */
const griff = (w: Welt): number => w.dingDaten('kuehlschrank').x - 36;
const unterTisch = (w: Welt): number => w.dingDaten('tisch').x - 10;

const vorspielLaeuft = (w: Welt): boolean => !w.geloest('pfiff');
/** Die Kerze summt ihr Lied, sobald man das Heft hat, außer sie ist aus. */
const kerzeSummt = (w: Welt): boolean => w.hatHeft && !w.fluechtig.has('kranz-aus');
/** Vor dem Vorzimmer geht die andere Figur noch mit. */
const zuZweit = (w: Welt): boolean => !w.gemerkt('aufgeteilt');

/** Die Oma steht auf und geht zum Kühlschrank, und dann ist kein Ton mehr da. */
function* oma(w: Welt): Szene {
  w.blick = 330;
  w.pose('muffin', 'pfeifen', 1);
  w.pose('brownie', 'pfeifen', 1);
  const bisStill = yield musikHalt();
  yield warte(0.6);
  w.klang('schweben');
  yield schieb('oma', griff(w), Math.max(2.6, bisStill - 0.6), ['geh1', 'geh2']);
  w.setze('oma', 'griff');
  yield warte(0.8);
  // Zurück zu den beiden am Gitter
  w.blick = undefined;
  w.merke('stumm');
  yield warte(0.6);
  w.pose('brownie', 'stumm', 1.2);
  yield warte(1.4);
  yield* gespraech(T.stille);
  // Beide sollen im Bild sein, wenn sie auseinanderlaufen.
  w.blick = (unterTisch(w) + griff(w) - 30) / 2;
  yield geh('brownie', griff(w) - 30);
  yield geh('muffin', unterTisch(w));
  w.haltung('muffin', 'ducken');
  yield* gespraech(T.warten);
  w.lerne('auf');
  w.bild('auf');
  w.loese('pfiff');
}

function* hut(w: Welt): Szene {
  w.klang('papier');
  w.setze('papier', 'eckig');
  w.setze('nuesse', 'eine');
  w.pose(w.wer, 'staunen', 0.8);
  yield warte(0.6);
  w.loese('hut');
  w.pose(w.andere, 'staunen', 0.8);
  yield warte(0.4);
  yield* gespraech(T.hut);
  // Ohne Worte: Mit Dach geht es zur Tür hinaus.
  yield* zurTuer(w);
}

/** Die andere Figur läuft zur Tür ins Vorzimmer, wartet dort und kommt zurück. */
function* zurTuer(w: Welt): Szene {
  const zurueck = w.figuren[w.andere].x;
  // Die Tür soll ganz im Bild sein.
  w.blick = w.dingDaten('tuer').x;
  yield geh(w.andere, w.dingDaten('tuer').x + 14);
  w.pose(w.andere, 'staunen', 0.9);
  yield warte(0.9);
  w.blick = undefined;
  yield geh(w.andere, zurueck);
}

/** Wer nach zwei Hinweisen noch hängt, sieht es bei der anderen Figur. */
function* pfeifVor(w: Welt): Szene {
  for (const ton of w.melodien.auf) {
    w.pose(w.andere, 'pfeifen', 0.5);
    w.ereignis({ art: 'summ', nr: ton });
    yield warte(0.6);
  }
}

function* zupfVor(w: Welt): Szene {
  const zurueck = w.figuren[w.andere].x;
  yield geh(w.andere, w.dingDaten('papier').x);
  w.pose(w.andere, 'stupsen', 0.6);
  w.klang('papier');
  w.kurz('papier', { y: w.dingDaten('papier').y - 3 }, 0.4);
  yield warte(0.8);
  yield geh(w.andere, zurueck);
}

type Sprueche = Record<string, string[] | undefined>;

function stupse(w: Welt, ziel: Ziel): Szene | void {
  const meine: Sprueche = T.stupsen[w.wer];
  if (ziel.id === 'begleiter') return w.sprich(w.andere, reihum(w, `kueche.${w.andere}`, meine[w.andere]!));
  if (ziel.id === 'tuer') {
    w.wechsle('vorzimmer');
    return;
  }
  if (ziel.id === 'papier' && !w.geloest('hut')) return hut(w);
  let id = ziel.id;
  if (id === 'kranz' && kerzeSummt(w)) id = 'kranz_summt';
  // Solange kein Ton da ist, soll er nicht nach einem Rätsel ausschauen.
  if (id === 'kuehlschrank' && !w.geloest('klangstaebe')) id = w.geloest('hut') ? 'kuehlschrank_hut' : 'kuehlschrank_zeit';
  if (id === 'lampe' && w.wer === 'muffin' && w.geloest('hut')) id = 'lampe_hut';
  if (id === 'wasserhahn' && w.wer === 'brownie') w.pose(w.wer, 'pfeifen', 1.5);
  const liste = meine[id];
  if (liste) w.sprich(w.wer, reihum(w, `kueche.${id}`, liste));
}

/** Schaltet die Lampe über der Abwasch. */
function lampe(w: Welt, an: boolean): Antwort {
  if (w.fluechtig.has('lampe-an') === an) return 'schon';
  if (an) w.fluechtig.add('lampe-an');
  else w.fluechtig.delete('lampe-an');
  w.klang(an ? 'licht-an' : 'licht-aus');
  return 'wirkt';
}

/** Was sich bei Muffin an einem Ding bewegt. Die Sprüche stehen in den Texten unter „ding.zauber“. */
function dingZauber(w: Welt, id: string, zauber: Zauber): Antwort {
  const hoch = (ding: string, um: number): 'wirkt' => {
    w.klang('schweben');
    w.kurz(ding, { y: w.dingDaten(ding).y - um }, 1.2);
    return 'wirkt';
  };
  const als = (ding: string, stand: Dingstand, klang?: string): 'wirkt' => {
    if (klang) w.klang(klang);
    w.kurz(ding, stand, 1.5);
    return 'wirkt';
  };
  switch (`${id}.${zauber}`) {
    case 'lampe.hell':
      return lampe(w, true);
    case 'lampe.finster':
      return lampe(w, false);
    case 'kuehlschrank.auf':
      w.klang('kuehlschrank');
      w.kurz('kuehlschrank', { x: w.dingDaten('kuehlschrank').x + 1 }, 0.2);
      return 'nein';
    case 'kuehlschrank.finster':
      return als('kuehlschrank', 'finster', 'licht-aus');
    case 'kuehlschrank.leicht':
      w.klang('klatschen');
      return hoch('kuehlschrank', 3);
    case 'wasserhahn.auf':
      return als('wasserhahn', 'offen');
    case 'wasserhahn.leicht':
      return als('tropfen', 'hoch', 'tropfen');
    case 'wasserhahn.schwer':
      return als('tropfen', 'dick', 'tropfen');
    case 'spueler.auf':
      return als('spueler', 'offen', 'lade-auf');
    case 'spueler.leicht':
      w.klang('eis-klirrt');
      return hoch('spueler', 2);
    case 'fenster.auf':
      return als('fenster', 'spalt', 'tuer-auf');
    case 'kranz.hell':
      if (w.fluechtig.delete('kranz-aus')) {
        w.klang('licht-an');
        return 'wirkt';
      }
      return als('kranz', 'drei', 'licht-an');
    case 'kranz.finster':
      if (w.fluechtig.has('kranz-aus')) return 'schon';
      w.fluechtig.add('kranz-aus');
      w.klang('licht-aus');
      return 'wirkt';
    case 'kranz.leicht':
      return hoch('kranz', 10);
    case 'papier.leicht':
      w.klang('papier');
      return hoch('papier', 6);
    case 'tuerl.zu':
      if (w.fluechtig.has('tuerl-zu')) return 'schon';
      w.fluechtig.add('tuerl-zu');
      w.klang('tuer-zu');
      return 'wirkt';
    case 'tuerl.auf':
      if (!w.fluechtig.delete('tuerl-zu')) return 'schon';
      w.klang('tuer-auf');
      return 'wirkt';
    case 'oma.leicht':
      return hoch('oma', 3);
  }
  return undefined;
}

/** Muffin pfeift, und die Dinge folgen. */
function pfeifeMuffin(w: Welt, ziel: Ziel, zauber: Zauber): Antwort {
  const texte = T.pfeifen.muffin as Record<string, string | undefined>;
  const id = ziel.id === 'begleiter' ? 'brownie' : ziel.id;
  const text = texte[`${id}.${zauber}`];
  if (id === 'brownie') {
    if (!text) return undefined;
    w.pose('brownie', zauber === 'leicht' ? 'hupfen' : 'staunen', 1);
    w.sprich('brownie', text);
    return 'wirkt';
  }
  const antwort = dingZauber(w, id, zauber);
  if (antwort === 'schon') return 'schon';
  if (text) w.sprich('muffin', text);
  // Ein Spruch ohne Wirkung zählt trotzdem als Antwort.
  return antwort ?? (text ? 'nein' : undefined);
}

/** Brownie pfeift, und wer Hunger hat, hört hin. */
function pfeifeBrownie(w: Welt, ziel: Ziel, zauber: Zauber): Antwort {
  const texte = T.pfeifen.brownie as Record<string, string | undefined>;
  if (ziel.id === 'begleiter') {
    const text = texte[`muffin.${zauber}`];
    if (!text) return undefined;
    w.sprich('muffin', text);
    if (zauber === 'auf') return 'nein';
    if (zauber === 'hell') w.merke('muffin-gekichert');
    const posen = { hell: 'lachen', finster: 'staunen', zu: 'schlafen', leicht: 'hupfen', schwer: 'sitzen' } as const;
    w.pose('muffin', posen[zauber as keyof typeof posen], zauber === 'zu' ? 3 : 1.5);
    return 'wirkt';
  }
  if (ziel.id === 'kuehlschrank') {
    w.sprich('brownie', texte.kuehlschrank!);
    return 'nein';
  }
  const text = texte[`${ziel.id}.${zauber}`];
  if (!text) return undefined;
  w.sprich('brownie', text);
  if (ziel.id === 'selbst' && (zauber === 'zu' || zauber === 'hell')) {
    w.pose('brownie', zauber === 'zu' ? 'schlafen' : 'lachen', 1.5);
    return 'wirkt';
  }
  return 'nein';
}

export const kueche: Raum = {
  id: 'kueche',
  name: T.name,
  daten,

  musik(w) {
    if (!w.geloest('pfiff')) return w.gemerkt('stumm') ? null : 'kueche-anfang';
    return w.tonzahl >= 3 && w.tonzahl <= 7 ? `haus-${w.tonzahl}` : null;
  },

  grenzen(w) {
    if (vorspielLaeuft(w)) return [w.x, w.x];
    return [w.geloest('hut') ? 20 : tischende(w), daten.breite - 12];
  },

  anDerGrenze(w, seite) {
    if (seite !== -1 || vorspielLaeuft(w)) return;
    if (!w.geloest('hut')) return gespraech(T.kein_dach);
    w.wechsle('vorzimmer');
  },

  ankunft(w, von) {
    if (vorspielLaeuft(w)) return GITTER[w.wer];
    if (von === 'vorzimmer') return 30;
    return w.wer === 'muffin' ? unterTisch(w) : griff(w) - 30;
  },

  begleiter(w) {
    if (vorspielLaeuft(w)) return { x: GITTER[w.andere], blick: 1, ziel: false };
    if (zuZweit(w)) return { folgt: true };
    // Muffin sitzt unterm Tisch, während Brownie unterwegs ist.
    return w.wer === 'brownie' && !w.geloest('treffen-1') ? { x: unterTisch(w), blick: 1, pose: 'ducken' } : null;
  },

  dinge(w) {
    const lampeAn = w.fluechtig.has('lampe-an') ? 'an' : 'aus';
    return {
      oma: w.geloest('pfiff') ? { x: griff(w), zustand: 'griff' } : 'sitzt',
      lampe: lampeAn,
      lampenschein: lampeAn,
      tuerl: w.fluechtig.has('tuerl-zu') ? 'zu' : 'offen',
      kranz: w.fluechtig.has('kranz-aus') ? 'aus' : 'brennt',
      papier: w.geloest('hut') ? 'eckig' : 'ganz',
      nuesse: w.geloest('hut') ? 'eine' : 'zwei',
    };
  },

  ziele(w) {
    if (vorspielLaeuft(w)) return [];
    const x = (name: string): number => w.ding(name)?.x ?? w.dingDaten(name).x;
    return [
      { id: 'tuer', art: 'ding', x: x('tuer'), ausgang: true },
      { id: 'haeusl', art: 'ding', x: x('haeusl'), weit: 20 },
      { id: 'tuerl', art: 'ding', x: x('tuerl') },
      { id: 'kranz', art: 'ding', x: x('kranz') },
      { id: 'papier', art: 'ding', x: x('papier'), vorrang: w.geloest('hut') ? 0 : 1 },
      { id: 'fenster', art: 'ding', x: x('fenster') },
      { id: 'wasserhahn', art: 'ding', x: x('wasserhahn'), dinge: ['wasserhahn', 'tropfen'] },
      { id: 'lampe', art: 'ding', x: x('lampe') },
      { id: 'spueler', art: 'ding', x: x('spueler') },
      { id: 'oma', art: 'jemand', x: x('oma') },
      { id: 'kuehlschrank', art: 'ding', x: x('kuehlschrank') },
    ];
  },

  vorab(w, ruf) {
    if (!vorspielLaeuft(w)) return false;
    return ruf.art === 'zauber' && ruf.zauber === 'auf' ? oma(w) : false;
  },

  stupse,

  pfeife(w, ziel, zauber) {
    return w.wer === 'muffin' ? pfeifeMuffin(w, ziel, zauber) : pfeifeBrownie(w, ziel, zauber);
  },

  summen(w) {
    return kerzeSummt(w) ? [{ paar: 'hell', ding: 'kranz', x: w.dingDaten('kranz').x }] : [];
  },

  blinkt(w) {
    return vorspielLaeuft(w) && !w.gemerkt('stumm') ? w.melodien.auf : undefined;
  },

  betreten(w) {
    if (vorspielLaeuft(w) && !w.gemerkt('stumm')) return gespraech(T.vorspiel);
  },

  raetsel: [
    { id: 'pfiff', nr: 10, fertig: (w) => w.geloest('pfiff'), vormachen: pfeifVor },
    { id: 'hut', nr: 20, offen: (w) => w.geloest('pfiff'), fertig: (w) => w.geloest('hut'), vormachen: zupfVor },
    { id: 'ins-vorzimmer', nr: 25, offen: (w) => w.geloest('hut'), fertig: (w) => w.gemerkt('vorzimmer-begruesst') || w.geloest('klangstaebe'), nurIn: 'kueche', vormachen: zurTuer },
    { id: 'hell', nr: 120, offen: (w) => w.hatHeft, fertig: (w) => w.kann('hell') },
    { id: 'hell-probiert', nr: 125, wer: 'brownie', offen: (w) => w.kann('hell'), fertig: (w) => w.gemerkt('muffin-gekichert'), nurIn: 'kueche' },
  ],
};
