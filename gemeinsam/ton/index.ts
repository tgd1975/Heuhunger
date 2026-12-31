import { schiefklang, stabklang } from './klangstab';
import { GEDAEMPFT, kenntStueck } from './Musikspieler';
import { KLANGSTAEBE } from './partitur';
import { pfiffklang, type Pfiff } from './pfiff';
import { Tonanlage, type Wunsch } from './Tonanlage';
import type { Klang, Zusaetze } from './typen';

export { ergaenzeGeraeusche } from './Geraeuschspieler';
export { ergaenzeMusik, type Musikdaten } from './Musikspieler';
export type { Pfiff } from './pfiff';
export type { Klang, Zusaetze } from './typen';

let anlage: Tonanlage | undefined;
let stueck: Wunsch | undefined;
let haengen = KLANGSTAEBE.length;
let daempfung: number | undefined;
let istAn = (): boolean => true;

/** Jedes Spiel sagt am Anfang, woran man erkennt, ob der Ton eingeschaltet ist. */
export function richteTonEin(abfrage: () => boolean): void {
  istAn = abfrage;
}

/** Browser erlauben Ton erst nach der ersten Eingabe, deshalb entsteht die Anlage dort. */
export function weckeTon(): void {
  if (!anlage) {
    anlage = new Tonanlage();
    anlage.musik.haenge(haengen);
    if (daempfung !== undefined) anlage.musik.daempfe(true, daempfung);
    aktualisiereTon();
  }
  anlage.weiter();
}

/** Nach jeder Änderung des Tonschalters aufrufen. */
export function aktualisiereTon(): void {
  anlage?.stelleEin(istAn(), stueck);
}

/**
 * Vor weckeTon() wird das Stück nur vorgemerkt. Läuft es schon, läuft es einfach weiter,
 * mit anderen Zusätzen an derselben Stelle.
 */
export function starteMusik(name: string, zusaetze: Zusaetze = {}): void {
  if (!kenntStueck(name)) return;
  stueck = { name, zusaetze };
  aktualisiereTon();
}

export function stoppeMusik(): void {
  stueck = undefined;
  aktualisiereTon();
}

/** Wie viele Klangstäbe in der Uhr hängen (0 bis 8): Nur die klingen in der Musik mit. */
export function stimmeKlangstaebe(anzahl: number): void {
  haengen = anzahl;
  anlage?.musik.haenge(anzahl);
}

/** Leiser, solange gepfiffen wird: auf ein Viertel oder auf `auf` (0 = still), und wieder zurück. */
export function daempfeMusik(an: boolean, auf = GEDAEMPFT): void {
  daempfung = an ? auf : undefined;
  anlage?.musik.daempfe(an, auf);
}

/**
 * Hält die Musik zwischen Melodie und Antwort der Klangstäbe an. Die Antwort kommt sofort und sagt,
 * nach wie vielen Sekunden es so weit ist (0, wenn nichts läuft oder der Ton aus ist). Weiter geht es
 * von dort mit starteMusik(name, { ab: 'halt' }).
 */
export function haltMusikVorAntwort(): Promise<number> {
  stueck = undefined;
  return Promise.resolve(anlage?.musik.halteVorAntwort() ?? 0);
}

/** Ein Klangstab, 0 = tiefes C bis 7 = hohes C. */
export function stabton(nr: number, dauer?: number): void {
  if (nr >= 0 && nr < KLANGSTAEBE.length) spieleSofort(`stab${nr}`, stabklang(nr, dauer));
}

export function schieferTon(): void {
  spieleSofort('schief', schiefklang());
}

/** Ohne Sperre gegen Stapeln: Schnelles Pfeifen verschluckt nichts. */
function spieleSofort(name: string, klang: Klang): void {
  hoerbar()?.geraeusche.spieleRezept(name, { ...klang, abstand: 0 });
}

function hoerbar(): Tonanlage | undefined {
  return istAn() && !document.hidden ? anlage : undefined;
}

/** Name = Ereignis der Welt. Was in daten/geraeusche.json fehlt, bleibt still. */
export function geraeusch(name: string): void {
  hoerbar()?.geraeusche.spiele(name);
}

/** Teilt sich den Namen mit dem Ereignis "pfiff", damit nicht beides zugleich ertönt. */
export function pfeife(p: Pfiff): void {
  hoerbar()?.geraeusche.spieleRezept('pfiff', pfiffklang(p));
}

/** Ein Biss ins Heu. */
export function knabbere(): void {
  geraeusch('knabbern');
}

export function klick(): void {
  geraeusch('klick');
}
