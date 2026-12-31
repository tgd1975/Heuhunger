import { afterEach, expect, test, vi } from 'vitest';
import haus from '../daten/musik.json';
import { fassung, antworten } from '../ton/fassung';
import { ergaenzeMusik, Musikspieler } from '../ton/Musikspieler';
import { liesStimme } from '../ton/noten';
import { KLANGSTAEBE, lesePartitur } from '../ton/partitur';
import type { Stueck } from '../ton/typen';
import { Attrappe, Knoten } from './Tonattrappe';

/** Zwei Takte zu vier Vierteln, 60 Viertel je Minute: Ein Sechzehntel dauert eine Viertelsekunde. */
const PROBE: Stueck = {
  tempo: 60,
  takt: 16,
  akkorde: ['C', 'C'],
  instrumente: { melodie: 'floete', begleitung: 'zupf', bass: 'bass', klangstaebe: 'glocke' },
  melodie: ['C4:16', 'D4:16'],
  begleitung: ['-:16', '-:16'],
  bass: ['-:16', '-:16'],
  klangstaebe: ['C5:2 D5:2 E5:2 F5:2 G5:2 A5:2 B5:2 C6:2', '-:16'],
  schlagwerk: ['-:16', '-:16'],
};
ergaenzeMusik({ stuecke: { probe: PROBE } });

function aufbau() {
  const kontext = new Attrappe();
  const ziel = new Knoten();
  const spieler = new Musikspieler(kontext.echt, ziel as unknown as AudioNode);
  /** Lässt die Zeit wie im Spiel laufen. */
  const bis = (ende: number): void => {
    while (kontext.currentTime < ende) {
      kontext.currentTime = Math.min(ende, kontext.currentTime + 0.04);
      spieler.plane();
    }
  };
  const toene = () => kontext.hoerbar.map((q) => Math.round(q.hoehe));
  return { kontext, spieler, bis, toene };
}

const HOEHEN = [523, 587, 659, 698, 784, 880, 988, 1047];
const staebe = (toene: number[]) => toene.filter((h) => HOEHEN.includes(h));

test('die vorhandenen Stücke haben weder Klangstäbe noch eigene Wege, jede Note ist ein Einsatz', () => {
  for (const [name, stueck] of Object.entries(haus.stuecke) as [string, Stueck][]) {
    const partitur = lesePartitur(stueck, haus);
    const noten = [stueck.melodie, stueck.begleitung, stueck.bass, stueck.schlagwerk].flatMap(liesStimme);
    expect(partitur.einsaetze.length, name).toBe(noten.length);
    expect(partitur.einsaetze.filter((e) => e.stab !== undefined), name).toEqual([]);
    expect(partitur.dauer, name).toBeCloseTo((stueck.melodie.length * stueck.takt * 60) / stueck.tempo / 4);
    expect(fassung(stueck, {}), name).toEqual(stueck);
  }
});

test('ein vorhandenes Stück läuft ungedämpft und startet nicht neu, wenn man es noch einmal verlangt', () => {
  const { kontext, spieler, bis } = aufbau();
  spieler.starte('kueche');
  bis(2);
  const vorher = kontext.quellen.length;
  spieler.starte('kueche');
  expect(kontext.quellen.length).toBe(vorher);
  // Von hinten: der Dämpfer, dann der Regler des Stücks. Beide stehen nach dem Einblenden auf 1.
  for (const q of kontext.hoerbar.filter((q) => q.beginn > 0.2)) {
    expect(q.regler.slice(-2).map((r) => r.bei(q.beginn))).toEqual([1, 1]);
  }
});

test('mit n Klangstäben klingen genau die ersten n Töne', () => {
  for (let n = 0; n <= KLANGSTAEBE.length; n++) {
    const { spieler, bis, toene } = aufbau();
    spieler.haenge(n);
    spieler.starte('probe', { einmal: true });
    bis(9);
    expect(staebe(toene()), `${n} Stäbe`).toEqual(HOEHEN.slice(0, n));
  }
});

test('neue Klangstäbe greifen mitten im Stück, auch bei schon eingereihten Tönen, ohne neu zu beginnen', () => {
  const { kontext, spieler, bis, toene } = aufbau();
  spieler.haenge(2);
  spieler.starte('probe', { einmal: true });
  // E5 beginnt bei 1,03 s und ist bei 0,9 s schon eingereiht.
  bis(0.9);
  const anzahl = kontext.quellen.length;
  spieler.haenge(3);
  expect(kontext.quellen.length).toBe(anzahl);
  bis(9);
  expect(staebe(toene())).toEqual(HOEHEN.slice(0, 3));
});

