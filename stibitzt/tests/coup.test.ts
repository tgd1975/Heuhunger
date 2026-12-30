import { describe, expect, test } from 'vitest';
import griffe from '../daten/griffe.json';
import tragenDaten from '../daten/arten/tragen.json';
import regeln from '../daten/regeln.json';
import { werteAus } from '../src/regeln/auswertung';
import { Runde } from '../src/regeln/Runde';
import { lobart } from '../src/regeln/spruch';
import type { Schleichen } from '../src/regeln/Schleichen';
import type { Tragen } from '../src/regeln/Tragen';
import type { Ereignis, Griffart, Ort } from '../src/regeln/typen';
import { WERTE } from '../src/regeln/werte';
import { ANFAENGER, FAHRIG, GEUEBT, type Koennen, SCHRITT, Testhand, wuerfel } from './Testhand';

const C = regeln.coup;
const ARTEN = griffe as Griffart[];
const SAATEN = [1, 2, 3, 4, 5, 6, 7, 8];
const DANEBEN: Ort = { x: 5, y: 175 };
const zuHolen = (art: Griffart): number => (C.stueckeBei as Partial<Record<Griffart, number>>)[art] ?? C.stuecke;
const arten = (runde: Runde): Ereignis['art'][] => runde.nimmEreignisse().map((e) => e.art);

/** Eine Spielart, wie sie in der Runde dran war */
interface Gang {
  art: Griffart;
  stuecke: number;
  /** Spieluhr beim Wechsel zu ihr und von ihr weg */
  von: number;
  bis: number;
}

function gaenge(kann: Koennen, saat: number): { hand: Testhand; liste: Gang[] } {
  const hand = new Testhand('coup', kann, saat);
  const liste: Gang[] = [];
  while (!hand.runde.vorbei) {
    for (const e of hand.schritt()) {
      if (e.art === 'wechsel') {
        expect(hand.runde.licht).toBeLessThanOrEqual(0);
        if (liste.length) liste[liste.length - 1].bis = hand.runde.zeit;
        if (liste.length) expect(regeln.rundeMs - hand.runde.zeit).toBeGreaterThanOrEqual(C.keinWechselUnterMs);
        liste.push({ art: e.spielart, stuecke: 0, von: hand.runde.zeit, bis: regeln.rundeMs });
      }
      if (e.art === 'gelungen') liste[liste.length - 1].stuecke++;
    }
  }
  return { hand, liste };
}

/** Eine Runde im Coup, die mit dieser Spielart anfängt, gleich nach der Ansage. */
function beginntMit(art: Griffart): Runde {
  for (let saat = 1; saat < 200; saat++) {
    const runde = new Runde('coup', wuerfel(saat));
    if (runde.spielart !== art) continue;
    sageAus(runde);
    return runde;
  }
  throw new Error(`Keine Saat fängt mit ${art} an`);
}

/** Weiter, bis die nächste Spielart angesagt ist. */
function bisWechsel(runde: Runde): void {
  while (runde.ansageMs <= 0 && !runde.vorbei) runde.schritt(SCHRITT);
}

/** Holt eine Schüssel voll, wie mit der Maus: nehmen, ziehen, loslassen. */
function liefere(runde: Runde): void {
  const griff = runde.griff as Tragen;
  griff.glaeser = [];
  const schuessel = griff.schuesseln[0];
  const { x, y } = griff.stuecke.find((s) => s.beute.bild === schuessel.wunsch)!;
  runde.druecke({ x, y });
  runde.lasse(schuessel);
}

/** Fährt eine Gasse vom Kreis bis zum Gemüse. */
function durchschleiche(runde: Runde): void {
  for (const ort of (runde.griff as Schleichen).strecke.punkte) runde.bewege(ort);
}

function sageAus(runde: Runde): void {
  do runde.schritt(SCHRITT);
  while (runde.ansageMs > 0);
  runde.nimmEreignisse();
}

