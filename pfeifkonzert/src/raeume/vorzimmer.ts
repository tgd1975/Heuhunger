import daten from '../../daten/raeume/vorzimmer.json';
import ALLGEMEIN from '../../daten/texte/allgemein.json';
import KUECHE from '../../daten/texte/kueche.json';
import TREFFEN from '../../daten/texte/treffen.json';
import T from '../../daten/texte/vorzimmer.json';
import WERTE from '../../daten/werte.json';
import { geh, gespraech, sag, schieb, seite, warte, type Szene } from '../welt/szene';
import type { Ziel, Zauber } from '../welt/typen';
import { STAEBE, type Welt } from '../welt/Welt';
import { reihum } from './helfer';
import { amPendel, getragen, haengeUndTreffen, kapitel, obenOffen, TREFFEN_RAETSEL } from './treffen';
import type { Antwort, Dingstand, Raum } from './typen';

const HAKEN = ['c', 'd', 'e', 'f', 'g', 'a', 'h', 'c2'];
const DREI = ['stab-c', 'stab-d', 'stab-e'];

const aufgeteilt = (w: Welt): boolean => w.gemerkt('aufgeteilt');
const tuerOffen = (w: Welt): boolean => w.gemerkt('kellertuer-auf');
/** Der Zug aus dem Keller: die Tür ist zum ersten Mal offen und noch nie wieder zugefallen. */
const zieht = (w: Welt): boolean => w.wer === 'muffin' && tuerOffen(w) && !w.geloest('zu');
const kaeferWach = (w: Welt): boolean => w.gemerkt('kaefer-wach');
/** Wann Brownie den Spalt sucht: Der Käfer hat ihn ihr gezeigt. */
const spaltBekannt = (w: Welt): boolean => w.wer === 'brownie' && w.geloest('kaefer-auf');

/** Der Stab fliegt an seinen Haken und klingt. */
function* stab(w: Welt, id: string): Szene {
  const nr = STAEBE.indexOf(id);
  const haken = w.dingDaten(`haken-${HAKEN[nr]}`);
  w.ereignis({ art: 'summ', nr });
  w.klang('schweben');
  w.setze(id, { y: haken.y });
  yield schieb(id, haken.x, 0.7);
  w.loese(id);
  if (DREI.every((s) => w.geloest(s))) yield* drei(w);
}

function* drei(w: Welt): Szene {
  yield warte(0.5);
  yield* gespraech(T.drei);
  w.loese('klangstaebe');
}

/** Zum ersten Mal hier: ein Blick nach rechts, wo es glänzt. Von der Tür aus sieht man so weit nicht. */
function* hinein(w: Welt): Szene {
  yield* gespraech(T.hinein);
  w.blick = w.dingDaten('stab-d').x;
  w.klang('gong-leise');
  yield warte(2);
  w.merke('vorzimmer-begruesst');
}

/** Das Pfeifheft: erste und letzte Seite, dann trennen sich die zwei. */
function* heft(w: Welt): Szene {
  w.setze('heft', 'weg');
  w.klang('heft-auf');
  yield seite(ALLGEMEIN.heft.erste);
  w.klang('blaettern');
  yield seite(ALLGEMEIN.heft.letzte);
  w.klang('heft-zu');
  const [frage, ...antwort] = T.gugelhupf;
  yield sag(frage[0], frage[1]);
  w.pose('muffin', 'staunen', 2);
  yield warte(0.7);
  yield* gespraech(antwort, true);
  yield* gespraech(T.patschen);
  if (w.wer === 'muffin') {
    // Brownie zwängt sich durch den Spalt, der Helm bleibt kurz stecken.
    yield geh('brownie', w.dingDaten('spalt').x);
    w.haltung('brownie', 'ducken');
    w.klang('klopfen');
    yield warte(0.9);
    w.verstecke('brownie');
  } else {
    yield geh('muffin', w.dingDaten('tuer-kueche').x);
    w.verstecke('muffin');
  }
  w.merke('aufgeteilt');
  w.loese('heft');
}

/** Die Kellertür geht zum ersten Mal auf: Es zieht. */
function* spuren(w: Welt): Szene {
  yield warte(0.5);
  w.pose(w.wer, 'staunen', 1.2);
  yield* gespraech(T.spuren);
  w.loese('kellertuer');
}

/** Der Käfer wird munter. */
function* april(w: Welt): Szene {
  w.setze('kaefer', 'wach');
  w.klang('gong-leise');
  yield warte(0.6);
  yield* gespraech(T.april);
  w.merke('kaefer-wach');
  w.loese('kaefer-auf');
}