test('gedämpft wird auf ein Viertel, auch was schon eingereiht ist, und wieder zurück', () => {
  const { kontext, spieler, bis } = aufbau();
  spieler.starte('probe');
  bis(3.9);
  const zweite = () => kontext.quellen.find((q) => Math.round(q.hoehe) === 294)!;
  const laut = zweite().pegel;
  spieler.daempfe(true);
  bis(5);
  expect(zweite().pegel / laut).toBeLessThan(0.35);
  const daempfer = zweite().regler.at(-1)!;
  expect(daempfer.bei(5)).toBeCloseTo(0.25, 2);
  spieler.daempfe(false);
  expect(daempfer.bei(5.5)).toBeCloseTo(1, 2);
  spieler.daempfe(true, 0);
  expect(daempfer.bei(6.5)).toBeCloseTo(0, 2);
});

test('ohne, tempo, bis und einmal', () => {
  const { spieler, bis, toene, kontext } = aufbau();
  spieler.starte('probe', { tempo: 120, ohne: ['klangstaebe'], einmal: true });
  bis(10);
  expect(toene()).toEqual([262, 294]);
  expect(kontext.hoerbar[1].beginn - kontext.hoerbar[0].beginn).toBeCloseTo(2);

  const b = aufbau();
  b.spieler.starte('probe', { bis: 1, ohne: ['klangstaebe'] });
  b.bis(9);
  expect(b.toene()).toEqual([262, 262, 262]);
});

test('ab steigt mitten im Stück ein, laut regelt die Lautstärke', () => {
  const { kontext, spieler, bis, toene } = aufbau();
  spieler.starte('probe', { ab: 16, einmal: true, laut: 0.35 });
  bis(3);
  expect(toene()).toEqual([294]);
  expect(kontext.hoerbar[0].beginn).toBeCloseTo(0.03);
  expect(kontext.hoerbar[0].regler.at(-2)!.bei(1)).toBeCloseTo(0.35);
});

test('mit anderen Zusätzen geht dasselbe Stück an derselben Stelle weiter', () => {
  const { kontext, spieler, bis } = aufbau();
  spieler.starte('probe');
  bis(5.03);
  spieler.starte('probe', { ohne: ['klangstaebe'] });
  bis(8.5);
  // 5 s sind 20 Sechzehntel: Der zweite Ton läuft schon, als Nächstes kommt wieder der erste, nach 3 s.
  const neu = kontext.hoerbar.filter((q) => q.beginn > 5.05);
  expect(neu.map((q) => Math.round(q.hoehe))).toEqual([262]);
  expect(neu[0].beginn).toBeCloseTo(8.03, 1);
});

test('eine Antwort beginnt nach mindestens einem Takt ohne Klangstäbe', () => {
  expect(antworten(PROBE)).toEqual([0]);
  expect(antworten({ ...PROBE, klangstaebe: ['-:12 C5:4', 'D5:4 -:12', '-:12 E5:4'] })).toEqual([12, 44]);
});

test('ein Stück ohne Klangstäbe hört beim Anhalten sofort auf', () => {
  const { spieler, bis } = aufbau();
  expect(spieler.halteVorAntwort()).toBe(0);
  spieler.starte('kueche');
  bis(1);
  expect(spieler.halteVorAntwort()).toBe(0);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

test('über den Eingang: vorgemerkt wird auch vor der ersten Eingabe, Stabtöne gehen an der Musik vorbei', async () => {
  let kontext!: Attrappe;
  vi.stubGlobal(
    'AudioContext',
    class extends Attrappe {
      state = 'running';
      constructor() {
        super();
        kontext = this;
      }
    },
  );
  vi.stubGlobal('window', { setInterval: () => 0, addEventListener: () => {} });
  vi.stubGlobal('document', { hidden: false, addEventListener: () => {} });
  vi.resetModules();
  const ton = await import('../ton');
  ton.ergaenzeMusik({ stuecke: { probe: PROBE } });
  ton.ergaenzeGeraeusche({ probeklang: { laut: 0.5, schichten: [{ form: 'sine', laut: 1, dauer: 0.1, tonhoehe: [100] }] } });

  await expect(ton.haltMusikVorAntwort()).resolves.toBe(0);
  ton.stimmeKlangstaebe(1);
  ton.daempfeMusik(true);
  ton.starteMusik('probe', { einmal: true });
  ton.weckeTon();
  const toene = () => kontext.hoerbar.map((q) => Math.round(q.hoehe));
  expect(toene()).toContain(523);

  ton.stabton(0);
  ton.stabton(0);
  ton.stabton(7, 1);
  ton.stabton(8);
  ton.schieferTon();
  ton.geraeusch('probeklang');
  expect(toene().filter((h) => h === 1047)).toHaveLength(1 + 2);
  expect(toene()).toEqual(expect.arrayContaining([1047, 2093, 370, 392, 100]));
  // Die beiden gleichen Töne hintereinander kommen beide an.
  expect(kontext.hoerbar.filter((q) => Math.round(q.hoehe) === 1047)).toHaveLength(3);

  const sekunden = await ton.haltMusikVorAntwort();
  expect(sekunden).toBeGreaterThan(0);
  const vorher = kontext.quellen.length;
  ton.aktualisiereTon();
  expect(kontext.quellen.length).toBe(vorher);
});
