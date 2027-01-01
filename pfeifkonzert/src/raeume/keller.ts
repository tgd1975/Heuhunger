import daten from '../../daten/raeume/keller.json';
import T from '../../daten/texte/keller.json';
import { geh, gespraech, warte, type Szene } from '../welt/szene';
import type { Ziel, Zauber } from '../welt/typen';
import type { Welt } from '../welt/Welt';
import { reihum } from './helfer';
import type { Antwort, Dingstand, Raum } from './typen';

/** Muffins Keller, Kapitel 1: das F aus der Lade */

/** So nah an der Lade springen die Eckerl auf sie über. */
const DAVOR = 24;
/** So weit hört man die richtige Lade beim Klopfen laut und überhaupt. */
const HOERT = { laut: 24, leise: 100 };

const hell = (w: Welt): boolean => w.gemerkt('kellerlicht');
const schwebt = (w: Welt): boolean => w.geloest('berg');
const offen = (w: Welt): boolean => w.gemerkt('wand-offen');
const fertig = (w: Welt): boolean => w.geloest('lade');
const ladeX = (w: Welt): number => w.dingDaten('lade').x;
/** Die Assel geht mit ihren Akten hin und her, links vom Berg. */
const asselX = (w: Welt): number =>
  schwebt(w) ? w.dingDaten('berg').x - 30 : Math.round(w.dingDaten('berg').x - 58 + Math.sin(w.t / 50) * 10);

function licht(w: Welt, an: boolean): void {
  if (an) {
    w.merke('kellerlicht');
    w.vergiss('birne-aus');
  } else {
    w.vergiss('kellerlicht');
    w.merke('birne-aus');
  }
  w.klang(an ? 'licht-an' : 'licht-aus');
  w.bild(an ? 'hell' : 'finster');
}

/** Das erste Mal hell: Die Schalter leeren sich. */
function* feierabend(w: Welt): Szene {
  licht(w, true);
  w.setze('beamte', 'da');
  yield warte(0.5);
  yield* gespraech(T.licht);
  w.klang('trappeln');
  w.setze('beamte', 'weg');
  yield warte(0.5);
  w.loese('licht');
}

/** Der Aktenberg schwebt. */
function* berg(w: Welt): Szene {
  w.klang('schweben');
  const ort = w.dingDaten('berg');
  w.setze('berg', { zustand: 'schwebt1', y: ort.y - 12 });
  yield warte(0.5);
  w.setze('berg', { zustand: 'schwebt2', y: ort.y - 40 });
  yield warte(0.7);
  w.setze('assel', 'sitzt');
  w.loese('berg');
  yield* gespraech(T.und_jetzt);
}

/** Die richtige Lade geht auf, und am Schluss ist alles aufgeräumt. */
function* lade(w: Welt): Szene {
  w.klang('lade-auf');
  w.setze('lade', 'offen');
  yield warte(0.5);
  w.setze('stab-f', 'f');
  w.klang('gong');
  yield warte(0.7);
  yield* gespraech(T.zettel);
  w.setze('stab-f', 'weg');
  w.haltung('muffin', 'tragen');
  yield warte(0.4);
  yield geh('muffin', w.dingDaten('oberassel').x - 34);
  yield* gespraech(T.antrag);
  w.haltung('muffin', 'tragen');
  yield geh('muffin', w.dingDaten('kellerstiege').x + 26);
  w.haltung('muffin', 'tragen');
  w.figuren.muffin.blick = 1;
  w.blick = 260;
  yield warte(1.2);
  // Schnitt: Alles liegt in den Laden, und jede ist beschriftet.
  w.ereignis({ art: 'schnitt' });
  w.merke('aufgeraeumt');
  w.vergiss('wand-offen');
  w.setze('lade', 'zu');
  w.setze('wand', 'ordentlich');
  for (const d of ['berg', 'zettel', 'gelb', 'blatt1', 'blatt2', 'blatt3']) w.setze(d, 'weg');
  yield warte(1.4);
  w.loese('lade');
  yield* gespraech(T.so);
}

