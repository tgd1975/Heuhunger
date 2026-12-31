import KUECHENDATEN from '../../daten/raeume/kueche.json';
import GARTENDATEN from '../../daten/raeume/garten.json';
import KELLERDATEN from '../../daten/raeume/keller.json';
import S from '../../daten/raeume/schluss.json';
import T from '../../daten/texte/schluss.json';
import KUECHE from '../../daten/texte/kueche.json';
import { erwarte, geh, gespraech, hupf, sag, schieb, warte, type Szene } from '../welt/szene';
import type { Zauber, Ziel } from '../welt/typen';
import type { Welt } from '../welt/Welt';
import type { Antwort, Dingstand, Raum, Raumdaten } from './typen';

/**
 * Der Schluss bei der Uhr: der achte Stab, das Pfeifkonzert, sechs Gongs, LEISE, die stummen Bilder und das Heu.
 * Alles spielt im Vorzimmer, deshalb legt sich `mitSchluss` um das Vorzimmer, statt es zu ändern.
 */

/** Diese Töne pfeift man selber, die anderen pfeift die andere Figur. */
const MEINE = [0, 2, 4, 6, 7];
/** Wie viele Stufen gerade summen */
const STUFEN = new WeakMap<Welt, number>();
/** Wer alles jubelt, wenn Brownie oben Dienst hat */
const JUBEL = ['asselreihe', 'spatzen', 'kraehe1', 'kraehe2', 'kraehe3'] as const;
const JUBELSTAND: Record<(typeof JUBEL)[number], string> = {
  asselreihe: 'wach',
  spatzen: 'lacht',
  kraehe1: 'steht',
  kraehe2: 'steht',
  kraehe3: 'gross-steht',
};

const muffin = (w: Welt): boolean => w.wer === 'muffin';
const gehaengt = (w: Welt): boolean => w.geloest('c2-in-die-uhr');
/** Nach dem Konzert, vor LEISE: Die Uhr wartet auf den Spieler. */
const wartet = (w: Welt): boolean => w.geloest('pfeifkonzert') && !w.geloest('leise');

// ---------------------------------------------------------------- Szenen

/** Sechsmal. Alles, was an der Uhr hängt, zittert mit. */
function* gongs(w: Welt, klang: 'gong' | 'gong-leise'): Szene {
  for (let i = 0; i < 6; i++) {
    w.klang(klang);
    w.setze('zeiger', '1800');
    w.kurz('uhr', { x: S.uhr_x + 1 }, 0.12);
    w.kurz('pendel', 'mitte', 0.12);
    for (const haken of ['c', 'd', 'e', 'f', 'g', 'a', 'h', 'c2']) w.kurz(`haken-${haken}`, { y: 123 }, 0.2);
    if (klang === 'gong') for (const name of JUBEL) w.kurz(name, { y: S.dinge[name].y - 1 }, 0.15);
    yield warte(1.1);
  }
}

/** Das Pfeifkonzert: acht Töne im Wechsel, ohne Kasterl und ohne Eile. */
function* konzert(w: Welt): Szene {
  for (let nr = 0; nr < 8; nr++) {
    if (MEINE.includes(nr)) yield erwarte(nr);
    else {
      yield warte(0.5);
      w.pose(w.andere, 'pfeifen', 0.6);
      w.ereignis({ art: 'summ', nr });
    }
    w.fluechtig.delete('stab-stark');
    // Unter jedem Ton fängt seine Stufe zu summen an.
    STUFEN.set(w, nr + 1);
    // Beim G stempeln die Asseln mit, beim A sind die Spatzen dabei, beim H die Krähen.
    if (nr === 4 || nr === 7) w.klang('stempel');
    if (nr === 5 || nr === 7) w.klang('tschilpen');
    if (nr === 6 || nr === 7) w.klang('kraechzen');
    if (nr === 7) {
      w.pose(w.andere, 'pfeifen', 1);
      w.ereignis({ art: 'summ', nr });
    }
    yield warte(0.7);
  }
  yield warte(2.4);
  STUFEN.delete(w);
  // Ein offenes Heft läge über allem, was jetzt kommt.
  w.heft = { ...w.heft, offen: false, loesung: false };
}

