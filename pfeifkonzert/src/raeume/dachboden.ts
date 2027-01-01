import BILDER from '../../daten/bilder.json';
import daten from '../../daten/raeume/dachboden.json';
import T from '../../daten/texte/dachboden.json';
import { geh, gespraech, sag, warte, type Szene } from '../welt/szene';
import type { Wort, Zauber, Ziel } from '../welt/typen';
import { SCHRITT, type Welt } from '../welt/Welt';
import type { Antwort, Dingstand, Raum } from './typen';

/** Der Dachboden, Kapitel 4: für Muffin ein Dach, für Brownie eine Ablöse. Danach hat man das hohe C. */

const ORTE = daten.orte;
const x = (name: keyof typeof daten.dinge): number => daten.dinge[name].x;

/** Muffins drei Handgriffe, in der Reihenfolge der Hinweise */
const DREI_MUFFIN = ['dach-laterne', 'dach-luke', 'dach-nest'];
const DREI_BROWNIE = ['bilch-finster', 'bilch-zu', 'bilch-weich'];
/** So weit steht Muffin vom Nest weg, wenn sich der Bilch hineinlegt */
const PLATZ = 52;
/** So nah geht man an den Bilch heran */
const ABSTAND = 28;
/** Was zum Dach wird */
const BAUZEUG = ['koffer', 'schirme', 'koffer2', 'zelt'] as const;

const muffin = (w: Welt): boolean => w.wer === 'muffin';
const schlaeft = (w: Welt): boolean => w.geloest('bilch');
const drei = (w: Welt): boolean => (muffin(w) ? DREI_MUFFIN : DREI_BROWNIE).every((id) => w.geloest(id));
const laterneAus = (w: Welt): boolean => w.geloest('dach-laterne');
const lukeZu = (w: Welt): boolean => w.geloest('dach-luke');
const nestWeich = (w: Welt): boolean => w.geloest('dach-nest');

// ---------------------------------------------------------------- Die Sterne

/** Seit welchem Schritt die Sterne laufen. Gespeichert wird erst, dass sie fort sind. */
const STERNE = new WeakMap<Welt, number>();
/** Bis zu welchem Schritt nach LEISE gar nichts zu hören ist */
const STILL = new WeakMap<Welt, number>();

export const sterneLaufen = (w: Welt): boolean => !w.gemerkt('sterne-weg') && (schlaeft(w) || STERNE.has(w));

/** Welches Bild der Sterne gerade dran ist, „weg“, wenn sie fort sind */
function sternbild(w: Welt): string | undefined {
  const seit = STERNE.get(w);
  if (seit === undefined || w.gemerkt('sterne-weg')) return undefined;
  let ms = (w.t - seit) * SCHRITT * 1000;
  // In der Luke brauchen sie eigene Bilder, und bis der Himmel dort ruhig ist, länger.
  for (const [nr, dauer] of BILDER[muffin(w) ? 'sterne' : 'sterne-luke'].dauer.entries()) {
    if (ms < dauer) return String(nr);
    ms -= dauer;
  }
  return 'weg';
}

function zeigeSterne(w: Welt): void {
  if (!STERNE.has(w)) STERNE.set(w, w.t);
}

// ---------------------------------------------------------------- Szenen

function* hinein(w: Welt): Szene {
  yield warte(0.6);
  yield* gespraech(T.hinein[w.wer]);
  w.setze('bilch', 'faellt-zu');
  yield warte(0.6);
  w.setze('bilch', 'wach');
  yield* gespraech(T.monate);
  w.merke('bilch-begruesst');
}

/** Der dritte Handgriff: Muffins Bilch legt sich ins Nest. */
function* legtSich(w: Welt, spruch: string): Szene {
  yield sag('bilch', spruch);
  yield warte(0.5);
  // Muffin macht Platz, sonst sieht man vom Nest nichts.
  if (Math.abs(w.x - x('nest')) < PLATZ) {
    yield geh('muffin', x('nest') - PLATZ);
    w.figuren.muffin.blick = 1;
  }
  const [bx, by] = ORTE.bilch_liegt;
  w.setze('bilch', { x: bx, y: by, zustand: 'faellt-zu' });
  w.klang('plumps-schnee');
  yield warte(1.2);
  w.setze('bilch', 'wach');
  yield* gespraech(T.luft);
}

