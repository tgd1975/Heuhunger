import daten from '../../daten/raeume/keller-brownie.json';
import T from '../../daten/texte/keller-brownie.json';
import { geh, gespraech, sag, schieb, warte, type Szene } from '../welt/szene';
import { toeneVon } from '../welt/melodien';
import type { Ziel, Zauber } from '../welt/typen';
import type { Welt } from '../welt/Welt';
import { reihum } from './helfer';
import type { Antwort, Dingstand, Raum } from './typen';

/** Brownies Keller, Kapitel 2: das A von der Oberassel. Dieselbe Kulisse wie bei Muffin, nur aufgeräumt. */

const ASSELN = ['assel1', 'assel2', 'assel3'];
const SCHALTER = ['schalter1', 'schalter2', 'schalter3'];
/** So oft schnarcht es hinter den Schaltern, in Schritten */
const SCHNARCHEN = 7 * 60;

const wach = (w: Welt): boolean => w.geloest('asseln');
/** Den Stab hat sie dann im Maul („a-geholt“). Klingen tut er erst in der Uhr („stab-a“). */
const bewilligt = (w: Welt): boolean => w.geloest('a-geholt') || w.geloest('stab-a');
const x = (w: Welt, ding: string): number => w.dingDaten(ding).x;

/** Beim Hineinkommen: Sie finden nichts mehr. */
function* hinein(w: Welt): Szene {
  yield geh('brownie', x(w, 'assel1') - 24);
  yield* gespraech(T.hinein);
  w.merke('amt-begruesst');
}

/** Schalter 3 zum zweiten Mal: Da fällt ihr das Schnarchen auf. */
function* geschnarcht(w: Welt): Szene {
  yield sag('schalter3', T.schalter3_wieder);
  w.klang('schnarchen');
  yield sag('brownie', T.geschnarcht);
  w.merke('geschnarcht');
}

/** Ein Stempel, ABGELEHNT, und sie summt dabei. */
function* stempel(w: Welt): Szene {
  w.setze('oberassel', 'stempelt');
  w.klang('stempel');
  w.setze('formular', 'abgelehnt');
  yield warte(0.7);
  for (const nr of toeneVon(w.melodien, 'hart')) {
    w.ereignis({ art: 'summ', nr });
    yield warte(0.45);
  }
  yield warte(0.5);
  w.setze('formular', 'weg');
  w.setze('oberassel', 'steht');
}

/** AUF: Sechzig Asseln stehen auf, und die Oberassel kommt selbst. */
function* wecken(w: Welt): Szene {
  w.blick = x(w, 'asselreihe');
  w.setze('asselreihe', 'wach');
  for (let i = 0; i < 3; i++) {
    w.klang('trappeln');
    yield warte(0.7);
  }
  yield* gespraech(T.geweckt);
  w.setze('oberassel', { zustand: 'steht', x: daten.breite + 30 });
  yield schieb('oberassel', x(w, 'oberassel'), 1.4);
  yield geh('brownie', x(w, 'oberassel') - 36);
  w.figuren.brownie.blick = 1;
  yield* gespraech(T.antrag);
  yield* stempel(w);
  w.loese('asseln');
}

/** WEICH: Sie nimmt die Brille ab, und am Schluss steht BEWILLIGT da. */
function* weich(w: Welt): Szene {
  w.blick = x(w, 'oberassel') - 80;
  w.setze('oberassel', 'weich');
  yield geh('brownie', x(w, 'oberassel') - 36);
  w.figuren.brownie.blick = 1;
  yield warte(0.5);
  yield* gespraech(T.weich);
  // Sechzig Asseln schauen auf den Boden, und niemand sagt etwas.
  w.fluechtig.add('amt-still');
  yield warte(1.6);
  yield* gespraech(T.tausch);
  // Sie sucht einen Stempel. Er ist ganz neu. Sie haucht ihn dreimal an.
  w.klang('lade-auf');
  yield warte(0.9);
  for (let i = 0; i < 3; i++) {
    w.kurz('oberassel', { x: x(w, 'oberassel') - 2 }, 0.25);
    yield warte(0.6);
  }
  w.klang('stempel');
  w.setze('formular', 'bewilligt');
  yield warte(0.5);
  yield* gespraech(T.bewilligt);
  yield warte(0.8);
  w.setze('formular', 'weg');
  // Stille, und dann klatscht eine Assel, mit allen Füßen.
  yield warte(1.4);
  w.klang('klatschen');
  for (let i = 0; i < 6; i++) {
    w.setze('assel2', i % 2 ? 'sitzt' : 'klatscht');
    yield warte(0.25);
  }
  w.setze('oberassel', 'ohne');
  w.setze('stab-a', 'a');
  yield warte(0.6);
  yield geh('brownie', x(w, 'stab-a') - 14);
  w.klang('gong');
  w.setze('stab-a', 'weg');
  w.haltung('brownie', 'tragen');
  yield warte(0.5);
  yield* gespraech(T.danke);
  w.loese('a-geholt');
}