/** Er schläft wieder ein. */
function* zzz(w: Welt): Szene {
  const bett = w.dingDaten('kaefer');
  w.setze('kaefer', { x: bett.x, y: bett.y, zustand: 'wach' });
  yield warte(0.4);
  w.setze('kaefer', 'schlaeft');
  w.klang('schnarchen');
  yield* gespraech(T.zzz);
  w.vergiss('kaefer-wach');
  w.loese('zu');
}

/** Wer die Uhr anstupst. Mit einem Stab im Maul fängt ein Treffen an. */
function stupseUhr(w: Welt): Szene | void {
  const stab = getragen(w);
  if (stab) return haengeUndTreffen(w, stab);
  if (w.wer === 'brownie') return w.sprich(w.wer, T.stupsen.brownie.uhr[0]);
  const haengen = STAEBE.filter((_, i) => w.haengt(i)).length;
  if (haengen === 0) w.sprich(w.wer, T.stupsen.muffin.uhr[0]);
  else if (haengen < 3) w.sprich(w.wer, T.stupsen.muffin.uhr_wenige[0]);
  else if (haengen === 3) w.sprich(w.wer, T.stupsen.muffin.uhr_drei[0]);
  else w.sprich(w.wer, T.stupsen.muffin.uhr_mehr[0]);
}

/** Durch den Spalt in den Garten, oder warum gerade nicht */
function hinaus(w: Welt): Szene | void {
  const k = kapitel(w);
  if (k === 3) return w.sprich(w.wer, TREFFEN.erledigt[w.wer]);
  if (w.wer === 'muffin') {
    if (k === 1) return w.sprich('muffin', T.stupsen.muffin.spalt[0]);
    if (!w.gemerkt('muffin-im-garten')) return obenOffen(w);
  } else {
    // In den Garten kommt Brownie erst, wenn alles gelernt ist.
    if (k === 2) return w.sprich('brownie', TREFFEN.garten_muffin);
    // Sehen kann man den Spalt, aber erst der Käfer zeigt ihn ihr.
    if (!spaltBekannt(w)) return w.sprich('brownie', T.zug);
    if (!w.geloest('zu')) return w.sprich('kaefer', T.surrt);
    if (!w.kann('hell')) return w.sprich('brownie', T.summt_noch);
    if (!w.gemerkt('muffin-gekichert')) return w.sprich('brownie', T.erst_probieren);
  }
  w.wechsle('garten');
}

type Sprueche = Record<string, string[] | undefined>;

function stupse(w: Welt, ziel: Ziel): Szene | void {
  const meine: Sprueche = T.stupsen[w.wer];
  if (ziel.id === 'begleiter') {
    // Nach dem zweiten Treffen hält sie das Pendel.
    if (kapitel(w) === 3) return w.sprich(w.andere, TREFFEN.am_pendel[w.andere]);
    const gefragt = (KUECHE.stupsen[w.wer] as Sprueche)[w.andere]!;
    return w.sprich(w.andere, reihum(w, `kueche.${w.andere}`, gefragt));
  }
  switch (ziel.id) {
    case 'stab-c':
    case 'stab-d':
    case 'stab-e':
      return stab(w, ziel.id);
    case 'heft':
      return heft(w);
    case 'uhr':
      return stupseUhr(w);
    case 'tuer-kueche':
      w.wechsle('kueche');
      return;
    case 'spalt':
      return hinaus(w);
    case 'kellertuer':
      if (kapitel(w) === 3) return w.sprich(w.wer, TREFFEN.erledigt[w.wer]);
      if (w.wer === 'brownie') {
        if (kapitel(w) === 2) {
          w.wechsle('keller');
          return;
        }
        if (aufgeteilt(w)) return w.sprich('brownie', T.keller_weg);
      } else if (kapitel(w) === 2) {
        return w.sprich('muffin', TREFFEN.keller_brownie);
      } else if (tuerOffen(w)) {
        if (zieht(w)) return w.sprich('muffin', T.zieht);
        if (!w.kann('hell')) return gespraech(T.finster);
        w.wechsle('keller');
        return;
      }
      break;
    case 'kaefer':
      if (kaeferWach(w)) return w.sprich('kaefer', T.surrt);
      break;
    case 'stiege':
      if (kapitel(w) === 3) {
        w.wechsle('stiege');
        return;
      }
      if (w.wer === 'muffin') {
        if (w.hatHeft) return w.sprich('muffin', T.zuletzt);
      } else {
        if (aufgeteilt(w)) return w.sprich('brownie', T.zuletzt_gesagt);
        return gespraech([
          ['brownie', meine.stiege![0]],
          ['muffin', T.zuletzt],
        ]);
      }
      break;
  }
  const liste = meine[ziel.id];
  if (liste) w.sprich(w.wer, reihum(w, `vorzimmer.${ziel.id}`, liste));
}

