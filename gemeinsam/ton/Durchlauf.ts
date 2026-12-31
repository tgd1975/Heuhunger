import { KLANGSTAEBE, type Einsatz, type Partitur } from './partitur';

const EINBLENDEN = 0.08;
/** So weit vor einem Ton muss ein Regler zugehen, damit nichts mehr durchrutscht. */
const KNAPP = 0.005;

interface Klangwege {
  /** alle Klangstäbe gemeinsam */
  alle: GainNode;
  /** jeder für sich: offen, wenn er in der Uhr hängt */
  einzeln: GainNode[];
  schlagwerk: GainNode;
}

/** Ein laufendes Stück mit eigenem Regler, damit es sich unabhängig ausblenden lässt. */
export class Durchlauf {
  private readonly regler: GainNode;
  /** nur bei Stücken mit Klangstäben */
  private readonly wege: Klangwege | undefined;
  private naechster = 0;
  private readonly einmal: boolean;
  /** Ab diesem Zeitpunkt kommt nichts mehr. */
  private ende = Infinity;
  /** Zeitpunkt, an dem die aktuelle Runde begonnen hat */
  private beginn: number;

  constructor(
    private readonly kontext: BaseAudioContext,
    ziel: AudioNode,
    private readonly partitur: Partitur,
    start: number,
    {
      ab = 0,
      einmal = false,
      laut = 1,
      haengen = KLANGSTAEBE.length,
    }: { ab?: number; einmal?: boolean; laut?: number; haengen?: number } = {},
  ) {
    const { einsaetze, dauer } = partitur;
    const versatz = ab % dauer;
    this.beginn = start - versatz;
    this.einmal = einmal;
    while (this.naechster < einsaetze.length && einsaetze[this.naechster].zeit < versatz - 1e-6) this.naechster++;
    if (this.naechster === einsaetze.length) this.wickle();

    this.regler = kontext.createGain();
    this.regler.gain.setValueAtTime(0, start);
    this.regler.gain.linearRampToValueAtTime(laut, start + EINBLENDEN);
    this.regler.connect(ziel);

    if (einsaetze.some((e) => e.stab !== undefined)) {
      const alle = this.weg(this.regler);
      const einzeln = KLANGSTAEBE.map(() => this.weg(alle));
      this.wege = { alle, einzeln, schlagwerk: this.weg(this.regler) };
      this.haenge(haengen);
    }
  }

  /** Reiht alle Einsätze bis zum Zeitpunkt `bis` ein und beginnt am Ende nahtlos von vorne. */
  plane(bis: number): void {
    const { einsaetze } = this.partitur;
    if (einsaetze.length === 0) return;
    this.holeAuf();
    while (this.naechster < einsaetze.length) {
      const einsatz = einsaetze[this.naechster];
      const t = this.beginn + einsatz.zeit;
      if (t >= bis || t >= this.ende) return;
      einsatz.spiele(this.kontext, this.wegFuer(einsatz), t);
      this.naechster++;
      if (this.naechster === einsaetze.length) this.wickle();
    }
  }

  /** Nur die ersten `anzahl` Klangstäbe sind zu hören, auch was schon eingereiht ist. */
  haenge(anzahl: number): void {
    this.wege?.einzeln.forEach((weg, i) => weg.gain.setValueAtTime(i < anzahl ? 1 : 0, this.kontext.currentTime));
  }

  /** Wo im Stück der Zeitpunkt t liegt, in Sekunden ab Beginn. */
  stelle(t: number): number {
    const { dauer } = this.partitur;
    return (((t - this.beginn) % dauer) + dauer) % dauer;
  }

  /**
   * Schweigt ab `antwort`: Die Klangstäbe kommen nicht mehr dran, das Schlagwerk hört bei `schlagEnde`
   * auf, alles andere spielt bis `ende` fertig.
   */
  halte(antwort: number, schlagEnde: number, ende: number): void {
    const jetzt = this.kontext.currentTime;
    this.ende = ende;
    this.wege?.alle.gain.setValueAtTime(0, Math.max(jetzt, antwort - KNAPP));
    this.wege?.schlagwerk.gain.setValueAtTime(0, Math.max(jetzt, schlagEnde - KNAPP));
    this.regler.gain.setValueAtTime(0, ende);
  }

  /** Erster Zeitpunkt ab `frueh`, der in irgendeiner Runde an der Stelle `stelle` liegt. */
  naechstes(stelle: number, frueh: number): number {
    const { dauer } = this.partitur;
    return this.beginn + stelle + Math.ceil((frueh - this.beginn - stelle) / dauer) * dauer;
  }

  blendeAus(dauer: number): void {
    const { gain } = this.regler;
    const jetzt = this.kontext.currentTime;
    gain.cancelScheduledValues(jetzt);
    gain.setTargetAtTime(0, jetzt, dauer / 5);
  }

  private weg(ziel: AudioNode): GainNode {
    const weg = this.kontext.createGain();
    weg.connect(ziel);
    return weg;
  }

  private wegFuer(einsatz: Einsatz): AudioNode {
    if (!this.wege) return this.regler;
    if (einsatz.stab !== undefined) return this.wege.einzeln[einsatz.stab];
    return einsatz.schlag ? this.wege.schlagwerk : this.regler;
  }

  /** Am Ende der Runde: von vorne, außer es war nur eine bestellt. */
  private wickle(): void {
    if (this.einmal) return;
    this.naechster = 0;
    this.beginn += this.partitur.dauer;
  }

  /** Hat der Rechner gestockt, verschiebt sich das Stück, statt alles Versäumte auf einmal zu spielen. */
  private holeAuf(): void {
    if (this.naechster >= this.partitur.einsaetze.length) return;
    const verspaetung = this.kontext.currentTime - (this.beginn + this.partitur.einsaetze[this.naechster].zeit);
    if (verspaetung > 0) this.beginn += verspaetung;
  }
}