function stupse(w: Welt, ziel: Ziel): Szene | void {
  const s = T.stupsen;
  const sag = (wer: string, liste: string[], id: string = ziel.id) => w.sprich(wer, reihum(w, `amt.${id}`, liste));
  switch (ziel.id) {
    case 'kellerstiege':
      w.wechsle('vorzimmer');
      return;
    case 'birne':
      return sag('brownie', s.birne);
    case 'asseln':
      return sag('assel', s.asseln);
    case 'wand':
      return sag('brownie', s.wand);
    case 'formular':
      return sag('brownie', s.formular);
    case 'asselreihe':
      if (wach(w)) return sag('asseln', s.muntere, 'muntere');
      w.klang('schnarchen');
      return sag('brownie', s.schlafende);
    case 'oberassel':
      if (bewilligt(w)) return sag('oberassel', s.oberassel_danach, 'danach');
      w.klang('stempel');
      w.kurz('oberassel', 'stempelt', 0.8);
      w.kurz('formular', 'abgelehnt', 1.2);
      return sag('oberassel', s.oberassel);
    case 'schalter1':
    case 'schalter2':
    case 'schalter3': {
      w.klang('tick');
      w.kurz(ziel.id, 'offen', 2.5);
      // Wer im Kreis geht, hört beim zweiten Mal den zweiten Satz.
      const nr = w.zaehle(`amt.${ziel.id}`);
      if (ziel.id === 'schalter3') {
        if (nr === 0) return gespraech(T.schalter3);
        if (!wach(w) && !w.gemerkt('geschnarcht')) return geschnarcht(w);
        return w.sprich('schalter3', T.schalter3_wieder);
      }
      const liste = ziel.id === 'schalter1' ? T.schalter1 : T.schalter2;
      return w.sprich(ziel.id, liste[Math.min(nr, 1)]);
    }
  }
}

/** Eine Melodie auf Asseln im Dienst, ob am Schalter oder davor. */
function asseln(w: Welt, sprecher: string, zauber: Zauber): Antwort {
  const text = (T.pfeifen.asseln as Record<string, string | undefined>)[zauber];
  if (!text) return undefined;
  w.sprich(sprecher, text);
  /** Alle drei vor den Laden gleichzeitig */
  const alle = (stand: (name: string) => Dingstand) => ASSELN.forEach((name) => w.kurz(name, stand(name), 1.2));
  if (zauber === 'hell') {
    w.klang('kichern');
    w.klang('stempel');
    return 'wirkt';
  }
  if (zauber === 'finster') {
    alle((name) => ({ x: x(w, name) + (x(w, name) < w.x ? -6 : 6) }));
    return 'wirkt';
  }
  if (zauber === 'leicht') {
    w.klang('klopfen');
    alle((name) => ({ y: w.dingDaten(name).y - 6 }));
    return 'wirkt';
  }
  return 'nein';
}

/** Die Sechzig hinter den Schaltern, solange sie schlafen */
function schlafende(w: Welt, zauber: Zauber): Antwort {
  if (zauber === 'auf') return wecken(w);
  const texte = T.pfeifen.schlafende;
  if (zauber === 'zu') {
    w.klang('schnarchen');
    w.klang('schnarchen');
    w.sprich('brownie', texte.zu);
    return 'nein';
  }
  if (zauber === 'hell') {
    w.klang('kichern');
    w.sprich('brownie', texte.hell);
    return 'wirkt';
  }
  w.sprich('brownie', texte.sonst);
  return 'nein';
}

/** Die Oberassel, solange sie noch hart ist */
function oberassel(w: Welt, zauber: Zauber): Antwort {
  if (zauber === 'weich') return weich(w);
  const antwort = (T.pfeifen.oberassel as Record<string, { wer: string; text: string } | undefined>)[zauber];
  if (!antwort) return undefined;
  if (zauber === 'hart') {
    w.klang('stempel');
    w.kurz('oberassel', 'stempelt', 0.8);
  }
  w.sprich(antwort.wer, antwort.text);
  return 'nein';
}