/** Setzt er sich an den Rand vom Nest, rückt Brownie ein Stück, statt auf ihm zu stehen. */
function* platz(w: Welt): Szene {
  const bx = w.ding('bilch')!.x;
  if (Math.abs(w.x - bx) >= ABSTAND - 2) return;
  const seite = w.x > bx + 8 ? 1 : -1;
  yield geh('brownie', bx + seite * ABSTAND);
  w.figuren.brownie.blick = seite === 1 ? -1 : 1;
}

/** Der dritte Handgriff bei Brownie: Jetzt wird geredet. */
function* erzaehlt(w: Welt, spruch: string, pose: string): Szene {
  yield* platz(w);
  w.setze('bilch', pose);
  yield sag('bilch', spruch);
  w.setze('bilch', 'wach');
  yield warte(0.5);
  yield* gespraech(T.eingeteilt);
  // Er schaut in seine Laterne. Brownie sagt nichts.
  w.setze('bilch', 'blinzelt');
  yield warte(2.6);
  yield* gespraech(T.abloesen);
}

/** D-A-C-H: Koffer, Schirme und Zelt werden ein kleines Dach, Muffin gibt seinen Hut her. */
function* dach(w: Welt): Szene {
  w.lerneWort('dach');
  w.pose('muffin', 'pfeifen', 1);
  yield warte(0.6);
  w.klang('schweben');
  const start = BAUZEUG.map((name) => x(name));
  for (let i = 1; i <= 30; i++) {
    BAUZEUG.forEach((name, n) => w.setze(name, { x: Math.round(start[n] + ((x('nest') - start[n]) * i) / 34), zustand: 'wackelt' }));
    if (i === 12) w.klang('schirme-auf');
    yield warte(1 / 20);
  }
  for (const name of BAUZEUG) w.setze(name, 'weg');
  w.setze('dach', 'ohne');
  w.klang('klatschen');
  const [sx, sy] = ORTE.bilch_schlaeft;
  w.setze('bilch', { x: sx, y: sy, zustand: 'wach' });
  w.setze('stab-c2', 'c2');
  w.setze('laterne', { x: ORTE.laterne_draussen[0], y: ORTE.laterne_draussen[1] });
  yield warte(1);
  yield geh('muffin', ORTE.muffin_vor_dem_dach);
  w.figuren.muffin.blick = 1;
  w.blick = x('nest');
  yield* gespraech(T.dach.gross);
  w.pose('muffin', 'staunen', 1.4);
  yield warte(1.6);
  // Er nimmt den Hut ab, und der Hut steigt hinauf.
  w.merke('hut-ab');
  w.klang('schweben');
  const von = [ORTE.muffin_vor_dem_dach + 4, 122];
  const [zx, zy] = ORTE.hut_oben;
  for (let i = 0; i <= 40; i++) {
    const k = i / 40;
    w.setze('hut', { zustand: 'da', x: Math.round(von[0] + (zx - von[0]) * k), y: Math.round(von[1] + (zy - von[1]) * k - Math.sin(Math.PI * k) * 14) });
    yield warte(1 / 30);
  }
  w.setze('hut', 'weg');
  w.setze('dach', 'hut');
  w.klang('gong-leise');
  yield warte(0.8);
  const [frage, antwort, ...rest] = T.dach.schlaf;
  yield sag(frage[0], frage[1]);
  yield sag(antwort[0], antwort[1]);
  w.setze('bilch', 'schlaeft');
  w.klang('schnarchen');
  yield* gespraech(rest);
  // Das hohe C holt er sich, ganz leise.
  yield warte(1.2);
  yield geh('muffin', x('stab-c2') - 6, 50);
  w.pose('muffin', 'stupsen', 0.6);
  w.setze('stab-c2', 'weg');
  w.haltung('muffin', 'tragen');
  yield warte(0.8);
  yield geh('muffin', ORTE.muffin_vor_dem_dach, 50);
  w.figuren.muffin.blick = 1;
  w.haltung('muffin', 'tragen');
  // Erst wenn alles ruhig ist, rücken die Sterne zusammen. Ab hier darf man schon wieder.
  zeigeSterne(w);
  w.loese('stab-c2');
  w.loese('bilch');
}