/** Der achte Stab kommt an seinen Haken, und alles Weitere in einem Zug bis zur Uhr, die auf LEISE wartet. */
function* finale(w: Welt): Szene {
  w.blick = S.kamera;
  yield geh(w.wer, S.muffin_uhr);
  w.figur.blick = 1;
  w.haltung(w.wer, undefined);
  w.pose(w.wer, 'stupsen', 0.5);
  w.loese('c2-in-die-uhr');
  w.ereignis({ art: 'summ', nr: 7 });
  yield warte(0.9);
  if (!w.figuren[w.andere].da) w.stelle(w.andere, S.stufen[0][0], -1);
  // Vom Pendel weg: nicht im Sitzen dahinrutschen.
  w.haltung(w.andere, undefined);
  yield geh(w.andere, S.andere_uhr);
  w.figuren[w.andere].blick = -1;
  // Die andere Figur lässt das Pendel aus, und es bewegt sich nicht.
  w.pose(w.andere, 'stupsen', 0.6);
  yield warte(1.8);
  yield* gespraech(T.nix);
  yield* konzert(w);
  w.setze('zeiger', '1755');
  w.loese('pfeifkonzert');
  if (!muffin(w)) for (const name of JUBEL) w.setze(name, 'weg');
  w.klang('tick');
  yield sag('uhr', T.tick);
  yield sag('masche', T.gongs);
  if (!muffin(w)) yield* hinauf(w);
}

/** Brownie steht mit der Laterne vor der Dachbodentür, die Uhr dröhnt, und unten jubelt das Haus. */
function* hinauf(w: Welt): Szene {
  // Muffin geht vor die Uhr, dort verdeckt ihn nachher keine Assel.
  yield geh('muffin', S.muffin_jubel);
  w.figuren.muffin.blick = 1;
  yield geh('brownie', S.stufen[0][0] - 10);
  // Nicht ganz bis zur Tür: Kopf und Sprechblasen sollen unter keinem Knopf liegen.
  for (const [x, y] of S.stufen.filter(([x]) => x <= S.oben)) yield hupf('brownie', x, y, 0.26, 8);
  w.figuren.brownie.blick = -1;
  yield warte(0.8);
  yield* gongs(w, 'gong');
  yield* gespraech(T.brownie.dienst);
  w.klang('schnarchen');
  w.setze('zzz', '1');
  yield warte(1.6);
  const [kraehen, spatzen, asseln] = T.brownie.jubel;
  for (const name of ['kraehe1', 'kraehe2', 'kraehe3'] as const) w.setze(name, JUBELSTAND[name]);
  w.klang('kraechzen');
  yield sag(kraehen[0], kraehen[1]);
  w.setze('spatzen', JUBELSTAND.spatzen);
  w.klang('tschilpen');
  yield sag(spatzen[0], spatzen[1]);
  w.setze('asselreihe', JUBELSTAND.asselreihe);
  w.klang('klatschen');
  yield sag(asseln[0], asseln[1]);
  // Hinter der Tür hört das Schnarchen auf.
  w.setze('zzz', 'weg');
  yield warte(1);
}

/** Muffin, LEISE auf die Uhr: Sie schlägt so zart, dass man es eher sieht als hört. */
function* leiseUhr(w: Welt): Szene {
  w.setze('zeiger', '1755');
  yield warte(1.4);
  yield* gongs(w, 'gong-leise');
  yield warte(0.8);
  yield sag('muffin', T.muffin.jede_nacht);
  w.loese('leise');
  yield* schlussbilder(w);
}

/** Brownie, LEISE auf alle. */
function* leiseAlle(w: Welt): Szene {
  w.bild('leise');
  yield warte(0.8);
  for (const name of JUBEL) w.setze(name, name === 'spatzen' ? 'sitzt' : JUBELSTAND[name]);
  yield warte(2.4);
  w.setze('zzz', '1');
  yield* gespraech(T.brownie.psst);
  w.loese('leise');
  yield* schlussbilder(w);
}