/** Die Kellertür bewegt sich, wenn Muffin pfeift. */
function kellertuer(w: Welt, zauber: Zauber): Antwort {
  if (zauber === 'auf') {
    if (tuerOffen(w)) return 'schon';
    w.merke('kellertuer-auf');
    w.klang('tuer-auf');
    if (!w.geloest('kellertuer')) return spuren(w);
    return 'wirkt';
  }
  if (zauber === 'zu') {
    if (!tuerOffen(w)) return 'schon';
    w.vergiss('kellertuer-auf');
    w.klang('tuer-zu');
    if (w.geloest('kellertuer') && !w.geloest('zu')) {
      w.loese('zu');
      w.sprich('muffin', T.beruhigt);
    }
    return 'wirkt';
  }
  if (zauber === 'leicht') {
    w.klang('schweben');
    w.kurz('kellertuer', { y: w.dingDaten('kellertuer').y - 4 }, 1.2);
    return 'wirkt';
  }
  return undefined;
}

/** Was sich bei Muffin sonst noch regt */
function regung(w: Welt, id: string, zauber: Zauber): boolean {
  const als = (ding: string, stand: Dingstand, s = 1.5, klang?: string): true => {
    if (klang) w.klang(klang);
    w.kurz(ding, stand, s);
    return true;
  };
  const hoch = (ding: string, um: number): true => als(ding, { y: w.dingDaten(ding).y - um }, 1.2, 'schweben');
  switch (`${id}.${zauber}`) {
    case 'uhr.zu':
      return als('uhr-kasten', 'zu', 1.5, 'tuer-zu');
    case 'uhr.hell':
      return als('zeiger', 'weg', 0.3, 'tick');
    case 'uhr.leicht':
      return als('pendel', 'hoch', 1.2, 'schweben');
    case 'bild.leicht':
      w.pose('muffin', 'stupsen', 1.5);
      return als('bild', 'schief', 1.2, 'schweben');
    case 'maentel.auf':
      return als('maentel', 'offen', 2, 'klatschen');
    case 'maentel.leicht':
      return als('maentel', 'winkt', 2, 'schweben');
    case 'stiege.hell':
      return als('stiegenlicht', 'an', 1, 'licht-an');
    case 'fenster.auf':
      w.klang('eis-klirrt');
      return hoch('fenster', 1);
    case 'heft.leicht':
      return hoch('heft', 3);
  }
  return false;
}

function pfeifeMuffin(w: Welt, ziel: Ziel, zauber: Zauber): Antwort {
  const texte = T.pfeifen.muffin as Record<string, string | undefined>;
  if (ziel.id === 'begleiter') return undefined;
  if (ziel.id === 'kellertuer') {
    const text = texte[`kellertuer.${zauber}`];
    if (text) w.sprich('muffin', text);
    return kellertuer(w, zauber);
  }
  const text = texte[`${ziel.id}.${zauber}`] ?? (ziel.id === 'spiegel' ? texte.spiegel : undefined);
  const bewegt = regung(w, ziel.id, zauber);
  if (ziel.id === 'spiegel') w.kurz('spiegel', 'muffin', 1.5);
  if (text) w.sprich('muffin', text);
  if (bewegt) return 'wirkt';
  return text ? 'nein' : undefined;
}

function pfeifeBrownie(w: Welt, ziel: Ziel, zauber: Zauber): Antwort {
  const texte = T.pfeifen.brownie as Record<string, string | undefined>;
  if (ziel.id === 'kaefer') {
    if (zauber === 'auf') {
      if (kaeferWach(w)) return 'schon';
      if (!w.geloest('kaefer-auf')) return april(w);
      w.merke('kaefer-wach');
      w.sprich('kaefer', T.surrt);
      return 'wirkt';
    }
    if (zauber === 'zu') {
      if (!kaeferWach(w)) return 'schon';
      if (!w.geloest('zu')) return zzz(w);
      w.vergiss('kaefer-wach');
      return 'wirkt';
    }
    const text = texte[`kaefer.${zauber}`];
    if (!text || !kaeferWach(w)) return undefined;
    w.sprich('kaefer', text);
    return 'nein';
  }
  const text = texte[`${ziel.id}.${zauber}`] ?? (ziel.id === 'kellertuer' || ziel.id === 'stiege' ? texte[ziel.id] : undefined);
  if (!text) return undefined;
  w.sprich('brownie', text);
  if (ziel.id === 'spiegel') {
    w.pose('brownie', 'finster', 1.5);
    w.kurz('spiegel', 'finster', 1.5);
    return 'wirkt';
  }
  return 'nein';
}