/** C-H-E-F: Er steht stramm, sie übernimmt die Laterne. */
function* chef(w: Welt): Szene {
  w.lerneWort('chef');
  w.blick = x('nest');
  w.setze('bilch', 'stramm');
  w.klang('gong-leise');
  yield warte(1);
  // Sie stellt sich neben ihn, nicht vor ihn.
  yield geh('brownie', ORTE.bilch_rand[0] - ABSTAND);
  w.figuren.brownie.blick = 1;
  w.pose('brownie', 'stupsen', 0.6);
  w.merke('laterne-genommen');
  yield warte(0.6);
  yield* gespraech(T.chef);
  w.setze('bilch', 'schlaeft-steht');
  w.klang('schnarchen');
  yield warte(1.6);
  // Sie fängt ihn auf.
  yield geh('brownie', ORTE.bilch_rand[0] - 22);
  w.pose('brownie', 'stupsen', 1);
  yield warte(0.8);
  const [sx, sy] = ORTE.bilch_schlaeft;
  w.setze('nest', 'weich');
  w.setze('bilch', { x: sx, y: sy, zustand: 'schlaeft' });
  w.klang('plumps-schnee');
  yield warte(1.2);
  yield geh('brownie', x('stab-c2') - 6, 50);
  w.pose('brownie', 'stupsen', 0.6);
  w.setze('stab-c2', 'weg');
  w.haltung('brownie', 'tragen');
  // Ab hier ist sie leise.
  w.loese('stab-c2');
  yield warte(0.6);
  // Ein Stück weg vom Nest, damit er Ruhe hat
  yield geh('brownie', ORTE.wache, 50);
  w.figuren.brownie.blick = 1;
  w.haltung('brownie', 'tragen');
  yield warte(0.4);
  yield sag('brownie', T.psst);
  zeigeSterne(w);
  w.loese('bilch');
}

/** Frau Masche hält die Tür, damit sie nicht klappert. */
function* zehenspitzen(w: Welt): Szene {
  yield sag('masche', T.zehenspitzen);
  w.merke('zehenspitzen');
  w.klang('tuer-auf');
  w.wechsle('stiege');
}

/** Hinaus auf die Stiege. Solange die Sterne noch da sind, bleibt man. */
function hinaus(w: Welt): Szene | void {
  // Ohne Worte: Man setzt sich und schaut zu.
  if (sterneLaufen(w)) return void w.pose(w.wer, 'sitzen', 1.5);
  if (schlaeft(w) && !w.gemerkt('zehenspitzen')) return zehenspitzen(w);
  w.wechsle('stiege');
}

// ---------------------------------------------------------------- Stupsen und Pfeifen

type Sprueche = Record<string, string | undefined>;

function stupse(w: Welt, ziel: Ziel): Szene | void {
  if (ziel.id === 'tuer') return hinaus(w);
  const meine: Sprueche = T.stupsen[w.wer];
  const id = ziel.id === 'koffer2' ? 'koffer' : ziel.id;
  if (id === 'bilch') {
    if (schlaeft(w)) return muffin(w) ? w.sprich('bilch', T.zzz) : w.sprich('brownie', T.psst);
    return w.sprich('bilch', meine[drei(w) ? 'bilch_danach' : 'bilch']!);
  }
  // Was schon getan ist, hat seinen eigenen Satz.
  if (id === 'laterne' && laterneAus(w)) return w.sprich(w.wer, T.stupsen.muffin.laterne_aus);
  if (id === 'luke' && lukeZu(w)) return w.sprich(w.wer, T.stupsen.muffin.luke_zu);
  const text = meine[id];
  if (text) w.sprich(w.wer, text);
}