/** Klopfen: Die richtige Lade klingt mit, je näher, desto lauter. */
function klopfe(w: Welt): void {
  w.klang('klopfen');
  const weit = Math.abs(w.x - ladeX(w));
  if (!fertig(w) && weit <= HOERT.leise) {
    w.klang(weit <= HOERT.laut ? 'gong' : 'gong-leise');
    w.kurz('lade', 'klingt1', weit <= HOERT.laut ? 0.9 : 0.4);
    w.merke('lade-gehoert');
  }
  const siebente = w.zaehle('keller.klopfen') % 7 === 6;
  w.sprich(siebente ? 'schalter2' : 'muffin', siebente ? T.stupsen.besetzt[0] : T.stupsen.wand[0]);
}

function stupse(w: Welt, ziel: Ziel): Szene | void {
  const s = T.stupsen;
  const sag = (wer: string, liste: string[], id: string = ziel.id) => w.sprich(wer, reihum(w, `keller.${id}`, liste));
  if (ziel.id === 'kellerstiege') {
    w.wechsle('vorzimmer');
    return;
  }
  if (!hell(w)) {
    if (ziel.id === 'birne') return sag('muffin', s.birne_finster);
    return sag('stimme', s.finster, 'finster');
  }
  switch (ziel.id) {
    case 'birne':
      return sag('muffin', s.birne_finster);
    case 'schild':
      return sag('muffin', s.schild);
    case 'schalter1':
    case 'schalter2':
    case 'schalter3':
      w.klang('tick');
      return sag(ziel.id, s[ziel.id]);
    case 'berg':
      w.pose('muffin', 'stupsen', 0.8);
      return sag('muffin', s.berg);
    case 'assel':
      if (fertig(w)) return sag('assel', s.assel_fertig, 'assel_fertig');
      if (schwebt(w)) return sag('assel', s.assel_schwebt);
      if (!w.gemerkt('assel-gefragt')) {
        w.merke('assel-gefragt');
        return gespraech(T.fundsache);
      }
      return sag('assel', s.assel);
    case 'wand':
      if (offen(w)) return sag('muffin', s.wand_offen);
      return klopfe(w);
    case 'lade':
      return klopfe(w);
    case 'zettel':
      return sag('muffin', s.zettel);
    case 'gelb':
      return gespraech([
        ['muffin', s.gelb[0]],
        ['stimme', s.gelb_assel[0]],
      ]);
    case 'oberassel':
      return sag('oberassel', fertig(w) ? s.oberassel_fertig : s.oberassel);
  }
}

/** Die ganze Ladenwand */
function wand(w: Welt, zauber: Zauber): Antwort {
  const texte = T.pfeifen;
  if (zauber === 'auf') {
    if (offen(w)) return 'schon';
    if (w.gemerkt('aufgeraeumt')) {
      w.sprich('muffin', texte['wand.auf_ordentlich']);
      return 'nein';
    }
    w.merke('wand-offen');
    w.klang('schneesturm');
    w.kurz('formular', 'leer', 1.5);
    w.sprich('muffin', texte['wand.auf']);
    return 'wirkt';
  }
  if (zauber === 'zu') {
    if (!offen(w)) return 'schon';
    w.vergiss('wand-offen');
    w.klang('tuer-zu');
    w.klang('gong');
    w.kurz('lade', 'klingt2', 0.9);
    return 'wirkt';
  }
  if (zauber === 'hell') {
    w.sprich('muffin', w.gemerkt('aufgeraeumt') ? texte['wand.hell_ordentlich'] : texte['wand.hell']);
    return 'nein';
  }
  if (zauber === 'leicht' || zauber === 'schwer') {
    w.sprich('muffin', texte[`wand.${zauber}`]);
    return 'nein';
  }
  return undefined;
}