describe.each([
  ['geübt', GEUEBT],
  ['als Anfänger', ANFAENGER],
  ['fahrig', FAHRIG],
])('der große Coup, %s', (_, kann) => {
  const runden = SAATEN.map((saat) => gaenge(kann, saat));

  test('jede Spielart kommt dran, bevor sich eine wiederholt, und nie zweimal hintereinander', () => {
    for (const { liste } of runden) {
      expect(liste.length).toBeGreaterThanOrEqual(ARTEN.length);
      for (let i = 0; i < liste.length; i += ARTEN.length) {
        const stapel = liste.slice(i, i + ARTEN.length).map((g) => g.art);
        expect(new Set(stapel).size).toBe(stapel.length);
      }
      for (let i = 1; i < liste.length; i++) expect(liste[i].art).not.toBe(liste[i - 1].art);
    }
  });

  test('gewechselt wird nach zwei Stück, beim Schleichen und Leuchten nach einem, spätestens nach der Zeit', () => {
    for (const { liste } of runden) {
      for (const { art, stuecke, von, bis } of liste.slice(0, -1)) {
        expect(stuecke).toBeLessThanOrEqual(zuHolen(art));
        // Länger als erlaubt nur, wenn so lange das Licht an war.
        expect(bis - von).toBeLessThanOrEqual(C.hoechstensMs + regeln.laerm.lichtMs + SCHRITT);
        if (stuecke < zuHolen(art)) expect(bis - von).toBeGreaterThanOrEqual(C.hoechstensMs - SCHRITT);
      }
    }
  });

  test('die Uhr zählt sechzig Sekunden Spiel, die Ansagen nicht mit', () => {
    for (const { hand } of runden) {
      expect(hand.runde.zeit).toBeGreaterThanOrEqual(regeln.rundeMs);
      expect(hand.runde.zeit).toBeLessThan(regeln.rundeMs + 20);
      expect(hand.zaehle('ende')).toBe(1);
    }
  });
});

test('eine geübte Hand holt in jeder Spielart etwas und kommt weiter als eine Anfängerhand', () => {
  for (const saat of SAATEN) {
    const geuebt = new Testhand('coup', GEUEBT, saat).spiele();
    expect(new Set(geuebt.runde.geholt).size).toBe(ARTEN.length);
    expect(werteAus(geuebt.runde).quote).toBeGreaterThan(0.7);
    const anfang = new Testhand('coup', ANFAENGER, saat).spiele();
    expect(anfang.runde.stuecke).toBeGreaterThanOrEqual(6);
    expect(geuebt.runde.punkte).toBeGreaterThan(anfang.runde.punkte);
    expect(anfang.zaehle('licht_an')).toBeLessThanOrEqual(4);
  }
});

test('eine fahrige Hand macht im Coup das Licht an, und es geht jedes Mal weiter', () => {
  const hand = new Testhand('coup', FAHRIG, 3).spiele();
  expect(hand.zaehle('licht_an')).toBeGreaterThan(0);
  expect(hand.zaehle('licht_an') - hand.zaehle('licht_aus')).toBeLessThanOrEqual(1);
});

test('dieselbe Saat gibt denselben Coup', () => {
  const [a, b] = [0, 1].map(() => gaenge(GEUEBT, 9));
  expect(a.liste).toEqual(b.liste);
  expect(a.hand.runde.punkte).toBe(b.hand.runde.punkte);
});