/** Alles klappert: Koffer, Schirme und Zelt wackeln kurz. */
function klappert(w: Welt): void {
  w.klang('klopfen');
  for (const name of BAUZEUG) w.kurz(name, 'wackelt', 1.2);
}

/** Das Wort ist richtig, nur noch nicht dran: Etwas rührt sich, und der Bilch ist eben noch nicht so weit. */
function zuFrueh(w: Welt): void {
  if (muffin(w)) klappert(w);
  else w.kurz('bilch', 'stramm', 1.2);
  w.sprich('bilch', (T.stupsen[w.wer] as Sprueche).bilch!);
}

/** Einer der drei Handgriffe ist getan. Beim dritten geht die Geschichte weiter. */
function getan(w: Welt, id: string, wer: string, spruch: string, dann: (spruch: string) => Szene): Antwort {
  w.loese(id);
  // Ein Drittel geschafft: Die Hinweise fangen wieder klein an.
  w.hinweise.fortschritt();
  if (drei(w)) return dann(spruch);
  w.sprich(wer, spruch);
  return 'wirkt';
}

function pfeifeMuffin(w: Welt, ziel: Ziel | undefined, zauber: Zauber): Antwort {
  const texte: Sprueche = T.pfeifen.muffin;
  const id = ziel?.id === 'koffer2' ? 'koffer' : (ziel?.id ?? '');
  const nein = (schluessel: string, wer = 'muffin'): Antwort => {
    const text = texte[schluessel];
    if (!text) return undefined;
    w.sprich(wer, text);
    return 'nein';
  };
  if (!schlaeft(w)) {
    if (zauber === 'laut') {
      klappert(w);
      return nein('laut', 'bilch');
    }
    if (zauber === 'leise') {
      STILL.set(w, w.t + Math.round(2 / SCHRITT));
      return nein('leise', 'bilch');
    }
    // Ihn selbst trifft er nicht. Der Bilch sagt dafür, was noch stört.
    if (id === 'bilch') return nein(!laterneAus(w) ? 'bilch.licht' : !lukeZu(w) ? 'bilch.zug' : !nestWeich(w) ? 'bilch.nest' : 'bilch', 'bilch');
  }
  switch (`${id}.${zauber}`) {
    case 'laterne.finster':
      if (laterneAus(w)) return 'schon';
      w.klang('licht-aus');
      return getan(w, 'dach-laterne', 'bilch', texte['laterne.finster']!, (s) => legtSich(w, s));
    case 'laterne.hell':
      w.klang('tick');
      if (!laterneAus(w)) w.kurz('laterne', 'aus', 0.15);
      if (!schlaeft(w)) return nein('laterne.hell', 'bilch');
      // Schläft er, redet er nicht mehr.
      w.sprich('bilch', T.zzz);
      return 'nein';
    case 'luke.zu':
      if (lukeZu(w)) return nein('luke.schon_zu');
      w.klang('tuer-zu');
      return getan(w, 'dach-luke', 'bilch', texte['luke.zu']!, (s) => legtSich(w, s));
    case 'luke.auf':
      return lukeZu(w) ? nein('luke.auf') : undefined;
    case 'luke.finster':
      if (!lukeZu(w)) w.kurz('licht', 'aus', 1.2);
      return nein('luke.finster');
    case 'luke.hell':
      return nein('luke.hell');
    case 'nest.weich':
      if (nestWeich(w)) return 'schon';
      w.klang('papier');
      return getan(w, 'dach-nest', 'bilch', texte['nest.weich']!, (s) => legtSich(w, s));
    case 'nest.hart':
      if (nestWeich(w)) return undefined;
      w.kurz('nest', { x: x('nest') + 1 }, 0.2);
      w.klang('klopfen');
      return nein('nest.hart');
    case 'nest.leicht':
      w.klang('schweben');
      w.kurz('nest', { y: daten.dinge.nest.y - 20 }, 1.2);
      nein('nest.leicht');
      return 'wirkt';
    case 'koffer.auf':
      w.klang('klopfen');
      return nein('koffer.auf');
    case 'koffer.leicht': {
      const name = ziel!.id as 'koffer' | 'koffer2';
      w.klang('schweben');
      w.kurz(name, { y: daten.dinge[name].y - 8 }, 1.2);
      nein('koffer.leicht');
      return 'wirkt';
    }
    case 'schirme.auf':
      w.klang('schirme-auf');
      w.kurz('schirme', 'wackelt', 1);
      return nein(drei(w) ? 'schirme.auf_danach' : 'schirme.auf');
    case 'zelt.auf':
      w.klang('papier');
      w.kurz('zelt', { y: daten.dinge.zelt.y - 5, zustand: 'wackelt' }, 0.8);
      nein('zelt.auf');
      return 'wirkt';
  }
  return undefined;
}