export const vorzimmer: Raum = {
  id: 'vorzimmer',
  name: T.name,
  daten,

  musik(w) {
    return w.tonzahl >= 3 && w.tonzahl <= 7 ? `haus-${w.tonzahl}` : null;
  },

  grenzen: () => [22, daten.breite - 40],

  anDerGrenze(w, richtung) {
    if (richtung === -1 && (w.wer === 'brownie' ? w.hatHeft : kapitel(w) > 1)) return hinaus(w);
    if (richtung === 1 && kapitel(w) === 3) w.wechsle('stiege');
  },

  ankunft(w, von) {
    if (von === 'keller') return w.dingDaten('kellertuer').x;
    if (von === 'garten') return w.dingDaten('spalt').x + 10;
    if (von === 'stiege') return w.dingDaten('stiege').x - 40;
    return w.dingDaten('tuer-kueche').x;
  },

  begleiter(w) {
    if (kapitel(w) === 3) return amPendel(w);
    return aufgeteilt(w) ? null : { folgt: true };
  },

  dinge(w) {
    const liste: Record<string, Dingstand> = {
      kellertuer: tuerOffen(w) ? 'offen' : 'zu',
      heft: w.hatHeft ? 'weg' : w.geloest('klangstaebe') ? 'glaenzt' : 'liegt',
      // Solange es zieht, wandern die Spuren.
      spuren: zieht(w) && Math.floor(w.t / 30) % 2 ? '2' : '1',
      // Wie weit sich die Scheibe gedreht hat, sagen die Treffen.
      scheibe: w.geloest('treffen-2') ? '2' : w.geloest('treffen-1') ? '1' : '0',
    };
    const imMaul = getragen(w);
    for (const [nr, haken] of HAKEN.entries()) liste[`haken-${haken}`] = w.haengt(nr) && haken !== imMaul ? haken : 'leer';
    for (const id of DREI) if (w.geloest(id)) liste[id] = 'weg';
    if (kaeferWach(w)) {
      // Er surrt vor dem Spalt hin und her.
      const t = w.t / 20;
      liste.kaefer = {
        zustand: Math.floor(w.t / 6) % 2 ? 'fliegt1' : 'fliegt2',
        x: Math.round(w.dingDaten('spalt').x + 14 + Math.sin(t) * 10),
        y: Math.round(w.dingDaten('spalt').y - 14 + Math.sin(t * 2.3) * 4),
      };
    }
    return liste;
  },

  ziele(w) {
    const x = (name: string): number => w.dingDaten(name).x;
    const ziele: Ziel[] = [
      { id: 'fenster', art: 'ding', x: x('fenster') },
      { id: 'tuer-kueche', art: 'ding', x: x('tuer-kueche') },
      { id: 'spiegel', art: 'ding', x: x('spiegel') },
      { id: 'kellertuer', art: 'ding', x: x('kellertuer') },
      { id: 'maentel', art: 'ding', x: x('maentel') },
      { id: 'uhr', art: 'ding', x: x('uhr'), weit: 16, dinge: ['uhr'], vorrang: w.hatHeft ? 1 : 0 },
      { id: 'bild', art: 'ding', x: x('bild') },
      { id: 'spuren', art: 'ding', x: x('spuren') },
      { id: 'stiege', art: 'ding', x: x('stiege') - 30, weit: 30, dinge: ['stiege'] },
    ];
    // Solange er surrt, zählt die Mitte seiner Bahn: So zappeln die Eckerl nicht davon.
    const kaefer = kaeferWach(w) ? { x: x('spalt') + 14, weit: 24 } : { x: x('kaefer'), weit: 0 };
    ziele.push({ id: 'kaefer', art: 'jemand', ...kaefer, vorrang: w.wer === 'brownie' && !w.geloest('zu') ? 1 : 0 });
    if (w.wer === 'muffin' || w.hatHeft) ziele.push({ id: 'spalt', art: 'ding', x: x('spalt') });
    for (const id of DREI) if (!w.geloest(id)) ziele.push({ id, art: 'stab', x: x(id), vorrang: 2 });
    if (w.geloest('klangstaebe') && !w.hatHeft) ziele.push({ id: 'heft', art: 'ding', x: x('heft'), weit: 16, vorrang: 3 });
    return ziele;
  },

  stupse,

  pfeife(w, ziel, zauber) {
    return w.wer === 'muffin' ? pfeifeMuffin(w, ziel, zauber) : pfeifeBrownie(w, ziel, zauber);
  },

  summen: () => [],

  glaenzt(w) {
    const liste = DREI.filter((s) => !w.geloest(s));
    if (w.geloest('klangstaebe') && !w.hatHeft) liste.push('heft');
    return liste;
  },

  schritt(w) {
    if (kaeferWach(w) && !w.blase && !w.kasterl.toene.length && w.t % (WERTE.surren * 60) === 0) w.sprich('kaefer', T.surrt);
  },

  sprecher(w, wer) {
    // Aus dem Garten hört man die Spatzen durch den Spalt.
    if (wer === 'spatz' || wer === 'spatzen') return { x: w.dingDaten('spalt').x, y: w.dingDaten('spalt').y - 20 };
    if (wer !== 'kaefer') return undefined;
    const k = w.ding('kaefer')!;
    return { x: k.x, y: k.y - 8 };
  },

  betreten(w) {
    if (getragen(w)) w.haltung(w.wer, 'tragen');
    // Nach dem Neuladen geht es dort weiter, wo die Szene noch gefehlt hat.
    if (DREI.every((s) => w.geloest(s)) && !w.geloest('klangstaebe')) return drei(w);
    if (!w.gemerkt('vorzimmer-begruesst')) {
      return hinein(w);
    }
  },

  raetsel: [
    { id: 'klangstaebe', nr: 30, offen: (w) => w.geloest('hut'), fertig: (w) => w.geloest('klangstaebe'), nurIn: 'vorzimmer', vormachen: stupsVor('stab-c') },
    { id: 'heft', nr: 40, offen: (w) => w.geloest('klangstaebe'), fertig: (w) => w.hatHeft, vormachen: stupsVor('heft') },
    { id: 'kellertuer', nr: 100, wer: 'muffin', offen: (w) => w.hatHeft, fertig: (w) => w.geloest('kellertuer') },
    { id: 'kaefer-auf', nr: 100, wer: 'brownie', offen: (w) => w.hatHeft, fertig: (w) => w.geloest('kaefer-auf'), nurIn: 'vorzimmer' },
    { id: 'zu', nr: 110, offen: (w) => w.hatHeft, fertig: (w) => w.geloest('zu'), nurIn: 'vorzimmer' },
    // Zum zweiten Mal dieselbe Tür: Ist sie wieder zu, gelten die alten Sätze.
    {
      id: 'kellertuer',
      nr: 130,
      wer: 'muffin',
      offen: (w) => w.kann('hell') && !tuerOffen(w),
      fertig: (w) => w.gemerkt('keller-begruesst'),
    },
    { id: 'hinunter', nr: 131, wer: 'muffin', offen: (w) => w.kann('hell'), fertig: (w) => w.gemerkt('keller-begruesst') },
    { id: 'hinaus', nr: 130, wer: 'brownie', offen: (w) => w.gemerkt('muffin-gekichert'), fertig: (w) => w.gemerkt('im-garten') },
    { id: 'f-in-die-uhr', nr: 180, wer: 'muffin', offen: (w) => w.geloest('lade'), fertig: (w) => w.geloest('stab-f') },
    ...TREFFEN_RAETSEL,
  ],
};

/** Ohne Heft zeigt die andere Figur, dass man hingehen und stupsen kann. Von der Küche aus geht sie zur Tür. */
function stupsVor(ding: string): (w: Welt) => Szene {
  return function* (w) {
    const hier = w.raum.id === 'vorzimmer';
    const zurueck = w.figuren[w.andere].x;
    yield geh(w.andere, hier ? w.dingDaten(ding).x - 8 : w.dingDaten('tuer').x);
    if (hier) {
      w.pose(w.andere, 'stupsen', 0.6);
      w.klang('stupsen');
    }
    yield warte(0.9);
    yield geh(w.andere, zurueck);
  };
}
