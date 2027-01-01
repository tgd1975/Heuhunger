import T from '../../daten/texte/treffen.json';
import { geh, gespraech, warte, type Szene } from '../welt/szene';
import type { Wer } from '../welt/typen';
import { STAEBE, type Welt } from '../welt/Welt';
import type { Raetsel, Raum } from './typen';

/** Die beiden Treffen bei der Uhr und was dazwischen gilt. Alles hier spielt im Vorzimmer. */

/** Die Stäbe, die eine Figur selbst holt: F und H bei Muffin, G und A bei Brownie */
type Stab = 'f' | 'g' | 'a' | 'h';

/** 1 vor dem ersten Treffen, 2 danach, 3 nach dem zweiten */
export function kapitel(w: Welt): 1 | 2 | 3 {
  return w.geloest('treffen-2') ? 3 : w.geloest('treffen-1') ? 2 : 1;
}

/** Der Stab, den man bei sich hat und der noch nicht in der Uhr hängt */
export function getragen(w: Welt): Stab | undefined {
  const hat = (id: string, gehaengt: string): boolean => w.geloest(id) && !w.geloest(gehaengt);
  if (w.wer === 'muffin') {
    if (hat('lade', 'stab-f')) return 'f';
    if (hat('h-geholt', 'stab-h')) return 'h';
  } else {
    if (hat('g-geholt', 'stab-g')) return 'g';
    if (hat('a-geholt', 'stab-a') && !w.geloest('treffen-2')) return 'a';
  }
  return undefined;
}

/** Wer einen Stab heimträgt, hat ihn im Stehen sichtbar im Maul. Sonst sucht man ihn weiter. */
export function mitStabImMaul(raum: Raum): Raum {
  return {
    ...raum,
    schritt(w) {
      raum.schritt?.(w);
      if (getragen(w) && !w.laeuftSzene && !w.figur.geht && !w.figur.dauer) w.haltung(w.wer, 'tragen');
    },
  };
}

const nr = (stab: Stab): number => STAEBE.indexOf(`stab-${stab}`);

function pfeift(w: Welt, wer: Wer, stab: Stab): void {
  w.pose(wer, 'pfeifen', 0.6);
  w.ereignis({ art: 'summ', nr: nr(stab) });
}

/** Die andere Figur kommt von links dazu und hängt ihren Stab daneben. Beide pfeifen einander den neuen Ton vor. */
function* dazu(w: Welt, eigener: Stab, anderer: Stab): Szene {
  const uhr = w.dingDaten('uhr').x;
  yield geh(w.wer, uhr + 24);
  w.figuren[w.wer].blick = -1;
  w.stelle(w.andere, uhr - 190, 1);
  yield geh(w.andere, uhr - 24);
  w.figuren[w.andere].blick = 1;
  w.pose(w.andere, 'stupsen', 0.5);
  w.ereignis({ art: 'summ', nr: nr(anderer) });
  yield warte(0.4);
  w.setze(`haken-${anderer}`, anderer);
  yield warte(0.7);
  pfeift(w, w.andere, anderer);
  yield warte(0.9);
  pfeift(w, w.wer, eigener);
  yield warte(0.9);
}

/** Unter dem Zifferblatt rückt die Scheibe ein Bild weiter. */
function* scheibe(w: Welt, bild: '1' | '2'): Szene {
  w.klang('tick');
  w.setze('scheibe', bild);
  yield warte(0.25);
  w.klang('tick');
  yield warte(1);
}

function* erstes(w: Welt, eigener: Stab): Szene {
  yield* dazu(w, eigener, w.wer === 'muffin' ? 'g' : 'f');
  yield* gespraech(T.treffen1[w.wer], true);
  yield* scheibe(w, '1');
  yield* gespraech(T.treffen1.scheibe, true);
  yield* gespraech(T.treffen1.plan, true);
  w.pose('muffin', 'staunen', 1.2);
  w.pose('brownie', 'staunen', 1.2);
  yield warte(1.2);
  yield* gespraech(T.treffen1.fressen);
  // Muffin pfeift die Kellertür auf, und Brownie rennt hinein. Spielt man sie, geht man selbst.
  const tuer = w.dingDaten('kellertuer').x;
  yield geh('muffin', tuer + 26);
  w.figuren.muffin.blick = -1;
  for (const ton of w.melodien.auf) {
    w.pose('muffin', 'pfeifen', 0.45);
    w.ereignis({ art: 'summ', nr: ton });
    yield warte(0.5);
  }
  w.merke('kellertuer-auf');
  w.klang('tuer-auf');
  yield warte(0.7);
  if (w.wer === 'muffin') {
    yield geh('brownie', tuer);
    w.verstecke('brownie');
  } else {
    // Er geht Richtung Spalt, bis man ihn nicht mehr sieht.
    yield geh('muffin', Math.max(w.dingDaten('spalt').x, w.x - 190));
    w.verstecke('muffin');
  }
  w.loese('treffen-1');
}