function pfeife(w: Welt, ziel: Ziel, zauber: Zauber): Antwort {
  switch (ziel.id) {
    case 'asseln':
      return asseln(w, 'assel', zauber);
    case 'schalter1':
    case 'schalter2':
    case 'schalter3':
      w.kurz(ziel.id, 'offen', 2);
      return asseln(w, ziel.id, zauber);
    case 'asselreihe':
      return wach(w) ? asseln(w, 'asseln', zauber) : schlafende(w, zauber);
    case 'oberassel':
      return bewilligt(w) ? undefined : oberassel(w, zauber);
    case 'wand':
    case 'birne':
      w.sprich('brownie', T.pfeifen.sachen);
      return 'nein';
  }
  return undefined;
}

export const kellerBrownie: Raum = {
  id: 'keller',
  name: T.name,
  daten,

  kulisse: () => 'keller-hell',
  musik: (w) => (w.fluechtig.has('amt-still') ? null : 'keller-brownie'),
  grenzen: () => [20, daten.breite - 16],

  anDerGrenze(w, seite) {
    if (seite === -1) w.wechsle('vorzimmer');
  },

  ankunft: () => 48,

  dinge(w) {
    return {
      asselreihe: wach(w) ? 'wach' : 'schlaeft',
      oberassel: bewilligt(w) ? 'ohne' : wach(w) ? 'steht' : 'weg',
      gelb: wach(w) ? 'liegt' : 'weg',
    };
  },

  ziele(w) {
    const ziele: Ziel[] = [
      { id: 'kellerstiege', art: 'ding', x: x(w, 'kellerstiege'), ausgang: true },
      { id: 'birne', art: 'ding', x: x(w, 'birne') },
      { id: 'asseln', art: 'jemand', x: x(w, 'assel2'), weit: 14, dinge: ASSELN },
      ...SCHALTER.map((id): Ziel => ({ id, art: 'jemand', x: x(w, id) })),
      // Die großen Ziele dahinter gehen erst vor, wenn nichts Kleines in Reichweite ist.
      { id: 'asselreihe', art: 'jemand', x: x(w, 'asselreihe'), weit: 150, vorrang: -0.25 },
      { id: 'wand', art: 'ding', x: x(w, 'wand'), weit: 150, vorrang: -0.5 },
    ];
    if (wach(w)) {
      ziele.push(
        { id: 'oberassel', art: 'jemand', x: x(w, 'oberassel') - 22, weit: 14, dinge: ['oberassel'] },
        { id: 'formular', art: 'ding', x: x(w, 'gelb'), dinge: ['gelb'] },
      );
    }
    return ziele;
  },

  stupse,
  pfeife,

  summen(w) {
    // Jeder Stempel summt es noch einmal.
    return wach(w) && !bewilligt(w) ? [{ paar: 'hart', ding: 'oberassel', x: x(w, 'oberassel') - 22, weit: 14 }] : [];
  },

  sprecher(w, wer) {
    const orte: Record<string, [string, number]> = {
      assel: ['assel2', 30],
      asseln: ['asselreihe', 30],
      oberassel: ['oberassel', 48],
      schalter1: ['schalter1', 46],
      schalter2: ['schalter2', 46],
      schalter3: ['schalter3', 46],
    };
    const ort = orte[wer];
    if (!ort) return undefined;
    // Ruft die Oberassel, bevor sie da ist, kommt es von dort, wo sie gleich steht.
    const d = w.ding(ort[0]) ?? w.dingDaten(ort[0]);
    return { x: d.x, y: d.y - ort[1] };
  },

  schritt(w) {
    if (!wach(w) && !w.blase && !w.kasterl.toene.length && w.t % SCHNARCHEN === 0) w.klang('schnarchen');
  },

  betreten(w) {
    // Nach dem Bewilligen ist es im Keller sehr still, bis man wieder hereinkommt.
    w.fluechtig.delete('amt-still');
    if (bewilligt(w)) {
      if (!w.geloest('stab-a') && !w.geloest('treffen-2')) w.haltung('brownie', 'tragen');
      return;
    }
    if (!w.gemerkt('amt-begruesst')) return hinein(w);
  },

  raetsel: [
    {
      id: 'hinunter-brownie',
      nr: 200,
      wer: 'brownie',
      offen: (w) => w.geloest('treffen-1'),
      fertig: (w) => w.gemerkt('amt-begruesst') || bewilligt(w),
    },
    { id: 'asseln', nr: 210, wer: 'brownie', offen: (w) => w.gemerkt('amt-begruesst'), fertig: wach, nurIn: 'keller' },
    { id: 'oberassel', nr: 220, wer: 'brownie', offen: wach, fertig: bewilligt, nurIn: 'keller' },
  ],
};
