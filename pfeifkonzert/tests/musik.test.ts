import { expect, test } from 'vitest';
import { Attrappe, Knoten, type Quelle } from '../../gemeinsam/tests/Tonattrappe';
import gemeinsame from '../../gemeinsam/daten/geraeusche.json';
import haus from '../../gemeinsam/daten/musik.json';
import { antworten, fassung } from '../../gemeinsam/ton/fassung';
import { spieleKlang } from '../../gemeinsam/ton/klang';
import { ergaenzeMusik, Musikspieler } from '../../gemeinsam/ton/Musikspieler';
import { frequenz, liesStimme } from '../../gemeinsam/ton/noten';
import { KLANGSTAEBE, lesePartitur } from '../../gemeinsam/ton/partitur';
import type { Klang, Stueck, Zusaetze } from '../../gemeinsam/ton/typen';
import geraeusche from '../daten/geraeusche.json';
import musik from '../daten/musik.json';

ergaenzeMusik(musik);

const stuecke: Record<string, Stueck> = musik.stuecke;
const wann: Record<string, Zusaetze & { stueck: string }> = musik.wann;
const instrumente: Record<string, unknown> = { ...haus.instrumente, ...musik.instrumente };
const schlagwerk: Record<string, unknown> = { ...haus.schlagwerk, ...musik.schlagwerk };
const STIMMEN = ['melodie', 'begleitung', 'bass', 'klangstaebe', 'schlagwerk'] as const;

const taktlaenge = (takt: string): number => takt.split(' ').reduce((summe, n) => summe + Number(n.split(':')[1]), 0);

/** Prüft, was beim Schreiben von Noten schiefgehen kann. */
function pruefe(stueck: Stueck, name: string): void {
  for (const stimme of STIMMEN) {
    const takte = stueck[stimme];
    if (!takte) continue;
    expect(takte.length, `${name}/${stimme}`).toBe(stueck.akkorde.length);
    takte.forEach((takt, i) => expect(taktlaenge(takt), `${name}/${stimme} Takt ${i + 1}`).toBe(stueck.takt));
    if (stimme === 'schlagwerk') {
      for (const n of liesStimme(takte)) expect(schlagwerk, `${name}: ${n.name}`).toHaveProperty(n.name);
    } else {
      expect(instrumente, `${name}/${stimme}`).toHaveProperty(stueck.instrumente[stimme]!);
      for (const n of liesStimme(takte)) expect(frequenz(n.name)).toBeGreaterThan(0);
    }
  }
}

test('neun Stücke, in jeder Stimme stimmen Taktzahl, Taktlängen und Töne', () => {
  expect(Object.keys(stuecke)).toHaveLength(9);
  for (const [name, stueck] of Object.entries(stuecke)) pruefe(stueck, name);
});

test('die Klangstäbe spielen nur C5 bis C6', () => {
  for (const [name, stueck] of Object.entries(stuecke)) {
    for (const n of liesStimme(stueck.klangstaebe ?? []).filter((n) => !Number.isNaN(n.laenge))) {
      expect(KLANGSTAEBE, name).toContain(n.name);
    }
  }
});

test('unter wann steht nur, was es gibt, und jede Fassung hat richtige Takte', () => {
  for (const [ort, eintrag] of Object.entries(wann)) {
    const stueck = stuecke[eintrag.stueck];
    expect(stueck, ort).toBeDefined();
    for (const stimme of eintrag.ohne ?? []) expect(STIMMEN, ort).toContain(stimme);
    if (eintrag.bis) expect(eintrag.bis, ort).toBeLessThanOrEqual(stueck.akkorde.length);
    if (eintrag.schlagwerk) expect(eintrag.schlagwerk, ort).toHaveLength(stueck.akkorde.length);
    const neu = fassung(stueck, eintrag);
    pruefe({ ...neu, akkorde: neu.akkorde.slice(0, eintrag.bis) }, ort);
    expect(lesePartitur(neu, { instrumente, schlagwerk } as never).einsaetze.length, ort).toBeGreaterThan(0);
  }
});