/** Harter Schnitt in ein stummes Bild ohne die beiden */
function zeige(w: Welt, raum: string, blick: number): void {
  w.ereignis({ art: 'schnitt' });
  w.wechsle(raum);
  w.verstecke('muffin');
  w.verstecke('brownie');
  w.blick = blick;
}

/** Ohne Worte: Der Tropfen fällt, der Schnee fällt, alle gehen heim. Dann gibt es Heu. */
function* schlussbilder(w: Welt): Szene {
  yield warte(1.4);

  zeige(w, 'bild-kueche', 285);
  yield warte(1);
  const hahn = KUECHENDATEN.dinge.tropfen;
  for (let i = 1; i <= 20; i++) {
    w.setze('tropfen', { y: hahn.y + Math.round((i * i) / 9) });
    yield warte(1 / 30);
  }
  w.setze('tropfen', 'weg');
  w.klang('tropfen');
  yield warte(1.6);

  zeige(w, 'bild-garten', 240);
  const schnee = GARTENDATEN.dinge.schnee;
  for (let i = 0; i < 48; i++) {
    w.setze('schnee', { y: schnee.y + (i % 12), zustand: Math.floor(i / 12) % 2 ? 'steht2' : 'steht1' });
    yield warte(1 / 12);
  }

  // Die Asseln gehen auf Zehenspitzen heim, das dauert.
  zeige(w, 'bild-keller', 325);
  w.klang('trappeln');
  const reihe = KELLERDATEN.dinge.asselreihe;
  for (let i = 0; i < 100; i++) {
    w.setze('asselreihe', { x: reihe.x + i * 2, y: reihe.y - (Math.floor(i / 5) % 2) });
    yield warte(1 / 24);
  }

  zeige(w, 'bild-garten', 160);
  w.setze('koerndln', 'weg');
  yield warte(1.2);
  w.setze('koerndln', 'da');
  w.klang('papier');
  yield warte(2.2);

  zeige(w, 'bild-kueche', 360);
  const griff = KUECHENDATEN.dinge.kuehlschrank.x - 36;
  w.setze('oma', { x: griff, zustand: 'griff' });
  yield warte(1.2);
  w.klang('kuehlschrank');
  w.setze('oma', 'offen');
  w.setze('kuehlschrank', 'offen');
  yield warte(1.8);
  w.setze('oma', 'schaut');
  yield warte(2.2);
  w.setze('kuehlschrank', 'spalt');
  w.blick = KUECHENDATEN.dinge.papier.x;
  yield schieb('oma', KUECHENDATEN.dinge.papier.x + 28, 2.6, ['geh1', 'geh2']);
  w.setze('oma', 'schaut');
  w.klang('papier');
  w.kurz('papier', { y: KUECHENDATEN.dinge.papier.y - 1 }, 0.4);
  yield warte(2.2);

  // Heu
  w.setze('oma', { x: KUECHENDATEN.dinge.oma.x, zustand: 'sitzt' });
  w.blick = 100;
  w.stelle('muffin', PLATZ.muffin, 1);
  w.stelle('brownie', PLATZ.brownie, -1);
  w.haltung('muffin', 'fressen');
  w.haltung('brownie', 'fressen');
  w.klang('papier');
  yield warte(1.6);
  const [erste, zweite, ...rest] = T.heu;
  yield sag(erste[0], erste[1]);
  // Ab dem HEU! darf sie wieder.
  w.merke('heu');
  yield sag(zweite[0], zweite[1]);
  yield* gespraech(rest);
  w.loese('schluss');
  w.wechsle('feierabend');
  w.ereignis({ art: 'durch' });
}

// ---------------------------------------------------------------- Die Antworten

