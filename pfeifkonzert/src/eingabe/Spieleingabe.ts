import BELEGUNG from '../../daten/belegung.json';
import type { Eingabe } from '../welt/typen';

export type Geraet = 'tastatur' | 'touch' | 'gamepad';

type Aktion = 'links' | 'rechts' | 'ziel-zurueck' | 'ziel-weiter' | 'stupsen' | 'zurueck' | 'heft' | 'pause';

const { tastatur: TASTATUR, gamepad: PAD } = BELEGUNG.spiel;
const TASTEN = TASTATUR.tasten as Record<string, Aktion | undefined>;
const ZEICHEN = TASTATUR.zeichen as Record<string, Aktion | undefined>;
const ZIFFERN = TASTATUR.ziffern as Record<string, number | undefined>;
const KNOEPFE = PAD.knoepfe as Record<string, Aktion | undefined>;
const PAD_TOENE = PAD.toene as Record<string, number | undefined>;

/**
 * Sammelt, was auf Tastatur und Gamepad gedrückt wird. Jeder Druck wird zu genau einer Eingabe und je Schritt
 * der Welt geht eine hinaus: So verschluckt auch schnelles Tippen nichts.
 */
export class Spieleingabe {
  geraet: Geraet = window.matchMedia('(pointer: coarse)').matches ? 'touch' : 'tastatur';
  /** Schultertaste gehalten: Die Klangstäbe zeigen, was man drücken muss. */
  schulter = false;
  private schlange: Eingabe[] = [];
  /** Gehaltene Pfeiltasten und wohin sie führen */
  private readonly pfeile = new Map<string, 'links' | 'rechts'>();
  private pad = new Set<string>();
  private stick: -1 | 0 | 1 = 0;
  private pause = false;
  private readonly ab = new AbortController();

  constructor() {
    const horche = { signal: this.ab.signal };
    window.addEventListener('keydown', (e) => this.druecke(e), horche);
    window.addEventListener('keyup', (e) => this.pfeile.delete(e.code), horche);
    window.addEventListener('blur', () => this.pfeile.clear(), horche);
    // Was am Gamepad noch vom Menü her gedrückt ist, zählt hier nicht noch einmal.
    this.lies();
    this.leere();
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
    const gehalten = new Set(this.pfeile.values());
    const tasten = (gehalten.has('rechts') ? 1 : 0) - (gehalten.has('links') ? 1 : 0);
    const gehe = (tasten || this.stick) as -1 | 0 | 1;
    return gehe ? { ...e, gehe } : e;
  }

  /** `heftOffen` entscheidet, ob Esc das Heft schließt oder Pause macht. */
  heftOffen = false;

  private druecke(ev: KeyboardEvent): void {
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    // Töne gehen nach der Beschriftung der Taste, alles andere nach ihrem Platz.
    const zeichen = ev.key.toLowerCase();
    const ton = ZIFFERN[ev.code] ?? TASTATUR.toene.indexOf(zeichen);
    const aktion = TASTEN[ev.code] ?? ZEICHEN[zeichen];
    let e: Eingabe | undefined;
    if (ton >= 0) e = { ton };
    else if (TASTATUR.buchstaben.includes(zeichen)) e = { buchstabe: zeichen.toUpperCase() };
    else if (!aktion) return;
    else e = eingabeZu(aktion);
    ev.preventDefault();
    this.geraet = 'tastatur';
    const seite = aktion === 'links' || aktion === 'rechts' ? aktion : undefined;
    if (seite) this.pfeile.set(ev.code, seite);
    if (ev.repeat) return;
    // Im offenen Heft blättern auch die Pfeile zur Seite, gegangen wird dort nicht.
    if (seite && this.heftOffen) e = { blaettern: seite === 'links' ? -1 : 1 };
    if (aktion === 'pause') {
      if (ev.code === 'Escape' && this.heftOffen) e = { heft: true };
      else this.pause = true;
    }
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
      const hier = PAD.schultern.some(unten);
      schulter ||= hier;
      for (let nr = 0; nr < pad.buttons.length; nr++) if (unten(nr)) jetzt.add(`${nr}`);
      const [x = 0, y = 0] = pad.axes;
      // Mit Schultertaste bleibt die Figur stehen.
      if (hier) continue;
      const kreuz = (was: Aktion) => Object.entries(KNOEPFE).some(([nr, a]) => a === was && unten(Number(nr)));
      if (x < -PAD.stick || kreuz('links')) stick = -1;
      else if (x > PAD.stick || kreuz('rechts')) stick = 1;
      if (stick) jetzt.add(stick < 0 ? 'seite-links' : 'seite-rechts');
      if (y < -PAD.stick) jetzt.add('stick-hinauf');
      if (y > PAD.stick) jetzt.add('stick-hinunter');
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
    const aktion = KNOEPFE[knopf];
    if (aktion === 'pause') this.pause = true;
    else if (schulter) {
      const ton = PAD_TOENE[knopf];
      if (ton !== undefined) this.gib({ ton });
    } else if (knopf === 'stick-hinauf') this.gib({ naechstesZiel: -1 });
    else if (knopf === 'stick-hinunter') this.gib({ naechstesZiel: 1 });
    else if (knopf === 'seite-links' || knopf === 'seite-rechts') {
      if (this.heftOffen) this.gib({ blaettern: knopf === 'seite-links' ? -1 : 1 });
    } else if (aktion) {
      const e = eingabeZu(aktion);
      if (e) this.gib(e);
    }
  }
}

/** Was ein einzelner Druck an die Welt gibt. Gehen und Pause laufen anders. */
function eingabeZu(aktion: Aktion): Eingabe | undefined {
  if (aktion === 'ziel-zurueck') return { naechstesZiel: -1 };
  if (aktion === 'ziel-weiter') return { naechstesZiel: 1 };
  if (aktion === 'stupsen') return { stupsen: true };
  if (aktion === 'zurueck') return { zurueck: true };
  if (aktion === 'heft') return { heft: true };
  return undefined;
}