function pfeife(w: Welt, ziel: Ziel, zauber: Zauber): Antwort {
  const texte = T.pfeifen as Record<string, string>;
  const nein = (wer: string, schluessel: string): Antwort => {
    const text = texte[schluessel];
    if (!text) return undefined;
    w.sprich(wer, text);
    return 'nein';
  };
  if (!hell(w)) {
    if (zauber === 'auf') return nein('stimme', 'finster.auf');
    if (ziel.id === 'birne' && zauber === 'finster') return 'schon';
    return undefined;
  }
  switch (ziel.id) {
    case 'birne':
      if (zauber === 'finster') {
        licht(w, false);
        w.sprich('asseln', texte['birne.finster']);
        return 'wirkt';
      }
      return zauber === 'hell' ? 'schon' : undefined;
    case 'assel':
      if (zauber === 'leicht' && !schwebt(w)) {
        w.klang('papier');
        w.kurz('blatt1', { zustand: '1', x: asselX(w), y: 100 }, 1.5);
        w.sprich('assel', texte['assel.leicht']);
        return 'wirkt';
      }
      return undefined;
    case 'berg':
      if (zauber === 'leicht') return schwebt(w) ? 'schon' : berg(w);
      if (zauber === 'auf') {
        w.klang('papier');
        w.sprich('muffin', texte['berg.auf']);
        return 'wirkt';
      }
      if (zauber === 'schwer') {
        w.klang('klopfen');
        w.sprich('muffin', texte['berg.schwer']);
        if (!schwebt(w)) return 'nein';
        w.merke('berg-daneben');
        return 'wirkt';
      }
      return nein('muffin', `berg.${zauber}`);
    case 'schalter1':
    case 'schalter2':
    case 'schalter3':
      if (zauber === 'auf') {
        w.klang('tuer-auf');
        w.kurz(ziel.id, 'offen', 1.8);
        w.sprich('assel', texte['schalter.auf']);
        return 'wirkt';
      }
      return zauber === 'zu' ? nein(ziel.id, 'schalter.zu') : undefined;
    case 'wand':
      return wand(w, zauber);
    case 'lade':
      if (zauber === 'auf') return lade(w);
      return nein('muffin', `lade.${zauber}`);
    case 'oberassel':
      return nein('muffin', 'oberassel');
  }
  return undefined;
}