/** Muffin vor der Uhr: nur LEISE ist das richtige Ende vom Faden. */
function pfeifeUhr(w: Welt, zauber: Zauber): Antwort {
  if (zauber === 'leise') return leiseUhr(w);
  const texte: Record<string, string | undefined> = T.muffin.uhr;
  if (zauber === 'weich') w.kurz('pendel', 'hoch', 0.8);
  if (zauber === 'laut') w.klang('schweben');
  w.sprich('muffin', texte[zauber] ?? texte.sonst!);
  return 'nein';
}

/** Brownie vor allen: LEISE fängt `vorab` ab, hier steht der Rest. */
function pfeifeAlle(w: Welt, zauber: Zauber): Antwort {
  const texte: Record<string, string | undefined> = T.brownie.alle;
  if (zauber === 'laut') w.klang('kraechzen');
  if (zauber === 'finster') for (const name of JUBEL) w.kurz(name, { y: S.dinge[name].y - 6 }, 1.5);
  const text = texte[zauber];
  if (text) w.sprich('brownie', text);
  else w.sprich('kraehen', texte.sonst!);
  return 'nein';
}

// ---------------------------------------------------------------- Das Vorzimmer am Schluss

const PENDEL = ['links', 'mitte', 'rechts', 'mitte'];

/** Das hohe C ist unterwegs zur Uhr. */
const unterwegs = (w: Welt): boolean => w.geloest('stab-c2') && !gehaengt(w);

/** Brownie leuchtet sich dabei mit der Laterne. */
function laterne(w: Welt, liste: Record<string, Dingstand>): void {
  if (muffin(w) || !w.geloest('stab-c2') || w.geloest('schluss')) return;
  const f = w.figuren.brownie;
  liste.laterne = { zustand: 'getragen', x: Math.round(f.x + f.blick * 13), y: Math.round(w.fuss('brownie') - 1) };
}

/** Die Stiege hinunter, mit dem letzten Stab im Maul */
export function mitLetztemStab(haus: Raum): Raum {
  return {
    ...haus,
    daten: { ...haus.daten, dinge: { ...haus.daten.dinge, laterne: S.dinge.laterne } },
    dinge(w) {
      const liste: Record<string, Dingstand> = { ...haus.dinge(w) };
      laterne(w, liste);
      return liste;
    },
    betreten(w, von) {
      if (unterwegs(w)) w.haltung(w.wer, 'tragen');
      return haus.betreten?.(w, von);
    },
  };
}