/** Was der Bilch bei Brownie macht, während er antwortet */
const REGT: Partial<Record<Zauber, string>> = { finster: 'wach', zu: 'faellt-zu', weich: 'wach', hell: 'blinzelt', hart: 'stramm', laut: 'deutet', leise: 'blinzelt' };

function pfeifeBrownie(w: Welt, ziel: Ziel | undefined, zauber: Zauber): Antwort {
  const texte: Sprueche = T.pfeifen.brownie;
  if (ziel?.id === 'bilch') {
    if (schlaeft(w)) {
      w.sprich('brownie', T.psst);
      return 'nein';
    }
    const text = texte[`bilch.${zauber}`]!;
    if (zauber === 'finster') w.pose('brownie', 'finster', 1.5);
    if (zauber === 'leicht') w.kurz('bilch', { y: daten.dinge.bilch.y - 8 }, 0.4);
    const pose = REGT[zauber];
    const id = `bilch-${zauber}`;
    if (DREI_BROWNIE.includes(id) && !w.geloest(id)) {
      const getanes = getan(w, id, 'bilch', text, (s) => erzaehlt(w, s, pose ?? 'wach'));
      // Nach WEICH sitzt er woanders.
      return getanes === 'wirkt' && zauber === 'weich' ? platz(w) : getanes;
    }
    if (pose) w.kurz('bilch', pose, 1.5);
    w.sprich('bilch', text);
    return 'nein';
  }
  if (ziel?.id === 'selbst' && zauber === 'finster' && !schlaeft(w)) {
    w.pose('brownie', 'finster', 1.5);
    w.sprich('bilch', texte['selbst.finster']!);
    return 'nein';
  }
  return undefined;
}

// ---------------------------------------------------------------- Der Raum

