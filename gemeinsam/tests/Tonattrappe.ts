/**
 * Ein nachgebauter AudioContext für Tests ohne Browser: Er spielt nichts, merkt sich aber jede Quelle
 * mit Zeit und Tonhöhe und kann ausrechnen, wie laut sie durch alle Regler hindurch ankommt.
 */

type Art = 'setzen' | 'linear' | 'exponentiell' | 'ziel';
interface Ereignis {
  art: Art;
  wert: number;
  zeit: number;
  tau?: number;
}

export class Regelwert {
  private ereignisse: Ereignis[] = [];

  constructor(public value: number) {}

  setValueAtTime(wert: number, zeit: number): void {
    this.merke({ art: 'setzen', wert, zeit });
  }

  linearRampToValueAtTime(wert: number, zeit: number): void {
    this.merke({ art: 'linear', wert, zeit });
  }

  exponentialRampToValueAtTime(wert: number, zeit: number): void {
    // Der Browser wirft hier, also auch die Attrappe.
    if (!(wert > 0)) throw new RangeError(`exponentiell geht nicht auf ${wert}`);
    this.merke({ art: 'exponentiell', wert, zeit });
  }

  setTargetAtTime(wert: number, zeit: number, tau: number): void {
    this.merke({ art: 'ziel', wert, zeit, tau });
  }

  cancelScheduledValues(ab: number): void {
    this.ereignisse = this.ereignisse.filter((e) => e.zeit < ab);
  }

  /** Der Wert zum Zeitpunkt t, gerechnet wie im Browser. */
  bei(t: number): number {
    let wert = this.value;
    let zeit = 0;
    let zieht: Ereignis | undefined;
    const gezogen = (bis: number): number =>
      zieht ? zieht.wert + (wert - zieht.wert) * Math.exp(-(bis - zieht.zeit) / zieht.tau!) : wert;
    for (const e of this.ereignisse) {
      if (e.art === 'linear' || e.art === 'exponentiell') {
        if (t < e.zeit) {
          const von = gezogen(zeit);
          return t <= zeit ? von : von + ((e.wert - von) * (t - zeit)) / (e.zeit - zeit);
        }
      } else if (t < e.zeit) break;
      wert = e.art === 'ziel' ? gezogen(e.zeit) : e.wert;
      zieht = e.art === 'ziel' ? e : undefined;
      zeit = e.zeit;
    }
    return gezogen(t);
  }

  private merke(e: Ereignis): void {
    if (!Number.isFinite(e.wert) || !(e.zeit >= 0)) throw new RangeError(`ungültig: ${e.wert} bei ${e.zeit}`);
    this.ereignisse.push(e);
    this.ereignisse.sort((a, b) => a.zeit - b.zeit);
  }
}

export class Knoten {
  ziel: Knoten | undefined;
  gain?: Regelwert;

  connect<T>(ziel: T): T {
    this.ziel = ziel as unknown as Knoten;
    return ziel;
  }
}

export class Quelle extends Knoten {
  beginn = Number.NaN;
  ende = Number.NaN;
  type = '';
  buffer: unknown;
  loop = false;
  readonly frequency = new Regelwert(440);
  readonly detune = new Regelwert(0);
  readonly context: Attrappe;

  constructor(context: Attrappe) {
    super();
    this.context = context;
  }

  start(t: number): void {
    this.beginn = t;
  }

  stop(t: number): void {
    this.ende = t;
  }

  setPeriodicWave(): void {
    this.type = 'puls';
  }

  /** Alle Regler auf dem Weg, von der Quelle weg. */
  get regler(): Regelwert[] {
    const regler: Regelwert[] = [];
    for (let k: Knoten | undefined = this.ziel; k; k = k.ziel) if (k.gain) regler.push(k.gain);
    return regler;
  }

  /** Lautstärke aller Regler auf dem Weg, kurz nach dem Anschlag. 0 = nicht zu hören. */
  get pegel(): number {
    return this.regler.reduce((pegel, r) => pegel * r.bei(this.beginn + 0.005), 1);
  }

  /** Tonhöhe am Anfang; Rauschen hat keine (0). */
  get hoehe(): number {
    return this.buffer ? 0 : this.frequency.bei(this.beginn);
  }
}

export class Attrappe {
  currentTime = 0;
  readonly sampleRate = 100;
  readonly destination = new Knoten();
  readonly quellen: Quelle[] = [];

  createGain(): Knoten {
    return Object.assign(new Knoten(), { gain: new Regelwert(1) });
  }

  createOscillator(): Quelle {
    const quelle = new Quelle(this);
    this.quellen.push(quelle);
    return quelle;
  }

  createBufferSource(): Quelle {
    return this.createOscillator();
  }

  createDynamicsCompressor(): Knoten {
    const werte = ['threshold', 'knee', 'ratio', 'attack', 'release'].map((n) => [n, new Regelwert(0)]);
    return Object.assign(new Knoten(), Object.fromEntries(werte));
  }

  createBiquadFilter(): Knoten {
    return Object.assign(new Knoten(), { type: '', frequency: new Regelwert(350), Q: new Regelwert(1) });
  }

  createBuffer(_: number, laenge: number): { getChannelData(): Float32Array } {
    const werte = new Float32Array(laenge);
    return { getChannelData: () => werte };
  }

  createPeriodicWave(): object {
    return {};
  }

  /** Damit die Attrappe überall passt, wo ein echter Kontext verlangt ist. */
  get echt(): BaseAudioContext {
    return this as unknown as BaseAudioContext;
  }

  /** Alles Hörbare (ohne die Zitter-Oszillatoren), nach Zeit sortiert. */
  get hoerbar(): Quelle[] {
    return this.quellen
      .filter((q) => !((q.ziel?.ziel as unknown) instanceof Regelwert) && q.pegel > 1e-4)
      .sort((a, b) => a.beginn - b.beginn || a.hoehe - b.hoehe);
  }
}
