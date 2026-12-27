import knoepfe from '../../daten/knoepfe.json';
import type { Wer } from '../welt/typen';
import { maleKnopf, maleKopfknopf } from './pixelbild';
import type { Quelle, Taste } from './Quelle';

export type Feld = 'spiel' | 'menue' | 'keins';
interface Knopfdaten {
  id: string;
  tasten: string[];
  bild: string;
  text?: string;
  gruppe: string;
}
interface Knopf {
  tasten: Taste[];
  element: HTMLElement;
  bild: HTMLCanvasElement;
}

/** Finger dürfen ein Stück neben den Knopf rutschen (CSS-Pixel). */
const SPIEL = 10;

/** Knöpfe als DOM-Elemente über oder unter dem Spiel. Mehrere Finger, auch rutschend von ◀ zu ▶. */
export class Beruehrung implements Quelle {
  readonly geraet = 'touch';
  readonly gehalten = new Set<Taste>();
  private frisch: Taste[] = [];
  private readonly finger = new Map<number, Knopf | undefined>();
  private readonly huelle = document.createElement('div');
  private readonly felder = new Map<Feld, Map<string, Knopf>>();
  private feld: Feld = 'keins';

  constructor() {
    this.huelle.id = 'knoepfe';
    document.body.append(this.huelle);
    this.felder.set('spiel', this.baue('spiel', knoepfe.spiel));
    this.felder.set('menue', this.baue('menue', knoepfe.menue));
    this.huelle.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.setze(e.pointerId, this.treffer(e));
    });
    this.huelle.addEventListener('pointermove', (e) => this.finger.has(e.pointerId) && this.setze(e.pointerId, this.treffer(e)));
    for (const art of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
      window.addEventListener(art, (e) => this.hebe(e.pointerId));
    }
    window.addEventListener('blur', () => [...this.finger.keys()].forEach((f) => this.hebe(f)));
    this.huelle.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  zeige(feld: Feld): void {
    if (feld === this.feld) return;
    this.feld = feld;
    this.huelle.dataset.feld = feld;
    [...this.finger.keys()].forEach((f) => this.hebe(f));
  }

  /**
   * Passt die Knöpfe an die gespielte Figur an. Wechseln und Rufen gibt es nur, wenn beide da sind;
   * `folgt` sagt, ob die andere gerade nachläuft.
   */
  zeigeFigur(wer: Wer, zuZweit: boolean, folgt: boolean): void {
    const feld = this.felder.get('spiel')!;
    const { koerper, sinn, wechsel, ruf } = knoepfe;
    maleKnopf(feld.get('koerper')!.bild, koerper[wer].bild, koerper[wer].text);
    maleKnopf(feld.get('sinn')!.bild, sinn[wer].bild, sinn[wer].text);
    maleKopfknopf(feld.get('wechsel')!.bild, wechsel[wer].kopf, wechsel[wer].text);
    maleKnopf(feld.get('pfiff')!.bild, 'note', folgt ? ruf.haelt : ruf.ruft);
    for (const id of ['wechsel', 'pfiff']) feld.get(id)!.element.classList.toggle('weg', !zuZweit);
  }

  aktualisiere(): void {
    // Die Ereignisse kommen von selbst.
  }

  nimmFrische(): Taste[] {
    const liste = this.frisch;
    this.frisch = [];
    return liste;
  }

  private baue(feld: Feld, daten: Knopfdaten[]): Map<string, Knopf> {
    const rahmen = document.createElement('div');
    rahmen.className = `feld ${feld}`;
    this.huelle.append(rahmen);
    const gruppen = new Map<string, HTMLElement>();
    const liste = new Map<string, Knopf>();
    for (const d of daten) {
      let gruppe = gruppen.get(d.gruppe);
      if (!gruppe) {
        gruppe = document.createElement('div');
        gruppe.className = `gruppe ${d.gruppe}`;
        gruppen.set(d.gruppe, gruppe);
        rahmen.append(gruppe);
      }
      const element = document.createElement('div');
      element.className = `knopf ${d.id}`;
      const bild = document.createElement('canvas');
      maleKnopf(bild, d.bild, d.text);
      element.append(bild);
      gruppe.append(element);
      liste.set(d.id, { tasten: d.tasten as Taste[], element, bild });
    }
    return liste;
  }

  private treffer(e: PointerEvent): Knopf | undefined {
    let naechster: Knopf | undefined;
    let weite = Infinity;
    for (const k of this.felder.get(this.feld)?.values() ?? []) {
      const r = k.element.getBoundingClientRect();
      const dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right);
      const dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom);
      const abstand = Math.hypot(dx, dy);
      if (r.width > 0 && abstand <= SPIEL && abstand < weite) {
        naechster = k;
        weite = abstand;
      }
    }
    return naechster;
  }

  private setze(finger: number, knopf: Knopf | undefined): void {
    const vorher = this.finger.get(finger);
    this.finger.set(finger, knopf);
    if (knopf && knopf !== vorher) this.frisch.push(...knopf.tasten);
    this.rechneNeu();
  }

  private hebe(finger: number): void {
    if (this.finger.delete(finger)) this.rechneNeu();
  }

  private rechneNeu(): void {
    this.gehalten.clear();
    const gedrueckt = new Set([...this.finger.values()]);
    for (const feld of this.felder.values()) {
      for (const k of feld.values()) {
        k.element.classList.toggle('gedrueckt', gedrueckt.has(k));
        if (gedrueckt.has(k)) k.tasten.forEach((t) => this.gehalten.add(t));
      }
    }
  }
}
