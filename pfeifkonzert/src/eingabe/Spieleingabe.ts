import type { Eingabe } from '../welt/typen';

export type Geraet = 'tastatur' | 'touch' | 'gamepad';

/** Die Taste mit dem Ton darauf, von C bis H */
const BUCHSTABEN = ['c', 'd', 'e', 'f', 'g', 'a', 'h'];
/** Mit gehaltener Schultertaste: Steuerkreuz ist C D E F, die vier Knöpfe sind G A H C. */
const PAD_TOENE: Record<number, number> = { 14: 0, 12: 1, 15: 2, 13: 3, 2: 4, 3: 5, 1: 6, 0: 7 };
const SCHULTERN = [4, 5, 6, 7];
const STICK = 0.5;

/**
 * Sammelt, was auf Tastatur und Gamepad gedrückt wird. Jeder Druck wird zu genau einer Eingabe und je Schritt
 * der Welt geht eine hinaus: So verschluckt auch schnelles Tippen nichts.
 */
export class Spieleingabe {
  geraet: Geraet = window.matchMedia('(pointer: coarse)').matches ? 'touch' : 'tastatur';
  /** Schultertaste gehalten: Die Klangstäbe zeigen, was man drücken muss. */
  schulter = false;
  private schlange: Eingabe[] = [];
  private readonly pfeile = new Set<string>();
  private pad = new Set<string>();
  private stick: -1 | 0 | 1 = 0;
  private pause = false;
  private readonly ab = new AbortController();

  constructor() {
    const horche = { signal: this.ab.signal };
    window.addEventListener('keydown', (e) => this.druecke(e), horche);
    window.addEventListener('keyup', (e) => this.pfeile.delete(e.code), horche);
    window.addEventListener('blur', () => this.pfeile.clear(), horche);
  }

  ende(): void {
    this.ab.abort();
  }

  /** Alles Alte weg, etwa nach der Pause */
  leere(): void {
    this.schlange = [];
    this.pfeile.clear();
    this.pause = false;
  }

  gib(e: Eingabe): void {
    this.schlange.push(e);
  }

  nimmPause(): boolean {
    const p = this.pause;
    this.pause = false;
    return p;
  }

  /** Die Eingabe für den nächsten Schritt */
  naechste(): Eingabe {
    const e = this.schlange.shift() ?? {};
    const tasten = (this.pfeile.has('ArrowRight') ? 1 : 0) - (this.pfeile.has('ArrowLeft') ? 1 : 0);
    const gehe = (tasten || this.stick) as -1 | 0 | 1;
    return gehe ? { ...e, gehe } : e;
  }

  /** `heftOffen` entscheidet, ob Esc das Heft schließt oder Pause macht. */
  heftOffen = false;

  private druecke(ev: KeyboardEvent): void {
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const taste = ev.key.toLowerCase();
    const ziffer = /^(Digit|Numpad)([1-8])$/.exec(ev.code);
    const ton = ziffer ? Number(ziffer[2]) - 1 : BUCHSTABEN.indexOf(taste);
    const pfeil = ev.code.startsWith('Arrow');
    let e: Eingabe | undefined;
    if (ton >= 0) e = { ton };
    else if (taste === 'k') e = { buchstabe: 'K' };
    else if (ev.code === 'ArrowUp') e = { naechstesZiel: -1 };
    else if (ev.code === 'ArrowDown') e = { naechstesZiel: 1 };
    else if (ev.code === 'Space') e = { stupsen: true };
    else if (ev.code === 'Backspace') e = { zurueck: true };
    else if (ev.code === 'Enter' || ev.code === 'NumpadEnter') e = { heft: true };
    else if (ev.code !== 'Escape' && taste !== 'p' && !pfeil) return;
    ev.preventDefault();
    this.geraet = 'tastatur';
    if (pfeil && (ev.code === 'ArrowLeft' || ev.code === 'ArrowRight')) this.pfeile.add(ev.code);
    if (ev.repeat) return;
    // Im offenen Heft blättern auch die Pfeile zur Seite, gegangen wird dort nicht.
    if (pfeil && this.heftOffen && this.pfeile.has(ev.code)) e = { blaettern: ev.code === 'ArrowLeft' ? -1 : 1 };
    if (ev.code === 'Escape' && this.heftOffen) e = { heft: true };
    else if (ev.code === 'Escape' || taste === 'p') this.pause = true;
    if (e) this.gib(e);
  }

  /** Einmal je Bild das Gamepad fragen */
  lies(): void {
    const jetzt = new Set<string>();
    let schulter = false;
    let stick: -1 | 0 | 1 = 0;
    const pads = [...(navigator.getGamepads?.() ?? [])].filter((p) => p?.connected);
    for (const pad of pads) {
      if (!pad) continue;
      const unten = (nr: number) => !!pad.buttons[nr]?.pressed;
      const hier = SCHULTERN.some(unten);
      schulter ||= hier;
      for (let nr = 0; nr < pad.buttons.length; nr++) if (unten(nr)) jetzt.add(`${nr}`);
      const [x = 0, y = 0] = pad.axes;
      // Mit Schultertaste bleibt die Figur stehen.
      if (hier) continue;
      if (x < -STICK || unten(14)) stick = -1;
      else if (x > STICK || unten(15)) stick = 1;
      if (stick) jetzt.add(stick < 0 ? 'links' : 'rechts');
      if (y < -STICK) jetzt.add('oben');
      if (y > STICK) jetzt.add('unten');
    }
    for (const knopf of jetzt) {
      if (this.pad.has(knopf)) continue;
      this.geraet = 'gamepad';
      this.padDruck(knopf, schulter);
    }
    if (stick) this.geraet = 'gamepad';
    this.pad = jetzt;
    this.schulter = schulter;
    this.stick = stick;
  }

  private padDruck(knopf: string, schulter: boolean): void {
    if (knopf === '9') {
      this.pause = true;
      return;
    }
    if (schulter) {
      const ton = PAD_TOENE[Number(knopf)];
      if (ton !== undefined) this.gib({ ton });
      return;
    }
    if (knopf === '0') this.gib({ stupsen: true });
    else if (knopf === '1') this.gib({ zurueck: true });
    else if (knopf === '3') this.gib({ heft: true });
    else if (knopf === 'oben' || knopf === '12') this.gib({ naechstesZiel: -1 });
    else if (knopf === 'unten' || knopf === '13') this.gib({ naechstesZiel: 1 });
    else if (this.heftOffen && (knopf === 'links' || knopf === 'rechts')) this.gib({ blaettern: knopf === 'links' ? -1 : 1 });
  }
}