function aufbau() {
  const kontext = new Attrappe();
  const spieler = new Musikspieler(kontext.echt, new Knoten() as unknown as AudioNode);
  const bis = (ende: number): void => {
    while (kontext.currentTime < ende) {
      kontext.currentTime = Math.min(ende, kontext.currentTime + 0.1);
      spieler.plane();
    }
  };
  const starte = (ort: string): void => spieler.starte(wann[ort].stueck, wann[ort]);
  return { kontext, spieler, bis, starte };
}

// Die vierte Stimme und das Schlagwerk laufen über zwei Regler mehr als die anderen.
const istStab = (q: Quelle): boolean => q.regler.length === 5 && q.hoehe > 0;
const istSchlag = (q: Quelle): boolean => q.hoehe === 0;
const rund = (q: Quelle): number => Math.round(q.hoehe);
const WALZER = stuecke.donauwalzer;
const ANLAUF = 0.03;

test('mit n Klangstäben klingen im Walzer genau die ersten n Töne', () => {
  const alle = liesStimme(WALZER.klangstaebe!);
  for (let n = 0; n <= 8; n++) {
    const { kontext, spieler, bis, starte } = aufbau();
    spieler.haenge(n);
    starte('titel');
    bis((33 * 12 * 60) / WALZER.tempo / 4);
    const gehoert = kontext.hoerbar.filter(istStab);
    const erwartet = alle.filter((note) => KLANGSTAEBE.indexOf(note.name) < n);
    expect(gehoert.map(rund), `${n} Stäbe`).toEqual(erwartet.map((note) => Math.round(frequenz(note.name))));
  }
});

test('in der Küche läuft der Walzer mit den ersten sechs Bögen im Kreis', () => {
  const neu = fassung(WALZER, wann['kueche-anfang']);
  expect(neu.melodie).toEqual(WALZER.melodie.slice(0, 24));
  expect(antworten(neu)).toEqual([32, 80, 128, 176, 224, 272]);
});

test('vor der Antwort anhalten geht zu jeder Zeit, dauert höchstens fünf Sekunden und nimmt das Ticken mit', () => {
  const s16 = 60 / WALZER.tempo / 4;
  const runde = 24 * 12 * s16;
  // Zwei Runden lang immer wieder, dazu haarscharf um eine Antwort herum (die siebente Stelle).
  const um = ANLAUF + 80 * s16;
  const zeiten = [0, um - 0.3, um - 0.26, um - 0.2, um - 0.06, um - 0.04, um, um + 0.02];
  for (let t = 0.17; t < 2 * runde; t += 0.41) zeiten.push(t);

  for (const zeit of zeiten) {
    const { kontext, spieler, bis, starte } = aufbau();
    starte('kueche-anfang');
    bis(zeit);
    const sekunden = spieler.halteVorAntwort();
    const halt = zeit + sekunden;
    bis(halt + 8);

    expect(sekunden, `bei ${zeit}`).toBeGreaterThan(0);
    expect(sekunden, `bei ${zeit}`).toBeLessThanOrEqual(5);
    const stelle = Math.round((halt - ANLAUF) / s16) % 288;
    expect([32, 80, 128, 176, 224, 272], `bei ${zeit}`).toContain(stelle);
    const taktanfang = halt - 8 * s16;
    const gehoert = kontext.hoerbar;
    const spaeter = (ab: number, q: Quelle): boolean => q.beginn > ab - 0.001;
    // Keine Antwort mehr, nach dem ersten Schlag kein Ticken mehr, nach dem Takt gar nichts.
    expect(gehoert.filter((q) => istStab(q) && spaeter(halt, q)), `bei ${zeit}`).toEqual([]);
    expect(gehoert.filter((q) => istSchlag(q) && spaeter(Math.max(taktanfang + 4 * s16, zeit), q)), `bei ${zeit}`).toEqual([]);
    expect(gehoert.filter((q) => spaeter(taktanfang + 12 * s16, q)), `bei ${zeit}`).toEqual([]);
    // Das „daa“ davor ist noch da.
    expect(gehoert.some((q) => !istStab(q) && !istSchlag(q) && Math.abs(q.beginn - taktanfang) < 0.001), `bei ${zeit}`).toBe(true);
    // Und bis dorthin hat alles geantwortet, was zu antworten hatte.
    const noten = liesStimme(fassung(WALZER, wann['kueche-anfang']).klangstaebe!);
    const stellen = Math.round((halt - ANLAUF) / s16);
    const faellig = [0, 1, 2, 3].flatMap((r) => noten.map((n) => r * 288 + n.start)).filter((n) => n < stellen);
    expect(gehoert.filter(istStab).length, `bei ${zeit}`).toBe(faellig.length);
  }
});

