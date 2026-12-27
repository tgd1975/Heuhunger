import { Geraeuschspieler } from './Geraeuschspieler';
import { Mischpult } from './Mischpult';
import { Musikspieler } from './Musikspieler';

const TAKTGEBER_MS = 40;

/** Alles, was im laufenden Spiel klingt: Kontext, Mischpult, Geräusche, Musik und der Taktgeber dazu. */
export class Tonanlage {
  readonly geraeusche: Geraeuschspieler;
  private readonly kontext = new AudioContext();
  private readonly mischpult = new Mischpult(this.kontext);
  private readonly musik: Musikspieler;

  constructor() {
    this.geraeusche = new Geraeuschspieler(this.kontext, this.mischpult.geraeusche);
    this.musik = new Musikspieler(this.kontext, this.mischpult.musik);
    window.setInterval(() => this.musik.plane(), TAKTGEBER_MS);
    document.addEventListener('visibilitychange', () => this.weiter());
    // Manche Handys halten den Ton nach einem Anruf an und geben ihn erst bei der nächsten Eingabe frei.
    for (const eingabe of ['pointerdown', 'keydown']) window.addEventListener(eingabe, () => this.weiter());
  }

  /** Läuft weiter oder hält an, je nachdem, ob das Spiel zu sehen ist. */
  weiter(): void {
    if (document.hidden) void this.kontext.suspend();
    else if (this.kontext.state !== 'running') void this.kontext.resume();
  }

  /** Stellt den gewünschten Zustand her; ohne Stück oder ohne Ton schweigt die Musik. */
  stelleEin(an: boolean, stueck: string | undefined): void {
    this.mischpult.schalte(an);
    if (an && stueck) this.musik.starte(stueck);
    else this.musik.stoppe();
  }
}