function* zweites(w: Welt, eigener: Stab): Szene {
  yield* dazu(w, eigener, w.wer === 'muffin' ? 'a' : 'h');
  yield* gespraech(T.treffen2[w.wer], true);
  yield* scheibe(w, '2');
  yield* gespraech(T.treffen2.scheibe, true);
  // Sie schauen die Stiege hinauf.
  const uhr = w.dingDaten('uhr').x;
  w.blick = uhr + 70;
  for (const wer of ['muffin', 'brownie'] as const) {
    w.figuren[wer].blick = 1;
    w.pose(wer, 'staunen', 1.4);
  }
  yield warte(1.4);
  w.figuren[w.wer].blick = -1;
  yield* gespraech(T.treffen2.pendel, true);
  yield* gespraech(T.hinauf[w.wer]);
  const platz = amPendel(w);
  yield geh(w.andere, platz.x);
  w.figuren[w.andere].blick = 1;
  w.haltung(w.andere, platz.pose);
  w.loese('treffen-2');
}

/** Den Stab einhängen, und dann kommt die andere Figur. */
export function* haengeUndTreffen(w: Welt, stab: Stab): Szene {
  yield warte(0.4);
  w.haltung(w.wer, undefined);
  w.pose(w.wer, 'stupsen', 0.5);
  w.ereignis({ art: 'summ', nr: nr(stab) });
  yield warte(0.6);
  w.loese(`stab-${stab}`);
  w.loese(`${stab}-in-die-uhr`);
  yield warte(0.8);
  if (stab === 'f' || stab === 'g') yield* erstes(w, stab);
  else yield* zweites(w, stab);
}

/** Wo die andere Figur nach dem zweiten Treffen das Pendel hält: Brownie mit den Zähnen, Muffin im Kasten. */
export function amPendel(w: Welt): { x: number; blick: 1; pose: 'stehen' | 'sitzen' } {
  const uhr = w.dingDaten('uhr').x;
  // Brownie stellt sich auf, mit der Schnauze am Pendel. Muffin sitzt im Kasten.
  return w.andere === 'brownie' ? { x: uhr - 6, blick: 1, pose: 'stehen' } : { x: uhr, blick: 1, pose: 'sitzen' };
}

/** Muffin geht zum ersten Mal in den Garten. */
export function* obenOffen(w: Welt): Szene {
  yield* gespraech(T.oben_offen);
  w.wechsle('garten');
}

/** Was zwischen den Kapiteln zu tun ist, soweit es im Vorzimmer passiert. Den Weg in Keller und Stiege merken sich die Räume selbst. */
export const TREFFEN_RAETSEL: Raetsel[] = [
  { id: 'g-in-die-uhr', nr: 180, wer: 'brownie', offen: (w) => w.geloest('g-geholt'), fertig: (w) => w.geloest('stab-g') || kapitel(w) > 1 },
  {
    id: 'hinaus-garten',
    nr: 200,
    wer: 'muffin',
    offen: (w) => kapitel(w) === 2,
    fertig: (w) => w.gemerkt('muffin-im-garten') || kapitel(w) === 3,
  },
  { id: 'h-in-die-uhr', nr: 250, wer: 'muffin', offen: (w) => w.geloest('h-geholt'), fertig: (w) => w.geloest('stab-h') || kapitel(w) === 3 },
  { id: 'a-in-die-uhr', nr: 290, wer: 'brownie', offen: (w) => w.geloest('a-geholt'), fertig: (w) => w.geloest('stab-a') || kapitel(w) === 3 },
];