test('am Schluss setzt der Walzer mit genau der Antwort wieder ein, vor der er stehen geblieben ist, sehr leise', () => {
  for (const zeit of [1, 6, 11, 16, 20, 25]) {
    const { kontext, spieler, bis, starte } = aufbau();
    starte('kueche-anfang');
    bis(zeit);
    const stelle = Math.round((zeit + spieler.halteVorAntwort() - ANLAUF) / (60 / WALZER.tempo / 4)) % 288;
    bis(40);
    starte('schluss');
    bis(41);
    const neu = kontext.hoerbar.filter((q) => q.beginn > 40);
    const erste = liesStimme(WALZER.klangstaebe!).find((n) => n.start === stelle)!;
    const stab = neu.find(istStab)!;
    expect(stab.beginn, `bei ${zeit}`).toBeCloseTo(40 + ANLAUF);
    expect(rund(stab), `bei ${zeit}`).toBe(Math.round(frequenz(erste.name)));
    expect(neu.some(istSchlag)).toBe(true);
    expect(stab.regler.at(-2)!.bei(40.5)).toBeCloseTo(0.35);
  }
});

test('ohne angehalten zu haben, beginnt der Schluss vor der ersten Antwort', () => {
  const { kontext, bis, starte } = aufbau();
  starte('schluss');
  bis(1);
  expect(rund(kontext.hoerbar.find(istStab)!)).toBe(Math.round(frequenz('G5')));
});

test('im Finstern hört man im Keller nur den Bass', () => {
  for (const wer of ['muffin', 'brownie']) {
    const { kontext, bis, starte } = aufbau();
    starte(`keller-${wer}-finster`);
    bis(40);
    const bass = new Set(liesStimme(stuecke.paukenschlag.bass).map((n) => Math.round(frequenz(n.name))));
    expect(kontext.hoerbar.length).toBeGreaterThan(20);
    for (const q of kontext.hoerbar) expect(bass, wer).toContain(rund(q));
  }
});

test('das Wiegenlied geht erst nach dem Einschlafen zu Ende und dann nicht noch einmal', () => {
  for (const wer of ['muffin', 'brownie']) {
    const { kontext, bis, starte } = aufbau();
    starte(`dachboden-${wer}-schlaeft`);
    bis(60);
    const anzahl = kontext.quellen.length;
    bis(90);
    expect(kontext.quellen.length).toBe(anzahl);
    starte(`dachboden-${wer}-schlaeft`);
    expect(kontext.quellen.length).toBe(anzahl);
  }
});

const NOETIG = [
  'heft-auf', 'heft-zu', 'blaettern', 'stupsen', 'klopfen', 'lade-auf', 'tuer-auf', 'tuer-zu', 'licht-an', 'licht-aus',
  'papier', 'schneesturm', 'schweben', 'plumps-schnee', 'kraechzen', 'tschilpen', 'kichern', 'schnarchen', 'stempel',
  'trappeln', 'klatschen', 'eis-klirrt', 'gatsch', 'netz-auf', 'faden-laut', 'faden-leise', 'schirme-auf', 'gong',
  'gong-leise', 'tropfen', 'kuehlschrank', 'tick',
];

test('alle Geräusche sind da, keines ersetzt ein gemeinsames, und jedes ist kurz', () => {
  const rezepte: Record<string, Klang> = geraeusche;
  expect(Object.keys(rezepte).sort()).toEqual([...NOETIG].sort());
  for (const [name, klang] of Object.entries(rezepte)) {
    expect(gemeinsame, name).not.toHaveProperty(name);
    const kontext = new Attrappe();
    spieleKlang(kontext.echt, new Knoten() as unknown as AudioNode, klang, 0);
    expect(Math.max(...kontext.quellen.map((q) => q.ende)), name).toBeLessThan(2.6);
    expect(klang.laut, name).toBeLessThanOrEqual(0.7);
  }
});