export const keller: Raum = {
  id: 'keller',
  name: T.name,
  daten,

  kulisse: (w) => (hell(w) ? 'keller-hell' : 'keller-finster'),
  finster: (w) => !hell(w),
  musik: (w) => (hell(w) ? 'keller-muffin' : 'keller-muffin-finster'),

  grenzen: (w) => [20, schwebt(w) ? daten.breite - 22 : w.dingDaten('berg').x - 22],

  anDerGrenze(w, seite) {
    if (seite === -1) w.wechsle('vorzimmer');
  },

  ankunft: () => 48,

  dinge(w) {
    const liste: Record<string, Dingstand> = {
      asselreihe: 'weg',
      beamte: 'weg',
      birne: hell(w) ? 'an' : 'glanz',
      wand: offen(w) ? 'offen' : w.gemerkt('aufgeraeumt') ? 'ordentlich' : 'zu',
      assel: { x: asselX(w), zustand: schwebt(w) ? 'sitzt' : Math.floor(w.t / 14) % 2 ? 'traegt1' : 'traegt2' },
    };
    const ort = w.dingDaten('berg');
    if (w.gemerkt('aufgeraeumt')) liste.berg = 'weg';
    else if (w.gemerkt('berg-daneben')) liste.berg = 'daneben';
    else if (schwebt(w)) liste.berg = { zustand: Math.floor(w.t / 30) % 2 ? 'schwebt1' : 'schwebt2', y: ort.y - 40 };
    if (schwebt(w) && !w.gemerkt('aufgeraeumt')) {
      liste.zettel = 'liegt';
      liste.gelb = 'liegt';
      // Lose Blätter treiben durch den Raum.
      for (const nr of [1, 2, 3]) {
        const blatt = w.dingDaten(`blatt${nr}`);
        liste[`blatt${nr}`] = {
          zustand: `${nr}`,
          x: Math.round(blatt.x + Math.sin(w.t / (60 + nr * 17) + nr) * 34),
          y: Math.round(blatt.y + Math.sin(w.t / (37 + nr * 9)) * 9),
        };
      }
      // Alle paar Sekunden streift eines die Wand.
      if (!offen(w) && !fertig(w) && w.t % 300 < 40) liste.lade = Math.floor(w.t / 8) % 2 ? 'klingt1' : 'klingt2';
    }
    return liste;
  },

  glaenzt: (w) => (w.gemerkt('birne-aus') && !hell(w) && !fertig(w) ? ['lade'] : []),

  ziele(w) {
    const x = (name: string): number => w.dingDaten(name).x;
    const stiege: Ziel = { id: 'kellerstiege', art: 'ding', x: x('kellerstiege'), ausgang: true };
    const birne: Ziel = { id: 'birne', art: 'ding', x: x('birne') };
    if (!hell(w)) {
      // Im Finstern ist der ganze Raum ein Ziel.
      return [stiege, birne, { id: 'finster', art: 'ding', x: daten.breite / 2, weit: daten.breite / 2, vorrang: -1, dinge: [] }];
    }
    const ziele: Ziel[] = [
      stiege,
      birne,
      { id: 'assel', art: 'jemand', x: asselX(w) },
      { id: 'oberassel', art: 'jemand', x: x('oberassel') },
      { id: 'schild', art: 'ding', x: x('schild') },
      ...['schalter1', 'schalter2', 'schalter3'].map((id): Ziel => ({ id, art: 'ding', x: x(id) })),
      { id: 'wand', art: 'ding', x: (x('schalter1') + x('schalter3')) / 2, weit: 100, vorrang: 1 },
    ];
    if (!w.gemerkt('aufgeraeumt')) {
      if (!w.gemerkt('berg-daneben')) ziele.push({ id: 'berg', art: 'ding', x: x('berg') });
      if (schwebt(w)) {
        ziele.push({ id: 'zettel', art: 'ding', x: x('zettel') }, { id: 'gelb', art: 'ding', x: x('gelb') });
      }
    }
    if (w.gemerkt('lade-gehoert') && !fertig(w) && !offen(w) && Math.abs(w.x - ladeX(w)) <= DAVOR) {
      ziele.push({ id: 'lade', art: 'ding', x: ladeX(w), vorrang: 2 });
    }
    return ziele;
  },

  stupse,
  pfeife,

  vorab(w, ruf) {
    // HELL trifft die Glühbirne, egal wo man steht.
    if (hell(w) || ruf.art !== 'zauber' || ruf.zauber !== 'hell') return false;
    if (!w.geloest('licht')) return feierabend(w);
    licht(w, true);
    return true;
  },

  summen(w) {
    return hell(w) && !schwebt(w) ? [{ paar: 'leicht', ding: 'assel', x: asselX(w), weit: 20 }] : [];
  },

  sprecher(w, wer) {
    const orte: Record<string, [string, number]> = {
      stimme: ['schalter1', 60],
      asseln: ['schalter2', 66],
      assel: ['assel', 24],
      oberassel: ['oberassel', 46],
      zettel: ['lade', 14],
      schalter1: ['schalter1', 54],
      schalter2: ['schalter2', 54],
      schalter3: ['schalter3', 54],
    };
    const ort = orte[wer];
    if (!ort) return undefined;
    const d = w.ding(ort[0]) ?? w.dingDaten(ort[0]);
    return { x: d.x, y: d.y - ort[1] };
  },

  betreten(w) {
    if (!w.gemerkt('keller-begruesst')) {
      w.merke('keller-begruesst');
      w.klang('tuer-zu');
      return gespraech(T.hinein);
    }
  },

  raetsel: [
    { id: 'licht', nr: 140, wer: 'muffin', offen: (w) => w.gemerkt('keller-begruesst'), fertig: (w) => hell(w) || fertig(w), nurIn: 'keller' },
    { id: 'berg', nr: 150, wer: 'muffin', offen: (w) => w.geloest('licht'), fertig: schwebt, nurIn: 'keller' },
    { id: 'laden-zu', nr: 155, wer: 'muffin', offen: (w) => offen(w) && !fertig(w), fertig: (w) => !offen(w) || fertig(w), nurIn: 'keller' },
    { id: 'klopfen', nr: 160, wer: 'muffin', offen: schwebt, fertig: (w) => w.gemerkt('lade-gehoert') || fertig(w), nurIn: 'keller' },
    { id: 'lade', nr: 170, wer: 'muffin', offen: (w) => w.gemerkt('lade-gehoert'), fertig, nurIn: 'keller' },
  ],
};
