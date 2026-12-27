import type { Partitur } from './partitur';

const EINBLENDEN = 0.08;

/** Ein laufendes Stück mit eigenem Regler, damit es sich unabhängig ausblenden lässt. */
export class Durchlauf {
  private readonly regler: GainNode;
  private naechster = 0;

  constructor(
    private readonly kontext: BaseAudioContext,
    ziel: AudioNode,
    private readonly partitur: Partitur,
    /** Zeitpunkt, an dem die aktuelle Runde begonnen hat */
    private beginn: number,
  ) {
    this.regler = kontext.createGain();
    this.regler.gain.setValueAtTime(0, beginn);
    this.regler.gain.linearRampToValueAtTime(1, beginn + EINBLENDEN);
    this.regler.connect(ziel);
  }

  /** Reiht alle Einsätze bis zum Zeitpunkt `bis` ein und beginnt am Ende nahtlos von vorne. */
  plane(bis: number): void {
    const { einsaetze, dauer } = this.partitur;
    this.holeAuf();
    while (this.beginn + einsaetze[this.naechster].zeit < bis) {
      const einsatz = einsaetze[this.naechster];
      einsatz.spiele(this.kontext, this.regler, this.beginn + einsatz.zeit);
      this.naechster++;
      if (this.naechster === einsaetze.length) {
        this.naechster = 0;
        this.beginn += dauer;
      }
    }
  }

  blendeAus(dauer: number): void {
    const { gain } = this.regler;
    const jetzt = this.kontext.currentTime;
    gain.cancelScheduledValues(jetzt);
    gain.setTargetAtTime(0, jetzt, dauer / 5);
  }

  /** Hat der Rechner gestockt, verschiebt sich das Stück, statt alles Versäumte auf einmal zu spielen. */
  private holeAuf(): void {
    const verspaetung = this.kontext.currentTime - (this.beginn + this.partitur.einsaetze[this.naechster].zeit);
    if (verspaetung > 0) this.beginn += verspaetung;
  }
}
