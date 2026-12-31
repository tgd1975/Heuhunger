import M from '../../daten/raeume/mai.json';
import S from '../../daten/raeume/schluss.json';
import vorzimmer from '../../daten/raeume/vorzimmer.json';
import T from '../../daten/texte/mai.json';
import { gespraech, sag, schieb, warte, type Szene } from '../welt/szene';
import type { Welt } from '../welt/Welt';
import type { Dingstand, Raum, Raumdaten } from './typen';

/** IM MAI: die Szene für alle, die beide durchhaben. Man schaut zu und drückt weiter. */

/** Wie der Bilch gerade ausschaut */
const BILCH = new WeakMap<Welt, string>();
const daten: Raumdaten = { ...vorzimmer, dinge: { ...vorzimmer.dinge, ...M.dinge } };
const PENDEL = ['links', 'mitte', 'rechts', 'mitte'];

function* mai(w: Welt): Szene {
  w.blick = M.kamera;
  yield warte(1.6);
  // Die Tür vom Dachboden geht auf, und heraus kommt er.
  w.klang('tuer-auf');
  yield warte(0.8);
  BILCH.set(w, 'froh');
  for (const [x, y] of [...S.stufen].reverse()) {
    w.setze('bilch', { x, y });
    yield warte(0.3);
  }
  w.setze('bilch', { y: vorzimmer.boden });
  yield schieb('bilch', M.bilch_unten, 0.4);
  yield warte(0.6);
  // Er hält Muffin den Hut hin.
  BILCH.set(w, 'reicht');
  yield warte(1.6);
  yield sag(T.behalt[0], T.behalt[1]);
  BILCH.set(w, 'froh');
  yield warte(1);
  // Er bleibt vor dem Bild über der Uhr stehen.
  yield schieb('bilch', M.bilch_bild, 2.4);
  yield warte(2.4);
  yield* gespraech(T.frage);
  yield warte(0.8);
  BILCH.set(w, 'bloss');
  w.setze('patschen', 'da');
  w.klang('klopfen');
  yield warte(1.6);
  w.klang('klatschen');
  BILCH.set(w, 'turnt');
  yield sag(T.morgen[0], T.morgen[1]);
  yield warte(2.5);
  yield sag(T.zu[0], T.zu[1]);
  w.ereignis({ art: 'hinaus', nach: 'wahl' });
}

export const maiRaum: Raum = {
  id: 'mai',
  name: T.name,
  daten,
  kulisse: () => 'vorzimmer-mai',
  musik: () => 'mai',
  ankunft: () => M.muffin,

  dinge(w) {
    const liste: Record<string, Dingstand> = {
      fenster: 'mai',
      kaefer: 'wach',
      'stab-c': 'weg',
      'stab-d': 'weg',
      'stab-e': 'weg',
      heft: 'weg',
      spuren: 'weg',
      'uhr-kasten': 'zu',
      zeiger: '1800',
      scheibe: '2',
      pendel: PENDEL[Math.floor(w.t / 30) % PENDEL.length],
      'haken-c': 'c',
      'haken-d': 'd',
      'haken-e': 'e',
      'haken-f': 'f',
      'haken-g': 'g',
      'haken-a': 'a',
      'haken-h': 'h',
      'haken-c2': 'c2',
    };
    const bilch = BILCH.get(w);
    // Er turnt, und es hört nicht auf.
    if (bilch) liste.bilch = bilch === 'turnt' ? (w.t % 48 < 24 ? 'turnt1' : 'turnt2') : bilch;
    return liste;
  },

  ziele: () => [],
  stupse: () => undefined,
  pfeife: () => undefined,
  raetsel: [],

  // Nur zum Anschauen: Hier wird nie gespeichert, sonst wäre der laufende Stand überschrieben.
  nieSpeichern: true,

  betreten(w) {
    w.loese('hut');
    w.merke('hut-ab');
    w.stelle('muffin', M.muffin, 1);
    w.stelle('brownie', M.brownie, 1);
    return mai(w);
  },

  begleiter: (w) => ({ x: w.wer === 'muffin' ? M.brownie : M.muffin, blick: 1, ziel: false }),
};