describe('beim Wechsel', () => {
  test('schon vor der ersten Spielart: Die Uhr steht, und keine Eingabe zählt, nur der Zeiger wird gemerkt', () => {
    const runde = new Runde('coup', wuerfel(1));
    runde.schritt(SCHRITT);
    expect(arten(runde)).toEqual(['wechsel']);
    let ms = SCHRITT;
    for (; runde.ansageMs > 0; ms += SCHRITT) {
      runde.bewege({ x: 30, y: 40 });
      runde.druecke(DANEBEN);
      runde.drueckeRechts(DANEBEN);
      runde.lasse(DANEBEN);
      runde.drehe(3);
      expect(runde.zeiger).toEqual(DANEBEN);
      runde.schritt(SCHRITT);
    }
    expect(ms).toBeGreaterThanOrEqual(C.wechselMs - 0.01);
    expect(ms).toBeLessThan(C.wechselMs + 2 * SCHRITT);
    expect(runde).toMatchObject({ zeit: 0, geklirrt: 0, laerm: 0 });
    expect(arten(runde)).toEqual([]);
    runde.schritt(SCHRITT);
    expect(runde.zeit).toBe(SCHRITT);
  });

  test('eine Spielart, die man nicht kennt, steht beim ersten Mal so lange da, wie man zum Lesen braucht', () => {
    const lang = 5000;
    const runde = new Runde('coup', wuerfel(1), 0, undefined, Object.fromEntries(griffe.map((g) => [g, lang])));
    const gesehen = new Set([runde.spielart]);
    expect(runde.ansageMs).toBe(lang);
    for (let i = 0; i < 2 * griffe.length; i++) {
      const vorher = runde.spielart;
      while (runde.ansageMs > 0) runde.schritt(SCHRITT);
      runde.gelungen(DANEBEN, 500, 1);
      runde.gelungen(DANEBEN, 500, 1);
      while (runde.ansageMs <= 0) runde.schritt(SCHRITT);
      expect(runde.spielart).not.toBe(vorher);
      expect(runde.ansageMs).toBe(gesehen.has(runde.spielart) ? C.wechselMs : lang);
      gesehen.add(runde.spielart);
    }
    expect(gesehen.size).toBe(griffe.length);
  });

  test('nach genug Stücken klingt es zuerst aus: Uhr und Eingaben stehen, gewechselt wird danach', () => {
    const runde = beginntMit('schnappen');
    const { griff, zeit } = runde;
    runde.gelungen(DANEBEN, 500, 1);
    expect(runde.ausklingt).toBe(false);
    runde.gelungen(DANEBEN, 500, 1);
    expect(runde).toMatchObject({ spielart: 'schnappen', griff, ausklangMs: C.ausklangMs });
    expect(arten(runde)).toEqual(['gelungen', 'gelungen']);
    let ms = 0;
    for (; runde.ansageMs <= 0; ms += SCHRITT) {
      runde.druecke(DANEBEN);
      runde.drueckeRechts(DANEBEN);
      runde.drehe(3);
      expect(runde.zeiger).toEqual(DANEBEN);
      expect(runde).toMatchObject({ zeit, geklirrt: 0, griff });
      runde.schritt(SCHRITT);
    }
    expect(ms).toBeGreaterThanOrEqual(C.ausklangMs - 0.01);
    expect(ms).toBeLessThan(C.ausklangMs + 2 * SCHRITT);
    expect(runde.spielart).not.toBe('schnappen');
    expect(runde.griff).not.toBe(griff);
    expect(runde).toMatchObject({ zeit, ansageMs: C.wechselMs });
    expect(arten(runde)).toEqual(['wechsel']);
  });

  test('die Pause hält den Ausklang mit an', () => {
    const runde = beginntMit('knacken');
    runde.gelungen(DANEBEN, 500, 1);
    runde.gelungen(DANEBEN, 500, 1);
    for (let ms = 0; ms < 200; ms += SCHRITT) runde.schritt(SCHRITT);
    const rest = runde.ausklangMs;
    expect(rest).toBeGreaterThan(100);
    runde.griff.unterbrich();
    expect(runde).toMatchObject({ ausklangMs: rest, spielart: 'knacken' });
    bisWechsel(runde);
    expect(runde.spielart).not.toBe('knacken');
  });

  test('beim Tragen und Schleichen kommt im Ausklang nichts Neues auf den Tisch', () => {
    const tragen = beginntMit('tragen');
    liefere(tragen);
    expect(arten(tragen)).toEqual(['genommen', 'gelungen', 'neu']);
    liefere(tragen);
    expect(arten(tragen)).toEqual(['genommen', 'gelungen']);
    expect((tragen.griff as Tragen).stuecke).toHaveLength(tragenDaten.stuecke - 1);

    const schleichen = beginntMit('schleichen');
    const { nr, strecke } = schleichen.griff as Schleichen;
    durchschleiche(schleichen);
    expect(arten(schleichen)).toEqual(['los', 'gelungen']);
    expect(schleichen.griff).toMatchObject({ nr, strecke });
  });

  test('ist die Zeit für eine Spielart um, wird ohne Ausklang gewechselt', () => {
    const runde = beginntMit('kurbeln');
    for (let ms = 0; ms < C.hoechstensMs; ms += SCHRITT) {
      expect(runde.spielart).toBe('kurbeln');
      runde.schritt(SCHRITT);
      expect(runde.ausklingt).toBe(false);
    }
    runde.schritt(SCHRITT);
    expect(runde.spielart).not.toBe('kurbeln');
    expect(runde.ansageMs).toBeGreaterThan(0);
  });

  test.each([
    ['genug geholt', gut],
    ['die Zeit um', nichts],
  ])('knapp vor Schluss wird nicht mehr gewechselt, auch wenn %s ist', (_, tat) => {
    const runde = beginntMit('schnappen');
    runde.zeit = regeln.rundeMs - C.keinWechselUnterMs + 1;
    // Die Zeit für die Spielart allein reicht auch nicht für einen Wechsel.
    tat(runde);
    expect(runde.ausklingt).toBe(false);
    runde.nimmEreignisse();
    const ereignisse: Ereignis['art'][] = [];
    while (!runde.vorbei) {
      runde.schritt(SCHRITT);
      ereignisse.push(...arten(runde));
    }
    expect(runde.spielart).toBe('schnappen');
    expect(ereignisse).not.toContain('wechsel');
  });

  test('mit genau der Restzeit wird noch gewechselt', () => {
    const runde = beginntMit('schnappen');
    runde.zeit = regeln.rundeMs - C.keinWechselUnterMs;
    gut(runde);
    bisWechsel(runde);
    expect(runde.spielart).not.toBe('schnappen');
  });

  test('kurz vor Schluss legt Tragen weiter nach', () => {
    const runde = beginntMit('tragen');
    runde.zeit = regeln.rundeMs - C.keinWechselUnterMs + 1;
    liefere(runde);
    liefere(runde);
    expect((runde.griff as Tragen).stuecke).toHaveLength(tragenDaten.stuecke);
  });

  test('laufen Lärm, Serie, Punkte und Schwierigkeit weiter', () => {
    const runde = beginntMit('schnappen');
    runde.klirre(DANEBEN);
    runde.klirre(DANEBEN);
    runde.gelungen(DANEBEN, 500, 1);
    runde.gelungen(DANEBEN, 500, 1);
    const { punkte, serie, schwierigkeit } = runde;
    bisWechsel(runde);
    expect(runde).toMatchObject({ laerm: 2, punkte, serie, schwierigkeit });
    sageAus(runde);
    runde.klirre(DANEBEN);
    expect(arten(runde)).toEqual(['klirr', 'licht_an']);
  });

  test('nicht, solange das Licht an ist, danach gleich', () => {
    const runde = beginntMit('schnappen');
    // Kurz bevor die Zeit für das Schnappen um ist, wird es laut.
    for (let ms = 0; ms < C.hoechstensMs - 500; ms += SCHRITT) runde.schritt(SCHRITT);
    for (let i = 0; i < regeln.laerm.grenze; i++) runde.klirre(DANEBEN);
    runde.nimmEreignisse();
    while (runde.licht > 0) {
      runde.schritt(SCHRITT);
      expect(runde.spielart).toBe('schnappen');
    }
    expect(arten(runde)).toEqual(['licht_aus']);
    runde.schritt(SCHRITT);
    expect(arten(runde)).toEqual(['wechsel']);
  });

  test('kostet ein angefangenes Stück nichts', () => {
    const runde = beginntMit('tragen');
    const { x, y } = (runde.griff as Tragen).stuecke[0];
    runde.druecke({ x, y });
    while (runde.spielart === 'tragen') runde.schritt(SCHRITT);
    sageAus(runde);
    runde.lasse(DANEBEN);
    expect(runde).toMatchObject({ geklirrt: 0, entwischt: 0, laerm: 0 });
  });

  test('bei einer Spielart allein gibt es keinen', () => {
    for (const art of ARTEN) {
      const hand = new Testhand(art, GEUEBT, 2).spiele();
      expect(hand.zaehle('wechsel')).toBe(0);
      expect(hand.runde.ansageMs).toBe(0);
    }
  });
});

