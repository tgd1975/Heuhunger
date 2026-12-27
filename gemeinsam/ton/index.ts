import { kenntStueck } from './Musikspieler';
import { pfiffklang, type Pfiff } from './pfiff';
import { Tonanlage } from './Tonanlage';

export type { Pfiff } from './pfiff';

let anlage: Tonanlage | undefined;
let stueck: string | undefined;
let istAn = (): boolean => true;

/** Jedes Spiel sagt am Anfang, woran man erkennt, ob der Ton eingeschaltet ist. */
export function richteTonEin(abfrage: () => boolean): void {
  istAn = abfrage;
}

/** Browser erlauben Ton erst nach der ersten Eingabe, deshalb entsteht die Anlage dort. */
export function weckeTon(): void {
  if (!anlage) {
    anlage = new Tonanlage();
    aktualisiereTon();
  }
  anlage.weiter();
}

/** Nach jeder Änderung des Tonschalters aufrufen. */
export function aktualisiereTon(): void {
  anlage?.stelleEin(istAn(), stueck);
}

/** Vor weckeTon() wird das Stück nur vorgemerkt. Läuft es schon, läuft es einfach weiter. */
export function starteMusik(name: string): void {
  if (!kenntStueck(name)) return;
  stueck = name;
  aktualisiereTon();
}

export function stoppeMusik(): void {
  stueck = undefined;
  aktualisiereTon();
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
