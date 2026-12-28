import './knoepfe.css';
import { maleKnopf } from './pixelbild';
import { Quelle, type Taste } from './Quelle';

export type Seite = 'links' | 'rechts';
export const SEITEN: Seite[] = ['links', 'rechts'];
/** Finger dürfen ein Stück neben den Knopf rutschen (CSS-Pixel). */
const SPIEL = 12;

export interface Knopfdaten {
  id: string;
  taste: string;
  bild: string;
  text?: string;
  gruppe?: string;
}

/** Inhalt von daten/knoepfe.json */
export interface Knopfplan {
  allein: Knopfdaten[];
  zuzweit: Knopfdaten[];
  pause: Knopfdaten;
  bilder: Record<string, string[]>;
}

interface Knopf {
  taste: Taste;
  element: HTMLElement;
  quelle: Knopfquelle;
}

class Knopfquelle extends Quelle {
  constructor() {
    super('touch');
  }

  druecke(t: Taste): void {
    this.frisch.push(t);
  }
}

/** Knöpfe als DOM-Elemente neben oder unter dem Bild. Mehrere Finger, auch rutschend von ◀ zu ▶. */
export class Beruehrung {
  /** Allein am Gerät */
  readonly allein = new Knopfquelle();
  /** Zu zweit am Tablet */
  readonly haelften: Record<Seite, Knopfquelle> = { links: new Knopfquelle(), rechts: new Knopfquelle() };
  private readonly huelle = document.createElement('div');
  private readonly knoepfe: Knopf[] = [];
  private readonly finger = new Map<number, Knopf | undefined>();

  constructor(private readonly plan: Knopfplan) {
    this.huelle.id = 'knoepfe';
    document.body.append(this.huelle);
    const allein = this.feld('allein');
    for (const g of ['laufen', 'tun']) this.gruppe(allein, g, plan.allein.filter((k) => k.gruppe === g), this.allein);
    const paar = this.feld('zuzweit');
    for (const seite of SEITEN) this.gruppe(paar, `paar ${seite}`, plan.zuzweit, this.haelften[seite]);
    this.gruppe(this.huelle, 'pause', [plan.pause], this.allein);
    this.lausche();
  }

  /** Knöpfe für so viele Personen, 0 blendet alles aus. */
  zeigeFuer(anzahl: number): void {
    this.huelle.dataset.feld = ['keins', 'allein', 'zuzweit'][anzahl];
    [...this.finger.keys()].forEach((f) => this.hebe(f));
  }

  /** Nimmt einen Knopf weg, den eine Figur nicht braucht. Platz 0 sitzt allein oder links, Platz 1 rechts. */
  blendeAus(id: string, platz: number, weg: boolean): void {
    const felder = platz ? ['.paar.rechts'] : ['.allein', '.paar.links'];
    for (const f of felder) this.huelle.querySelector(`${f} .${id}`)?.classList.toggle('weg', weg);
  }

  private feld(name: string): HTMLElement {
    const feld = document.createElement('div');
    feld.className = `feld ${name}`;
    this.huelle.append(feld);
    return feld;
  }

  private gruppe(feld: HTMLElement, name: string, daten: Knopfdaten[], quelle: Knopfquelle): void {
    const gruppe = document.createElement('div');
    gruppe.className = `gruppe ${name}`;
    feld.append(gruppe);
    for (const d of daten) {
      const element = document.createElement('div');
      element.className = `knopf ${d.id}`;
      const bild = document.createElement('canvas');
      maleKnopf(bild, this.plan.bilder[d.bild], d.text);
      element.append(bild);
      gruppe.append(element);
      this.knoepfe.push({ taste: d.taste, element, quelle });
    }
  }

  private lausche(): void {
    this.huelle.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.setze(e.pointerId, this.treffer(e));
    });
    this.huelle.addEventListener('pointermove', (e) => this.finger.has(e.pointerId) && this.setze(e.pointerId, this.treffer(e)));
    for (const art of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) window.addEventListener(art, (e) => this.hebe(e.pointerId));
    window.addEventListener('blur', () => [...this.finger.keys()].forEach((f) => this.hebe(f)));
    this.huelle.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  private treffer(e: PointerEvent): Knopf | undefined {
    let naechster: Knopf | undefined;
    let weite = SPIEL;
    for (const k of this.knoepfe) {
      const r = k.element.getBoundingClientRect();
      if (!r.width) continue;
      const abstand = Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom));
      if (abstand > weite || (abstand === weite && naechster)) continue;
      naechster = k;
      weite = abstand;
    }
    return naechster;
  }

  private setze(finger: number, knopf: Knopf | undefined): void {
    if (knopf && knopf !== this.finger.get(finger)) knopf.quelle.druecke(knopf.taste);
    this.finger.set(finger, knopf);
    this.rechneNeu();
  }

  private hebe(finger: number): void {
    if (this.finger.delete(finger)) this.rechneNeu();
  }

  private rechneNeu(): void {
    for (const q of [this.allein, ...Object.values(this.haelften)]) q.gehalten.clear();
    const gedrueckt = new Set(this.finger.values());
    for (const k of this.knoepfe) {
      k.element.classList.toggle('gedrueckt', gedrueckt.has(k));
      if (gedrueckt.has(k)) k.quelle.gehalten.add(k.taste);
    }
  }
}