describe('die Noten', () => {
  test.each(ARTEN)('mit nur %s stimmen sie mit der Einzelrunde überein', (art) => {
    const { tempoMs, ruhe } = WERTE[art].note;
    const mitte = { ms: (tempoMs.flott + tempoMs.ueben) / 2, ruhe: (ruhe.flott + ruhe.ueben) / 2 };
    const faelle = [
      [tempoMs.flott, ruhe.flott, 0],
      [tempoMs.ueben, ruhe.ueben, 3],
      [mitte.ms, mitte.ruhe, 1],
      [tempoMs.flott - 1, ruhe.ueben - 0.01, 0],
    ];
    for (const [ms, hand, fehl] of faelle) {
      const beide = [new Runde(art, wuerfel(1)), beginntMit(art)];
      for (const runde of beide) {
        for (let i = 0; i < 3; i++) runde.gelungen(DANEBEN, ms, hand);
        for (let i = 0; i < fehl; i++) runde.verpasst(DANEBEN);
      }
      const [allein, coup] = beide.map(werteAus);
      expect(coup.noten).toEqual(allein.noten);
      expect(coup.note).toBe(allein.note);
    }
  });

  test.each(ARTEN)('%s: genau an den Schwellen ist es flott oder noch zu üben', (art) => {
    const { tempoMs, ruhe } = WERTE[art].note;
    const note = (ms: number, hand: number): unknown => {
      const runde = new Runde(art, wuerfel(1));
      runde.gelungen(DANEBEN, ms, hand);
      return werteAus(runde).noten;
    };
    expect(note(tempoMs.flott, ruhe.flott)).toMatchObject({ tempo: 'flott', ruhe: 'flott' });
    expect(note(tempoMs.ueben, ruhe.ueben)).toMatchObject({ tempo: 'ueben', ruhe: 'ueben' });
    expect(note(tempoMs.flott + 1, ruhe.flott - 0.001)).toMatchObject({ tempo: 'gehtso', ruhe: 'gehtso' });
  });

  test('im Coup zählt jedes Stück an seiner eigenen Spielart', () => {
    const runde = beginntMit('schnappen');
    const hole = (): void => {
      const { tempoMs, ruhe } = WERTE[runde.spielart].note;
      runde.gelungen(DANEBEN, tempoMs.flott, ruhe.flott);
    };
    hole();
    hole();
    bisWechsel(runde);
    sageAus(runde);
    hole();
    expect(new Set(runde.geholt).size).toBe(2);
    expect(werteAus(runde).noten).toMatchObject({ tempo: 'flott', ruhe: 'flott' });
  });
});