export function mitSchluss(haus: Raum): Raum {
  const daten: Raumdaten = { ...haus.daten, dinge: { ...haus.daten.dinge, ...S.dinge } };
  return {
    ...haus,
    daten,

    musik(w) {
      if (w.geloest('leise')) return 'schluss';
      if (gehaengt(w)) return null;
      return haus.musik?.(w) ?? null;
    },

    grenzen(w) {
      if (!wartet(w)) return haus.grenzen?.(w) ?? [12, daten.breite - 12];
      return muffin(w) ? [S.muffin_bereich[0], S.muffin_bereich[1]] : [S.oben, S.oben];
    },

    anDerGrenze(w, seite) {
      if (!wartet(w)) return haus.anDerGrenze?.(w, seite);
    },

    hoehe(w, x) {
      if (wartet(w) && !muffin(w) && x >= S.stufen[0][0]) {
        return [...S.stufen].reverse().find((s) => x >= s[0] - 6)?.[1] ?? daten.boden;
      }
      return haus.hoehe?.(w, x) ?? daten.boden;
    },

    ankunft(w, von) {
      if (wartet(w)) return muffin(w) ? S.muffin_uhr : S.oben;
      // Die Stiege herunter, den letzten Stab im Maul
      if (von === 'stiege' && w.geloest('stab-c2')) return S.stufen[0][0] - 16;
      return haus.ankunft(w, von);
    },

    begleiter(w) {
      if (gehaengt(w) && !w.geloest('schluss')) {
        const jubel = !muffin(w) && w.geloest('pfeifkonzert');
        return { x: jubel ? S.muffin_jubel : S.andere_uhr, blick: jubel ? 1 : -1, ziel: false };
      }
      return haus.begleiter?.(w) ?? null;
    },

    dinge(w) {
      const liste: Record<string, Dingstand> = { ...haus.dinge(w) };
      // Das hohe C hängt erst, wenn man es hinträgt.
      liste['haken-c2'] = gehaengt(w) ? 'c2' : 'leer';
      if (gehaengt(w)) {
        liste.zeiger = w.geloest('leise') || (!muffin(w) && w.geloest('pfeifkonzert')) ? '1800' : '1755';
        liste.pendel = w.geloest('pfeifkonzert') ? PENDEL[Math.floor(w.t / 30) % PENDEL.length] : 'mitte';
        if (!w.geloest('leise')) liste.masche = w.t % 90 < 45 ? 'strickt1' : 'strickt2';
      }
      laterne(w, liste);
      if (!muffin(w) && wartet(w)) {
        for (const [i, name] of JUBEL.entries()) {
          liste[name] = { zustand: JUBELSTAND[name], y: S.dinge[name].y - (Math.floor(w.t / 9 + i * 2) % 3 === 0 ? 2 : 0) };
        }
      }
      return liste;
    },

    ziele(w) {
      if (!wartet(w)) return haus.ziele(w);
      // Alle jubeln: Da ist das ganze Bild das Ziel.
      if (!muffin(w)) return [{ id: 'alle', art: 'jemand', x: S.oben, weit: daten.breite, vorrang: 5, kasten: [322, 4, 316, 142] }];
      // Muffin bleibt bei der Uhr: was weiter weg ist, gibt es gerade nicht.
      const [links, rechts] = S.muffin_bereich;
      return haus
        .ziele(w)
        .filter((z) => z.x >= links - 20 && z.x <= rechts + 20)
        .map((z): Ziel => (z.id === 'uhr' ? { ...z, vorrang: 5 } : z));
    },

    stupse(w, ziel) {
      if (ziel.id === 'uhr' && w.geloest('stab-c2') && !gehaengt(w)) return finale(w);
      if (wartet(w)) {
        if (ziel.id === 'alle') return w.sprich('kraehen', T.brownie.alle.sonst);
        if (ziel.id === 'uhr') return w.sprich('masche', T.gongs);
      }
      return haus.stupse(w, ziel);
    },

    pfeife(w, ziel, zauber) {
      if (wartet(w)) {
        if (muffin(w) && ziel.id === 'uhr') return pfeifeUhr(w, zauber);
        if (ziel.id === 'alle') return pfeifeAlle(w, zauber);
      }
      return haus.pfeife(w, ziel, zauber);
    },

    vorab(w, ruf, ziel) {
      if (wartet(w) && !muffin(w) && ruf.art === 'zauber' && ruf.zauber === 'leise') return leiseAlle(w);
      return haus.vorab?.(w, ruf, ziel) ?? false;
    },

    notenbei(w) {
      return S.stufen.slice(0, STUFEN.get(w) ?? 0).map(([x, y]) => ({ x, y: y - 8 }));
    },

    sprecher(w, wer) {
      const orte: Record<string, { x: number; y: number }> = {
        uhr: { x: S.uhr_x, y: 44 },
        // Der Bilch redet hinter der Tür: Die Spitze zeigt dorthin, nicht auf Brownie.
        bilch: { x: 616, y: 38 },
        kraehen: { x: S.dinge.kraehe2.x, y: S.dinge.kraehe2.y - 40 },
        spatzen: { x: S.dinge.spatzen.x, y: S.dinge.spatzen.y - 28 },
        asseln: { x: 520, y: 124 },
      };
      return orte[wer] ?? haus.sprecher?.(w, wer);
    },

    betreten(w, von) {
      // Er trägt ihn noch im Maul.
      if (unterwegs(w)) w.haltung(w.wer, 'tragen');
      return haus.betreten?.(w, von);
    },

    raetsel: [
      ...haus.raetsel,
      { id: 'c2-in-die-uhr', nr: 500, offen: (w) => w.geloest('stab-c2'), fertig: gehaengt },
      {
        id: 'pfeifkonzert',
        nr: 510,
        offen: gehaengt,
        fertig: (w) => w.geloest('pfeifkonzert'),
        // Ohne Worte: Zuerst leuchtet der Stab stärker, dann pfeift ihn die andere Figur vor.
        hilf(w, stufe) {
          if (w.erwartet === undefined) return;
          if (stufe === 0) return void w.fluechtig.add('stab-stark');
          w.pose(w.andere, 'pfeifen', 0.6);
          w.ereignis({ art: 'summ', nr: w.erwartet });
        },
      },
      { id: 'leise-uhr', nr: 520, wer: 'muffin', offen: (w) => w.geloest('pfeifkonzert'), fertig: (w) => w.geloest('leise') },
      { id: 'leise-alle', nr: 520, wer: 'brownie', offen: (w) => w.geloest('pfeifkonzert'), fertig: (w) => w.geloest('leise') },
    ],
  };
}