function dinge(w: Welt): Record<string, Dingstand> {
  const zu = lukeZu(w);
  const liste: Record<string, Dingstand> = {
    luke: zu ? 'zu' : 'offen',
    licht: zu ? 'aus' : 'an',
    flocken: zu ? 'weg' : 'steht',
    nest: nestWeich(w) || (schlaeft(w) && !muffin(w)) ? 'weich' : 'hart',
  };
  // Spuren: Was noch zu tun ist, rührt sich.
  const klappert = w.t % 320 < 24 ? (Math.floor(w.t / 4) % 2 ? 1 : -1) : 0;
  if (muffin(w) && !zu && klappert) liste.luke = { zustand: 'offen', y: daten.dinge.luke.y + (klappert > 0 ? 1 : 0) };
  if (muffin(w) && !nestWeich(w) && (w.t + 160) % 320 < 24) liste.nest = { zustand: 'hart', x: x('nest') + (Math.floor(w.t / 4) % 2) };
  if (muffin(w)) liste.laterne = laterneAus(w) ? 'aus' : 'steht';

  if (!schlaeft(w)) {
    // Bei Brownie wird er mit jedem richtigen Pfiff müder, und das sieht man. Ganz zu fallen ihm die Augen erst am Schluss.
    const muede = muffin(w) ? 0 : Math.min(2, DREI_BROWNIE.filter((id) => w.geloest(id)).length);
    const blinzelt = !laterneAus(w) && w.t % (250 - muede * 60) < 26 + muede * 18;
    let bilch: Dingstand = { zustand: blinzelt ? 'blinzelt' : 'wach' };
    if (muffin(w) && drei(w)) bilch = { x: ORTE.bilch_liegt[0], y: ORTE.bilch_liegt[1], zustand: 'wach' };
    else if (!muffin(w) && w.geloest('bilch-weich')) bilch = { x: ORTE.bilch_rand[0], y: ORTE.bilch_rand[1], zustand: blinzelt ? 'blinzelt' : 'wach' };
    liste.bilch = bilch;
    // Koffer und Zelt wackeln, wenn man vorbeigeht.
    if (muffin(w) && drei(w)) {
      for (const name of BAUZEUG) if (Math.abs(w.x - x(name)) < 36 && Math.floor(w.t / 8) % 2) liste[name] = 'wackelt';
    }
  } else {
    liste.bilch = { x: ORTE.bilch_schlaeft[0], y: ORTE.bilch_schlaeft[1], zustand: 'schlaeft' };
    liste['stab-c2'] = w.geloest('stab-c2') ? 'weg' : 'c2';
    if (muffin(w)) {
      for (const name of BAUZEUG) liste[name] = 'weg';
      liste.dach = 'hut';
      liste.laterne = { x: ORTE.laterne_draussen[0], y: ORTE.laterne_draussen[1], zustand: 'aus' };
    }
    if (!sterneLaufen(w)) liste.zzz = `${1 + (Math.floor(w.t / 40) % 3)}`;
  }
  // Brownie trägt die Laterne, wohin sie auch geht.
  if (!muffin(w) && w.gemerkt('laterne-genommen')) {
    const f = w.figuren.brownie;
    liste.laterne = { zustand: 'getragen', x: Math.round(f.x + f.blick * 14), y: Math.round(w.fuss('brownie') - 2) };
  }
  // Bei Muffin unter dem kleinen Dach, bei Brownie in der offenen Luke. Dort stehen danach nur noch ein paar.
  const stern = sternbild(w);
  if (muffin(w)) {
    if (stern !== undefined && stern !== 'weg') liste.sterne = stern;
  } else if (w.gemerkt('sterne-weg') || stern === 'weg') liste['sterne-luke'] = 'danach';
  else if (stern !== undefined) liste['sterne-luke'] = stern;
  return liste;
}

function ziele(w: Welt): Ziel[] {
  const ding = (id: string, um: number): Ziel => ({ id, art: 'ding', x: um });
  // Muffin meint die Dinge: Was noch stört, geht dem Bilch und dem Polster vor.
  const stoert = (id: string, um: number, offen: boolean): Ziel => ({ ...ding(id, um), vorrang: muffin(w) && offen && !schlaeft(w) ? 1 : 0 });
  const liste: Ziel[] = [{ id: 'tuer', art: 'ding', x: x('tuer'), ausgang: true }, stoert('luke', x('luke'), !lukeZu(w))];
  // Man stellt sich neben ihn, nicht auf ihn.
  liste.push({ id: 'bilch', art: 'jemand', x: w.ding('bilch')!.x, weit: ABSTAND });
  const gebaut = muffin(w) && schlaeft(w);
  if (gebaut) return [...liste, ding('laterne', ORTE.laterne_draussen[0])];
  for (const name of BAUZEUG) liste.push(ding(name, x(name)));
  liste.push(stoert('nest', x('nest'), !nestWeich(w)));
  if (!w.geloest('stab-c2')) liste.push({ id: 'stab-c2', art: 'stab', x: x('stab-c2') - 12 });
  if (!w.gemerkt('laterne-genommen') || muffin(w)) liste.push(stoert('laterne', x('laterne'), !laterneAus(w)));
  return liste;
}

