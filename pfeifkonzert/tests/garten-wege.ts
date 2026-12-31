import type { Stand } from '../src/welt/stand';
import { Testspieler } from './Testspieler';

/** Die Wege durch Garten und Treffen, über dieselben Eingaben wie ein Mensch */

/** Vom Spalt an: zum Vogelhaus, wo die Krähen Eintritt verlangen */
export function zumVogelhaus(s: Testspieler): void {
  s.geh(120);
  s.geh(120);
}

export function machPlatz(s: Testspieler): void {
  s.waehle('kraehen');
  s.pfeife('finster');
}

/** Dem Spatzen zuhören, sich selbst leicht machen, und gleich wieder hinausgeworfen werden */
export function ersterFlug(s: Testspieler): void {
  s.lerne('leicht');
  s.waehle('selbst');
  s.pfeife('leicht');
}

export function ziehen(s: Testspieler): void {
  s.geh(96);
  s.waehle('selbst');
  s.pfeife('leicht');
  s.pfeife('schwer');
}

export function zumLachen(s: Testspieler): void {
  s.waehle('spatzen');
  s.pfeife('hell');
}

/** Am Eiszapfen vorbei, durch den Spalt, zur Uhr */
export function mitDemGZurUhr(s: Testspieler): void {
  s.geh(300);
  s.geh(430);
  s.geh(430);
  s.stupse('spalt');
  s.stupse('uhr');
}

export function brownieGarten(s: Testspieler): void {
  zumVogelhaus(s);
  machPlatz(s);
  ersterFlug(s);
  ziehen(s);
  zumLachen(s);
  mitDemGZurUhr(s);
}

export function brownieKapitel1(s: Testspieler): void {
  s.bisZumHeft();
  s.brownieBisZumGarten();
  brownieGarten(s);
}

export function muffinBisKapitel2(s: Testspieler): void {
  s.bisZumHeft();
  s.muffinKapitel1();
}

export function lerneHart(s: Testspieler): void {
  s.lerne('hart');
}

export function frierFlocken(s: Testspieler): void {
  // Der Spatz kassiert unterwegs.
  s.geh(300);
  s.waehle('flocken');
  s.pfeife('hart');
}

export function hinauf(s: Testspieler): void {
  s.geh(356);
  s.geh(356);
}

export function eisWeich(s: Testspieler): void {
  s.waehle('eiszapfen');
  s.pfeife('weich');
}

export function holH(s: Testspieler): void {
  s.geh(150);
  s.stupse('stab-h');
}

export function mitDemHZurUhr(s: Testspieler): void {
  s.stupse('spalt');
  s.stupse('uhr');
}

export function muffinGarten(s: Testspieler): void {
  s.stupse('spalt');
  lerneHart(s);
  frierFlocken(s);
  hinauf(s);
  eisWeich(s);
  holH(s);
  mitDemHZurUhr(s);
}

/** Ein Spieler, der mit diesem Stand weitermacht, so wie nach dem Neuladen */
export function mit(wer: 'muffin' | 'brownie', stand: Stand, aendern: (stand: Stand) => void = () => {}): Testspieler {
  const kopie = structuredClone(stand);
  aendern(kopie);
  const s = new Testspieler(wer, kopie.saat, kopie);
  s.fertig();
  return s;
}
