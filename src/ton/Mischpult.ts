const PEGEL = { geraeusche: 1.1, musik: 0.07 };
/** Der Kompressor hebt leise Stellen von sich aus an; das nimmt dieser Wert wieder zurück. */
const AUSGLEICH = 0.7;
const MUSIK_HOEHEN = 5200;
const UMSCHALTEN = 0.02;

/** Geräusche und Musik getrennt geregelt, dahinter ein sanfter Begrenzer. */
export class Mischpult {
  readonly geraeusche: GainNode;
  readonly musik: GainNode;
  private readonly haupt: GainNode;

  constructor(private readonly kontext: BaseAudioContext) {
    const begrenzer = kontext.createDynamicsCompressor();
    begrenzer.threshold.value = -12;
    begrenzer.knee.value = 8;
    begrenzer.ratio.value = 12;
    begrenzer.attack.value = 0.002;
    begrenzer.release.value = 0.15;

    this.haupt = this.regler(1);
    this.haupt.connect(begrenzer).connect(this.regler(AUSGLEICH)).connect(kontext.destination);

    this.geraeusche = this.regler(PEGEL.geraeusche);
    this.geraeusche.connect(this.haupt);

    const weich = kontext.createBiquadFilter();
    weich.type = 'lowpass';
    weich.frequency.value = MUSIK_HOEHEN;
    this.musik = this.regler(PEGEL.musik);
    this.musik.connect(weich).connect(this.haupt);
  }

  schalte(an: boolean): void {
    this.haupt.gain.setTargetAtTime(an ? 1 : 0, this.kontext.currentTime, UMSCHALTEN);
  }

  private regler(wert: number): GainNode {
    const regler = this.kontext.createGain();
    regler.gain.value = wert;
    return regler;
  }
}