export const dachboden: Raum = {
  id: 'dachboden',
  name: T.name,
  daten,

  kulisse: (w) => (muffin(w) && laterneAus(w) ? 'dachboden-finster' : 'dachboden-hell'),
  finster: (w) => muffin(w) && laterneAus(w),

  musik(w) {
    if (sterneLaufen(w) || (STILL.get(w) ?? 0) > w.t) return null;
    return `dachboden-${w.wer}${schlaeft(w) ? '-schlaeft' : ''}`;
  },

  ankunft: () => 44,

  anDerGrenze(w, seite) {
    if (seite === -1) return hinaus(w);
  },

  dinge,
  ziele,
  stupse,

  pfeife(w, ziel, zauber) {
    return muffin(w) ? pfeifeMuffin(w, ziel, zauber) : pfeifeBrownie(w, ziel, zauber);
  },

  vorab(w, ruf) {
    if (ruf.art !== 'wort') return false;
    const meins: Wort = muffin(w) ? 'dach' : 'chef';
    if (ruf.wort !== meins) return false;
    if (schlaeft(w)) {
      if (muffin(w)) w.sprich('bilch', T.zzz);
      else w.sprich('brownie', T.psst);
      return true;
    }
    if (!drei(w)) {
      zuFrueh(w);
      return true;
    }
    // Das Wort wirkt am ganzen Dachboden, egal, was ausgesucht ist.
    return muffin(w) ? dach(w) : chef(w);
  },

  schritt(w) {
    if (schlaeft(w) && !w.gemerkt('sterne-weg')) {
      zeigeSterne(w);
      if (sternbild(w) === 'weg') {
        w.merke('sterne-weg');
        STERNE.delete(w);
      }
    }
    // Die offene Luke klappert.
    if (muffin(w) && !lukeZu(w) && !w.blase && !w.kasterl.toene.length && w.t % 640 === 0) w.klang('klopfen');
  },

  sprecher(_w, wer) {
    if (wer === 'masche') return { x: x('tuer') + 8, y: 62 };
    return undefined;
  },

  betreten(w) {
    if (schlaeft(w)) {
      zeigeSterne(w);
      return;
    }
    if (!w.gemerkt('bilch-begruesst')) return hinein(w);
  },

  raetsel: [
    // Zwischen CAFE und dem Dachboden: die Tür oben auf der Stiege
    { id: 'dachbodentuer', nr: 390, offen: (w) => w.geloest('cafe'), fertig: (w) => w.gemerkt('bilch-begruesst'), nurIn: 'stiege' },
    { id: 'dach-laterne', nr: 400, wer: 'muffin', offen: (w) => w.gemerkt('bilch-begruesst'), fertig: laterneAus, nurIn: 'dachboden' },
    { id: 'dach-luke', nr: 401, wer: 'muffin', offen: (w) => w.gemerkt('bilch-begruesst'), fertig: lukeZu, nurIn: 'dachboden' },
    { id: 'dach-nest', nr: 402, wer: 'muffin', offen: (w) => w.gemerkt('bilch-begruesst'), fertig: nestWeich, nurIn: 'dachboden' },
    { id: 'bilch-drei', nr: 400, wer: 'brownie', offen: (w) => w.gemerkt('bilch-begruesst'), fertig: (w) => schlaeft(w) || drei(w), nurIn: 'dachboden' },
    { id: 'dach', nr: 403, wer: 'muffin', offen: drei, fertig: schlaeft, nurIn: 'dachboden' },
    { id: 'chef', nr: 403, wer: 'brownie', offen: drei, fertig: schlaeft, nurIn: 'dachboden' },
  ],
};