// ---------------------------------------------------------------- Die stummen Bilder und der Feierabend

/** Ein Raum, der nur gezeigt wird: kein Ziel, kein Rätsel. */
function bild(id: string, name: string, daten: Raumdaten, dinge: Record<string, Dingstand>, kulisse: string): Raum {
  return {
    id,
    name,
    daten,
    kulisse: () => kulisse,
    musik: () => 'schluss',
    ankunft: () => daten.breite / 2,
    dinge: () => dinge,
    ziele: () => [],
    stupse: () => undefined,
    pfeife: () => undefined,
    raetsel: [],
  };
}

const KUECHENBILD: Record<string, Dingstand> = {
  oma: 'sitzt',
  papier: 'eckig',
  nuesse: 'eine',
  spueler: 'zu1800',
  lampenschein: 'aus',
};

export const bilder: Raum[] = [
  bild('bild-kueche', KUECHE.name, KUECHENDATEN, KUECHENBILD, 'kueche'),
  bild(
    'bild-garten',
    KUECHE.name,
    GARTENDATEN,
    {
      // Die Flocken sind gefallen, die Krähen stehen an, und die Spatzen kassieren.
      flocken: 'weg',
      flocke: 'weg',
      eiszapfen: 'leer',
      spatz: 'weg',
      spatzen: 'kassiert',
      kraehe1: { zustand: 'steht-an', x: 172, y: 146 },
      kraehe2: { zustand: 'steht-an', x: 214, y: 146 },
      kraehe3: { zustand: 'steht-an', x: 256, y: 146 },
    },
    'garten',
  ),
  bild(
    'bild-keller',
    KUECHE.name,
    KELLERDATEN,
    { wand: 'ordentlich', birne: 'an', berg: 'weg', assel: 'weg', beamte: 'weg', oberassel: 'weg', asselreihe: 'wach' },
    'keller-hell',
  ),
];

/** Wo die beiden beim Heu sitzen */
const PLATZ = { muffin: 74, brownie: 112 };

/** Wer nach dem Abspann noch einmal hineinschaut, findet die beiden beim Heu. */
export const feierabend: Raum = {
  ...bild('feierabend', KUECHE.name, KUECHENDATEN, KUECHENBILD, 'kueche'),
  // Jede Figur sitzt an ihrem Platz, egal mit welcher man spielt.
  ankunft: (w) => PLATZ[w.wer],
  grenzen: () => [40, 130],
  begleiter: (w) => ({ x: PLATZ[w.andere], blick: w.andere === 'muffin' ? 1 : -1, pose: 'fressen' }),
  ziele: () => [{ id: 'heu', art: 'ding', x: 62, weit: 30, dinge: ['gehege'], vorrang: 1 }],
  stupse(w, ziel) {
    if (ziel.id === 'heu') return gespraech(T.heu);
    w.pose(w.andere, 'lachen', 0.8);
    w.klang('kichern');
  },
  betreten(w) {
    w.figur.blick = w.wer === 'muffin' ? 1 : -1;
    w.haltung(w.wer, 'fressen');
  },
};