/** Was jemand aus einer Spielart macht, sobald sie dran ist */
type Tat = (runde: Runde) => void;

const gut: Tat = (runde) => {
  const { tempoMs, ruhe } = WERTE[runde.spielart].note;
  for (let i = 0; i < zuHolen(runde.spielart); i++) runde.gelungen(DANEBEN, tempoMs.flott, ruhe.flott);
};
const mies: Tat = (runde) => {
  runde.verpasst(DANEBEN);
  runde.verpasst(DANEBEN);
  gut(runde);
};
const nichts: Tat = () => {};

/** Ein Coup, bis jede Spielart einmal dran war und die nächste angesagt ist. */
function einmalDurch(tat: (art: Griffart) => Tat, saat = 4): Runde {
  const runde = new Runde('coup', wuerfel(saat));
  for (let i = 0; i < ARTEN.length; i++) {
    sageAus(runde);
    const { spielart } = runde;
    tat(spielart)(runde);
    while (runde.spielart === spielart && !runde.vorbei) runde.schritt(SCHRITT);
  }
  return runde;
}

describe('ÜB NOCH', () => {
  test.each(ARTEN)('nennt %s, wenn dort gar nichts geworden ist', (art) => {
    expect(werteAus(einmalDurch((a) => (a === art ? nichts : gut))).ueben).toBe(art);
  });

  test.each(ARTEN)('nennt %s, wenn dort viel danebengeht', (art) => {
    expect(werteAus(einmalDurch((a) => (a === art ? mies : gut))).ueben).toBe(art);
  });

  test('schweigt, wenn nichts auffällt: alles gut oder alles gleich schlecht', () => {
    expect(werteAus(einmalDurch(() => gut)).ueben).toBeUndefined();
    expect(werteAus(einmalDurch(() => mies)).ueben).toBeUndefined();
    expect(werteAus(einmalDurch(() => nichts)).ueben).toBeUndefined();
  });

  test.each([
    ['ein Klirren', (runde: Runde) => runde.klirre(DANEBEN)],
    ['gar nichts', nichts],
  ])('schweigt, wenn eine Spielart zu kurz dran war, um etwas zu sagen: %s', (_, tat) => {
    const runde = new Runde('coup', wuerfel(4));
    // Fünf Spielarten gehen gut, bei der sechsten ist nach einer Sekunde Schluss.
    for (let i = 0; i < ARTEN.length - 1; i++) {
      sageAus(runde);
      const { spielart } = runde;
      gut(runde);
      while (runde.spielart === spielart) runde.schritt(SCHRITT);
    }
    sageAus(runde);
    for (let ms = 0; ms < 1000; ms += SCHRITT) runde.schritt(SCHRITT);
    tat(runde);
    expect(werteAus(runde).ueben).toBeUndefined();
  });

  test('gibt es nur im Coup', () => {
    const runde = new Runde('knacken', wuerfel(1));
    runde.verpasst(DANEBEN);
    runde.verpasst(DANEBEN);
    expect(werteAus(runde).ueben).toBeUndefined();
  });
});

test('im Coup zählt für den Spruch nur das Fiepen als Lärm, das auch ein Fehlversuch war', () => {
  const ergebnis = { ...werteAus(new Runde('coup', wuerfel(1))), stuecke: 2, gefiept: 3, quote: 0.4 };
  expect(lobart(ergebnis, false)).toBe('gemuetlich');
  expect(lobart({ ...ergebnis, vergeigt: 3 }, false)).toBe('laut');
});
