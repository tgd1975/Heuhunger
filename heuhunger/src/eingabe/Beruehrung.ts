import knoepfe from '../../daten/knoepfe.json';
import type { Wer } from '../welt/typen';
import { maleKnopf, maleKopfknopf } from './pixelbild';
import type { Quelle, Taste } from './Quelle';

export type Feld = 'spiel' | 'zuzweit' | 'menue' | 'keins';
export type Seite = 'links' | 'rechts';
const SEITEN: Seite[] = ['links', 'rechts'];
interface Knopfdaten {
  id: string;
  tasten: string[];
  bild: string;
  text?: string;
  gruppe: string;
  seite?: Seite;
}
interface Knopf {
  tasten: Taste[];
  element: HTMLElement;
  bild: HTMLCanvasElement;
  seite?: Seite;
}

/** Die Knöpfe einer Person am Tablet. */
class Halbfeld implements Quelle {
  readonly geraet = 'touch';
  readonly gehalten = new Set<Taste>();
  frisch: Taste[] = [];

  aktualisiere(): void {
    // Die Ereignisse kommen von selbst.
  }

  nimmFrische(): Taste[] {
    const liste = this.frisch;
    this.frisch = [];
    return liste;
  }
}

/** Finger dürfen ein Stück neben den Knopf rutschen (CSS-Pixel). */
const SPIEL = 10;

/** Knöpfe als DOM-Elemente über oder unter dem Spiel. Mehrere Finger, auch rutschend von ◀ zu ▶. */
export class Beruehrung implements Quelle {
  readonly geraet = 'touch';
  readonly gehalten = new Set<Taste>();
  /** Zu zweit: links und rechts am Tablet. */
  readonly haelften: Record<Seite, Halbfeld> = { links: new Halbfeld(), rechts: new Halbfeld() };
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
    const paar = SEITEN.flatMap((seite) => knoepfe.zuzweit.map((d) => ({ ...d, id: `${d.id}-${seite}`, gruppe: `paar ${seite}`, seite })));
    this.felder.set('zuzweit', this.baue('zuzweit', [...paar, knoepfe.pause]));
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

  /** Zu zweit: wer am Tablet auf welcher Seite sitzt. Eine freie Seite hat keine Knöpfe. */
  zeigePaar(sitzt: Partial<Record<Seite, Wer>>): void {
    const feld = this.felder.get('zuzweit')!;
    const { koerper, sinn, schild } = knoepfe;
    for (const seite of SEITEN) {
      const wer = sitzt[seite];
      const knopf = (id: string): Knopf => feld.get(`${id}-${seite}`)!;
      knopf('pfiff').element.parentElement!.classList.toggle('weg', !wer);
      if (!wer) continue;
      maleKnopf(knopf('koerper').bild, koerper[wer].bild, koerper[wer].text);
      maleKnopf(knopf('sinn').bild, sinn[wer].bild, sinn[wer].text);
      maleKopfknopf(knopf('schild').bild, schild[wer].kopf, schild[wer].text, false);
    }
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
      element.className = `knopf ${d.id.split('-')[0]}`;
      const bild = document.createElement('canvas');
      maleKnopf(bild, d.bild, d.text);
      element.append(bild);
      gruppe.append(element);
      liste.set(d.id, { tasten: d.tasten as Taste[], element, bild, seite: d.seite });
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
    if (knopf && knopf !== vorher) {
      this.frisch.push(...knopf.tasten);
      if (knopf.seite) this.haelften[knopf.seite].frisch.push(...knopf.tasten);
    }
    this.rechneNeu();
  }

  private hebe(finger: number): void {
    if (this.finger.delete(finger)) this.rechneNeu();
  }

  private rechneNeu(): void {
    this.gehalten.clear();
    for (const seite of SEITEN) this.haelften[seite].gehalten.clear();
    const gedrueckt = new Set([...this.finger.values()]);
    for (const feld of this.felder.values()) {
      for (const k of feld.values()) {
        k.element.classList.toggle('gedrueckt', gedrueckt.has(k));
        if (!gedrueckt.has(k)) continue;
        for (const ziel of [this, ...(k.seite ? [this.haelften[k.seite]] : [])]) k.tasten.forEach((t) => ziel.gehalten.add(t));
      }
    }
  }
}
