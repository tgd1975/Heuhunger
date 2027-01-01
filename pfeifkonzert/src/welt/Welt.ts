import type { Wer } from '../../../gemeinsam/figuren/wer';
import { lesezeitSchritte } from '../../../gemeinsam/schrift/lesezeit';
import ALLGEMEIN from '../../daten/texte/allgemein.json';
import WERTE from '../../daten/werte.json';
import { raeumeFuer, type Raeume } from '../raeume';
import type { Dingdaten, Dingstand, Raum, Raetsel } from '../raeume/typen';
import { erkenne, HEFTSEITEN, paarVon, wuerfle, type Melodien } from './melodien';
import { Hinweisleiter } from './hinweise';
import { Vorsummen } from './summen';
import { neuerStand, type Stand } from './stand';
import type { Anweisung, Szene } from './szene';
import type { Blase, Eingabe, Ereignis, Figurstand, Paar, Pose, Ruf, Wort, Zauber, Ziel } from './typen';
import { ueberall, ueberallBeiRuf } from './ueberall';

export const SCHRITT = 1 / 60;
/** So weit darf man sich mit angefangenen Tönen entfernen, dann sind sie weg. */
const WEGGEHEN = 24;
/** So nah an den Rand eines Raums kommt man, wenn er nichts anderes sagt. */
const RAND = 12;
/** So weit hinterher geht die andere Figur. */
const ABSTAND = WERTE.folgen;
/** Die Töne: Ton i gibt es, sobald der Stab gelöst ist. */
export const STAEBE = ['stab-c', 'stab-d', 'stab-e', 'stab-f', 'stab-g', 'stab-a', 'stab-h', 'stab-c2'];

const andereWer = (wer: Wer): Wer => (wer === 'muffin' ? 'brownie' : 'muffin');
const schritte = (s: number): number => Math.round(s / SCHRITT);

export interface Kasterl {
  toene: number[];
  /** Name der Melodie, sobald alle vier da sind */
  name?: string;
  bis?: number;
  /** wo der erste Ton war */
  x: number;
}

export interface Dingbild extends Dingdaten {
  name: string;
}

export interface WeltOptionen {
  wer: Wer;
  saat?: number;
  stand?: Stand;
  /** Für Tests: andere Räume als die aus dem Verzeichnis */
  raeume?: Raeume;
}

interface Laufend {
  gen: Szene;
  anweisung?: Anweisung;
  /** Schritte, die die Anweisung schon läuft */
  seit: number;
  /** Ausgangspunkt bei schieb und hupf */
  start?: number;
  startY?: number;
}

/**
 * Die Simulation: ohne Phaser, ohne Browser, ohne Zufall. Bild und Bedienung geben je Schritt eine Eingabe
 * und lesen Zustand und Ereignisse.
 */
export class Welt {
  readonly wer: Wer;
  readonly andere: Wer;
  readonly stand: Stand;
  readonly melodien: Melodien;
  readonly raeume: Raeume;
  raum: Raum;
  t = 0;
  figuren: Record<Wer, Figurstand>;
  blase?: Blase;
  /** Eine Seite aus dem Pfeifheft, die gerade gelesen wird */
  seite?: string;
  kasterl: Kasterl = { toene: [], x: 0 };
  /** In welchem Schritt der letzte eigene Ton gefallen ist */
  letzterTon = 0;
  heft = { offen: false, seite: 0, loesung: false };
  /** Raumkoordinate, die die Kamera zeigen soll, solange eine Szene läuft */
  blick?: number;
  /** Merker, die nur bis zum Neuladen halten */
  readonly fluechtig = new Set<string>();
  /** Auf welchen Ton gewartet wird (Pfeifkonzert) */
  erwartet?: number;
  readonly hinweise: Hinweisleiter;
  readonly vorsummen: Vorsummen;

  private szene?: Laufend;
  private warteschlange: Szene[] = [];
  private betretenOffen?: string;
  private ueberschrieben = new Map<string, Dingstand>();
  private vorübergehend = new Map<string, { stand: Dingstand; bis: number }>();
  private zaehler = new Map<string, number>();
  private ereignisse: Ereignis[] = [];
  private gesichert = '';
  private gewaehlt?: string;
  private weg?: { x: number; ziel?: string };
  /** Wann zuletzt ein Spruch weggedrückt oder weggetippt worden ist */
  private weggedrueckt = -999;
  /** In diesem Schritt ging man von selbst, weil man etwas angetippt hat: `ziel`, oder ohne ein Stück Boden. */
  angetippt?: { ziel?: string };
  /** Der Raum ist mit seinem `schritt` dran. */
  private raumDran = false;
  /** Was ein Gespräch unterbrochen hat, das von selbst angefangen hat */
  private unterbrochen?: { raum: string; weg?: { x: number; ziel?: string }; kasterl: Kasterl };
  /** Nach einem Raumwechsel erst wieder gehen, wenn die Pfeiltaste einmal los war */
  private gehSperre = false;
  private gehtGehalten = false;
  private raetsel?: Raetsel[];
  /** Gerade redet der Raum von sich aus, und das Heft ist offen. */
  private nebenbei = false;
  private warAnGrenze = false;

  constructor(optionen: WeltOptionen) {
    this.wer = optionen.wer;
    this.andere = andereWer(optionen.wer);
    this.stand = optionen.stand ?? neuerStand(optionen.saat ?? 1);
    this.melodien = wuerfle(this.stand.saat);
    this.raeume = optionen.raeume ?? raeumeFuer(this.wer);
    this.hinweise = new Hinweisleiter(this);
    this.vorsummen = new Vorsummen(this);
    if (!this.raeume[this.stand.raum]) this.stand.raum = 'kueche';
    this.raum = this.raeume[this.stand.raum];
    const figur = (): Figurstand => ({ da: false, x: 0, blick: 1, geht: false });
    this.figuren = { muffin: figur(), brownie: figur() };
    this.stelleAuf(this.stand.von);
    this.betretenOffen = this.stand.von;
  }

  // ---------------------------------------------------------------- Lesen

  get figur(): Figurstand {
    return this.figuren[this.wer];
  }

  get x(): number {
    return this.figur.x;
  }

  get laeuftSzene(): boolean {
    return this.szene !== undefined;
  }

  /** Ein Gespräch wartet auf „weiter“. */
  get wartetAufWeiter(): boolean {
    return this.blase?.wartet === true || this.seite !== undefined;
  }

  /** Vier Töne sind da, aber die Figur ist noch zum Angetippten unterwegs. */
  private get pfiffWartet(): boolean {
    return this.kasterl.toene.length === 4 && this.kasterl.name === undefined;
  }

  geloest(id: string): boolean {
    return this.stand.geloest.includes(id);
  }

  gemerkt(id: string): boolean {
    return this.stand.merker.includes(id);
  }

  /** Steht die Melodie im Heft? */
  kann(paar: Paar): boolean {
    return this.stand.heft.gelernt.includes(paar);
  }

  get hatHeft(): boolean {
    return this.geloest('heft');
  }

  /** Hängt dieser Stab in der Uhr? Nach einem Treffen auch die, die die andere Figur geholt hat. */
  haengt(nr: number): boolean {
    // Das hohe C trägt man vom Dachboden herunter, es zählt erst an seinem Haken.
    if (nr === 7) return this.geloest('c2-in-die-uhr');
    if (this.geloest(STAEBE[nr])) return true;
    // Nach dem ersten Treffen C bis G, nach dem zweiten dazu A und H.
    return (nr < 5 && this.geloest('treffen-1')) || (nr < 7 && this.geloest('treffen-2'));
  }

  /** Vor dem Vorspiel gibt es alle Töne, danach nur, was in der Uhr hängt. */
  hatTon(nr: number): boolean {
    if (!this.geloest('pfiff') && !this.gemerkt('stumm')) return true;
    return this.haengt(nr);
  }

  get tonzahl(): number {
    return STAEBE.filter((_, i) => this.hatTon(i)).length;
  }

  dingDaten(name: string): Dingdaten {
    const d = this.raum.daten.dinge[name];
    if (!d) throw new Error(`Im Raum ${this.raum.id} gibt es kein Ding „${name}“.`);
    return d;
  }

  /** Alles, was im Raum zu sehen ist, so wie es gerade dasteht */
  dinge(): Dingbild[] {
    const vomRaum = this.raum.dinge(this);
    const liste: Dingbild[] = [];
    for (const [name, daten] of Object.entries(this.raum.daten.dinge)) {
      const bild: Dingbild = { ...daten, name };
      const kurz = this.vorübergehend.get(name);
      for (const stand of [vomRaum[name], kurz && kurz.bis > this.t ? kurz.stand : undefined, this.ueberschrieben.get(name)]) {
        if (stand === undefined) continue;
        if (typeof stand === 'string') bild.zustand = stand;
        else Object.assign(bild, stand);
      }
      if (bild.zustand !== 'weg') liste.push(bild);
    }
    return liste;
  }

  ding(name: string): Dingbild | undefined {
    return this.dinge().find((d) => d.name === name);
  }

  /** Wo die Füße der Figur gerade sind */
  fuss(wer: Wer): number {
    const f = this.figuren[wer];
    return f.y ?? this.hoehe(f.x);
  }

  /** Die Fußlinie an dieser Stelle */
  hoehe(x: number): number {
    if (this.raum.hoehe) return this.raum.hoehe(this, x);
    const weg = this.raum.daten.weg;
    if (!weg?.length) return this.raum.daten.boden;
    let [vx, vy] = weg[0];
    if (x <= vx) return vy;
    for (const [nx, ny] of weg.slice(1)) {
      if (x <= nx) return Math.round(vy + ((ny - vy) * (x - vx)) / (nx - vx));
      [vx, vy] = [nx, ny];
    }
    return vy;
  }

  grenzen(): [number, number] {
    return this.raum.grenzen?.(this) ?? [RAND, this.raum.daten.breite - RAND];
  }

  /** Alles, worauf man gerade stupsen und pfeifen kann, egal wie weit */
  alleZiele(): Ziel[] {
    const ziele = [...this.raum.ziele(this)];
    const begleiter = this.raum.begleiter?.(this);
    if (begleiter && begleiter.ziel !== false && this.figuren[this.andere].da) {
      ziele.push({ id: 'begleiter', art: 'jemand', x: this.figuren[this.andere].x });
    }
    // Brownie trifft sich selbst, wenn niemand neben ihr steht.
    if (this.wer === 'brownie') ziele.push({ id: 'selbst', art: 'selbst', x: this.x, vorrang: this.raum.selbstZuerst?.(this) ? 2 : -1 });
    return ziele;
  }

  /** Die Ziele in Reichweite, das naheliegende zuerst */
  zieleNahe(): Ziel[] {
    const abstand = (z: Ziel): number => Math.max(0, Math.abs(this.x - z.x) - (z.weit ?? 0));
    return this.alleZiele()
      .filter((z) => abstand(z) <= WERTE.reichweite)
      .sort((a, b) => (b.vorrang ?? 0) - (a.vorrang ?? 0) || abstand(a) - abstand(b) || a.id.localeCompare(b.id));
  }

  /** Worum die goldenen Eckerl stehen */
  get ziel(): Ziel | undefined {
    const nahe = this.zieleNahe();
    return nahe.find((z) => z.id === this.gewaehlt) ?? nahe[0];
  }

  /** Der Klangstab, der gerade mitleuchtet, ohne dass man ihn gepfiffen hat */
  leuchtet(): number | undefined {
    if (this.erwartet !== undefined) return this.erwartet;
    const blinken = this.raum.blinkt?.(this);
    if (blinken?.length && !this.wartetAufWeiter && !this.szene) {
      // Wer richtig angefangen hat, bekommt den nächsten gezeigt, statt dass die Reihe davonläuft.
      const da = this.kasterl.toene;
      if (da.length && da.length < blinken.length && da.every((t, i) => t === blinken[i])) return blinken[da.length];
      // Jeder Stab blinkt eine halbe Sekunde, nach der Reihe eine ganze Pause.
      const nr = Math.floor((this.t % (blinken.length * 36 + 60)) / 36);
      return blinken[nr];
    }
    return this.vorsummen.ton;
  }

  /** Schlüssel unter „wann“ in daten/musik.json */
  musik(): string | null {
    return this.raum.musik?.(this) ?? null;
  }

  // ---------------------------------------------------------------- Ändern (für Räume und Szenen)

  ereignis(e: Ereignis): void {
    this.ereignisse.push(e);
  }

  klang(name: string): void {
    this.ereignis({ art: 'klang', name });
  }

  loese(id: string): void {
    if (!this.geloest(id)) this.stand.geloest.push(id);
  }

  merke(id: string): void {
    if (!this.gemerkt(id)) this.stand.merker.push(id);
  }

  vergiss(id: string): void {
    const i = this.stand.merker.indexOf(id);
    if (i >= 0) this.stand.merker.splice(i, 1);
  }

  lerne(paar: Paar): void {
    if (this.kann(paar)) return;
    this.stand.heft.gelernt.push(paar);
    // Dort schlägt man es dann auf.
    if (!this.heft.offen) this.heft.seite = Math.max(0, HEFTSEITEN.findIndex((s) => s.includes(paar)));
    this.ereignis({ art: 'gelernt', paar });
  }

  /** Dazu kommt ein Bild ins Heft. */
  bild(zauber: Zauber): void {
    if (!this.stand.heft.wirkungen.includes(zauber)) this.stand.heft.wirkungen.push(zauber);
  }

  lerneWort(wort: Wort): void {
    if (!this.stand.heft.woerter.includes(wort)) this.stand.heft.woerter.push(wort);
  }

  /** Wie oft es das schon gegeben hat (nur bis zum Neuladen), und zählt weiter */
  zaehle(schluessel: string): number {
    const n = this.zaehler.get(schluessel) ?? 0;
    this.zaehler.set(schluessel, n + 1);
    return n;
  }

  /** Ein einzelner Spruch: verschwindet von selbst. */
  sprich(wer: string, text: string): void {
    if (!text || this.nebenbei) return;
    const gesagt = this.gedaempft(wer, text);
    this.blase = { wer, text: gesagt, wartet: false, bis: this.t + lesezeitSchritte(gesagt), klein: gesagt !== text || undefined };
    this.ereignis({ art: 'sagt', wer, text: gesagt });
  }

  /** Vom hohen C bis zum HEU! ist Brownie leise. */
  get leise(): boolean {
    return this.wer === 'brownie' && this.geloest('stab-c2') && !this.gemerkt('heu');
  }

  /** Leise heißt: ohne Rufzeichen. */
  private gedaempft(wer: string, text: string): string {
    return wer === 'brownie' && this.leise ? text.replace(/\?!/g, '?').replace(/!/g, '.') : text;
  }

  /** Nur für die laufende Szene: so schaut das Ding jetzt aus. */
  setze(ding: string, stand: Dingstand): void {
    const alt = this.ueberschrieben.get(ding);
    const als = (s: Dingstand | undefined) => (typeof s === 'string' ? { zustand: s } : s);
    this.ueberschrieben.set(ding, { ...als(alt), ...als(stand) });
  }

  /** Ein Ding schaut s Sekunden lang anders aus und dann wieder wie vorher. */
  kurz(ding: string, stand: Dingstand, s: number): void {
    this.vorübergehend.set(ding, { stand, bis: this.t + schritte(s) });
  }

  pose(wer: Wer, pose: Pose, s: number): void {
    this.figuren[wer].kurz = { pose, bis: this.t + schritte(s) };
  }

  /** Bleibt, bis man geht oder den Raum wechselt. */
  haltung(wer: Wer, pose: Pose | undefined): void {
    this.figuren[wer].dauer = pose;
  }

  stelle(wer: Wer, x: number, blick?: 1 | -1): void {
    const f = this.figuren[wer];
    f.x = x;
    f.y = undefined;
    f.da = true;
    if (blick) f.blick = blick;
  }

  verstecke(wer: Wer): void {
    this.figuren[wer].da = false;
  }

  starte(szene: Szene): void {
    if (this.szene) this.warteschlange.push(szene);
    else {
      // Fängt der Raum von sich aus zu reden an, gelten der angetippte Weg und die Töne danach weiter.
      if (this.raumDran) this.unterbrochen = { raum: this.raum.id, weg: this.weg, kasterl: this.kasterl };
      this.szene = { gen: szene, seit: 0 };
      this.brichAb();
      this.figur.geht = false;
      this.weiterSzene(0);
    }
  }

  /** Geht in einen anderen Raum. Gibt es den noch nicht, meldet ein Ereignis den Anschluss und man bleibt. */
  wechsle(id: string): boolean {
    const neu = this.raeume[id];
    if (!neu) {
      this.ereignis({ art: 'anschluss', raum: id });
      return false;
    }
    const von = this.raum.id;
    this.stand.raum = id;
    this.stand.von = von;
    this.raum = neu;
    this.ueberschrieben.clear();
    this.vorübergehend.clear();
    this.blick = undefined;
    this.blase = undefined;
    this.gewaehlt = undefined;
    this.weg = undefined;
    this.kasterl = { toene: [], x: 0 };
    this.vorsummen.aus();
    this.stelleAuf(von);
    this.gehSperre = this.gehtGehalten;
    this.betretenOffen = von;
    this.ereignis({ art: 'raum', raum: id });
    return true;
  }

  private stelleAuf(von: string): void {
    for (const f of Object.values(this.figuren)) {
      f.da = false;
      f.geht = false;
      f.kurz = undefined;
      f.dauer = undefined;
      f.y = undefined;
    }
    const x = this.raum.ankunft(this, von);
    const blick = x > this.raum.daten.breite / 2 ? -1 : 1;
    this.stelle(this.wer, x, blick);
    const begleiter = this.raum.begleiter?.(this);
    if (begleiter && 'folgt' in begleiter) this.stelle(this.andere, Math.max(RAND, Math.min(this.raum.daten.breite - RAND, x - blick * 30)), blick);
    else this.setzeBegleiter();
  }

  private setzeBegleiter(): void {
    const begleiter = this.raum.begleiter?.(this) ?? null;
    const f = this.figuren[this.andere];
    if (!begleiter) {
      f.da = false;
      return;
    }
    if ('folgt' in begleiter) {
      if (!f.da) this.stelle(this.andere, this.x - this.figur.blick * ABSTAND, this.figur.blick);
      return;
    }
    this.stelle(this.andere, begleiter.x, begleiter.blick);
    f.geht = false;
    f.dauer = begleiter.pose;
  }

  // ---------------------------------------------------------------- Schritt

  schritt(eingabe: Eingabe = {}): Ereignis[] {
    this.t++;
    if (this.blase && !this.blase.wartet && this.t >= this.blase.bis) this.blase = undefined;
    if (this.kasterl.bis !== undefined && this.t >= this.kasterl.bis) this.kasterl = { toene: [], x: 0 };
    this.gehtGehalten = !!eingabe.gehe;
    if (!eingabe.gehe) this.gehSperre = false;

    this.bediene(eingabe);
    this.fuehreSzene(eingabe);
    if (!this.szene && this.betretenOffen !== undefined) {
      const von = this.betretenOffen;
      this.betretenOffen = undefined;
      const szene = this.raum.betreten?.(this, von);
      if (szene) this.starte(szene);
    }
    if (!this.szene) {
      this.laufe(eingabe);
      this.setzeBegleiter();
      // Wer im Heft liest, dem redet nebenher niemand darüber.
      this.nebenbei = this.heft.offen;
      this.raumDran = true;
      this.raum.schritt?.(this);
      this.raumDran = false;
      this.nebenbei = false;
    }
    this.folge();
    this.vorsummen.schritt();
    this.hinweise.schritt();
    this.sichere();
    const ereignisse = this.ereignisse;
    this.ereignisse = [];
    return ereignisse;
  }

  private bediene(e: Eingabe): void {
    if (e.heft && (this.heft.offen || (this.hatHeft && (!this.szene || this.erwartet !== undefined)))) {
      this.heft = { offen: !this.heft.offen, seite: this.heft.seite, loesung: false };
      // Ein stehender Spruch läge über dem Heft.
      if (this.heft.offen && !this.blase?.wartet) this.blase = undefined;
      this.klang(this.heft.offen ? 'heft-auf' : 'heft-zu');
    }
    if (e.ton !== undefined) this.ton(e.ton);
    if (e.buchstabe && !this.szene) this.buchstabe(e.buchstabe);
    if (this.wartetAufWeiter) {
      if (e.weiter || e.stupsen || e.ziel !== undefined || e.gehZu !== undefined) {
        if (e.stupsen || e.weiter) this.weggedrueckt = this.t;
        this.blase = undefined;
        this.seite = undefined;
        if (this.szene && (this.szene.anweisung?.tu === 'sag' || this.szene.anweisung?.tu === 'seite')) this.weiterSzene(0);
      }
      return;
    }
    if (this.heft.offen) {
      const blaettern = e.blaettern ?? e.naechstesZiel;
      if (blaettern) {
        const seite = Math.max(0, Math.min(1, this.heft.seite + blaettern));
        if (seite !== this.heft.seite) this.klang('blaettern');
        this.heft = { offen: true, seite, loesung: false };
      }
      if (e.stupsen || e.loesung) {
        this.heft.loesung = !this.heft.loesung;
        this.klang('blaettern');
      }
      return;
    }
    if (this.szene) return;
    if (e.zurueck && this.kasterl.name === undefined) this.kasterl.toene.pop();
    if (e.naechstesZiel) {
      const nahe = this.zieleNahe();
      if (nahe.length) {
        const i = Math.max(0, nahe.findIndex((z) => z.id === this.ziel?.id));
        this.gewaehlt = nahe[(i + e.naechstesZiel + nahe.length) % nahe.length].id;
      }
    }
    if (e.ziel !== undefined) {
      const ziel = this.alleZiele().find((z) => z.id === e.ziel);
      if (ziel) this.geheZu(ziel);
    } else if (e.gehZu !== undefined) this.weg = { x: e.gehZu };
    // Wer ein Gespräch schnell wegdrückt, soll nicht gleich das Nächste anstupsen oder durch die Tür gehen.
    if (e.stupsen && this.t - this.weggedrueckt >= schritte(WERTE.nach_gespraech)) this.stupse();
  }

  /** Ein Ziel wurde angetippt. */
  private geheZu(ziel: Ziel): void {
    const [links, rechts] = this.grenzen();
    // Wer feststeht, für den ist ein Tipp außer Reichweite wie Weggehen.
    if (links === rechts && !this.zieleNahe().some((z) => z.id === ziel.id)) {
      const szene = this.raum.anDerGrenze?.(this, ziel.x < this.x ? -1 : 1);
      if (szene) this.starte(szene);
      return;
    }
    const x = this.standortBei(ziel);
    // Nur wer zu einem Ausgang will, drückt damit gegen die Grenze.
    this.weg = { x: ziel.ausgang ? x : Math.max(links, Math.min(rechts, x)), ziel: ziel.id };
  }

  /** Wohin man sich stellt, um an das Ziel heranzukommen */
  private standortBei(ziel: Ziel): number {
    if (ziel.id === 'selbst') return this.x;
    if (ziel.id === 'begleiter') return ziel.x + (this.x < ziel.x ? -20 : 20);
    const weit = ziel.weit ?? 0;
    return Math.max(ziel.x - weit, Math.min(ziel.x + weit, this.x));
  }

  private stupse(): void {
    const ziel = this.ziel;
    if (!ziel) return;
    this.brichAb();
    this.pose(this.wer, 'stupsen', 0.25);
    this.klang('stupsen');
    const davor = this.blase;
    const szene = this.raum.stupse(this, ziel);
    if (szene) this.starte(szene);
    else if (ziel.id === 'selbst' && this.blase === davor) this.sprich(this.wer, ALLGEMEIN.ueberall.brownie.stupsen);
  }

  private ton(nr: number): void {
    if (!this.hatTon(nr)) {
      this.pose(this.wer, 'stumm', 0.5);
      return;
    }
    // Ist alles gesagt, drückt der erste Ton die Sprechblase weg und zählt schon.
    if (this.blase?.wartet && this.szene?.anweisung?.tu === 'sag' && this.szene.anweisung.letzte) {
      this.blase = undefined;
      this.weiterSzene(0);
    }
    // Redet noch wer, hört keiner zu. Dann soll es auch nicht klingen, als hätte es gezählt.
    if ((this.wartetAufWeiter || this.szene) && this.erwartet === undefined) {
      this.pose(this.wer, 'stumm', 0.5);
      return;
    }
    const gewartet = this.erwartet !== undefined && (this.erwartet === nr || (this.erwartet === 7 && nr === 0));
    const klingt = gewartet ? this.erwartet! : nr;
    this.pose(this.wer, 'pfeifen', WERTE.ton);
    this.ereignis({ art: 'ton', nr: klingt });
    this.vorsummen.stoere();
    if (gewartet) {
      this.erwartet = undefined;
      this.hinweise.fortschritt();
      this.weiterSzene(0);
      return;
    }
    // Daneben gegriffen: Das zählt für den Wink, sonst passiert nichts.
    if (this.erwartet !== undefined) this.hinweise.fehlversuch(`ton${nr}`);
    if (this.szene || this.wartetAufWeiter || this.pfiffWartet) return;
    if (this.kasterl.name !== undefined || !this.kasterl.toene.length) this.kasterl = { toene: [], x: this.x };
    this.kasterl.toene.push(nr);
    this.letzterTon = this.t;
    // Wer noch zum Angetippten geht, pfeift schon für dort: Es wirkt bei der Ankunft.
    if (this.kasterl.toene.length === 4 && !this.weg) this.wirke(this.kasterl.toene);
  }

  private wirke(toene: number[]): void {
    const ruf = erkenne(this.melodien, toene);
    const ziel = this.ziel;
    const vorher = JSON.stringify([this.stand.geloest, this.stand.merker]);
    const gelaufen = this.antworte(ruf, ziel);
    this.kasterl.name = this.nameVon(ruf);
    this.kasterl.bis = this.t + schritte(WERTE.kasterl);
    const geaendert = gelaufen || vorher !== JSON.stringify([this.stand.geloest, this.stand.merker]);
    if (!geaendert && (ruf.art === 'zauber' || ruf.art === 'schief')) this.hinweise.fehlversuch(`${toene.join('')}@${ziel?.id ?? ''}`);
  }

  private nameVon(ruf: Ruf): string {
    if (ruf.art === 'zauber') return ruf.zauber.toUpperCase();
    if (ruf.art === 'wort') return ruf.wort.toUpperCase();
    if (ruf.art === 'jux') return ruf.jux.toUpperCase();
    return '';
  }

  /** true, wenn daraus eine Szene geworden ist */
  private antworte(ruf: Ruf, ziel: Ziel | undefined): boolean {
    if (ruf.art === 'schief') this.ereignis({ art: 'schief' });
    // Was man selbst gepfiffen hat, kennt man, vorwärts wie rückwärts.
    if (ruf.art === 'zauber') {
      const paar = paarVon(ruf.zauber);
      if (paar !== ruf.zauber && !this.stand.heft.rueck.includes(ruf.zauber)) this.stand.heft.rueck.push(ruf.zauber);
      this.lerne(paar);
    }
    const vorab = this.raum.vorab?.(this, ruf, ziel);
    if (vorab) {
      if (typeof vorab === 'object') {
        this.starte(vorab);
        return true;
      }
      return false;
    }
    if (ruf.art !== 'zauber') {
      ueberallBeiRuf(this, ruf);
      return false;
    }
    const antwort = ziel ? this.raum.pfeife(this, ziel, ruf.zauber) : undefined;
    if (antwort === undefined) ueberall(this, ziel, ruf.zauber);
    else if (antwort === 'schon') ueberall(this, ziel, 'schon');
    else if (antwort === 'wirkt') this.bild(ruf.zauber);
    else if (typeof antwort === 'object') {
      this.bild(ruf.zauber);
      this.starte(antwort);
      return true;
    }
    return false;
  }

  private buchstabe(b: string): void {
    if (this.raum.buchstabe?.(this, b)) return;
    if (b === 'K') ueberallBeiRuf(this, 'k');
  }

  private fuehreSzene(eingabe: Eingabe): void {
    const s = this.szene;
    const a = s?.anweisung;
    if (!s || !a) return;
    s.seit++;
    if (a.tu === 'warte' && s.seit >= schritte(a.s)) this.weiterSzene(0);
    else if (a.tu === 'geh') {
      if (this.ruecke(a.wer, a.x, a.tempo)) this.weiterSzene(0);
    } else if (a.tu === 'schieb') {
      const dauer = Math.max(1, schritte(a.s));
      const x = Math.round(s.start! + ((a.x - s.start!) * s.seit) / dauer);
      this.setze(a.ding, { x });
      if (a.zustaende.length) this.setze(a.ding, a.zustaende[Math.floor(s.seit / 15) % a.zustaende.length]);
      if (s.seit >= dauer) this.weiterSzene(0);
    } else if (a.tu === 'hupf') {
      const f = this.figuren[a.wer];
      const anteil = Math.min(1, s.seit / Math.max(1, schritte(a.s)));
      f.x = s.start! + (a.x - s.start!) * anteil;
      f.y = Math.round(s.startY! + (a.y - s.startY!) * anteil - Math.sin(Math.PI * anteil) * a.bogen);
      if (anteil >= 1) this.weiterSzene(0);
    } else if (a.tu === 'musikHalt') {
      // Antwortet niemand (Test, ohne Ton), ist gleich Stille.
      if (eingabe.musikDauer !== undefined) this.weiterSzene(eingabe.musikDauer);
      else if (s.seit >= schritte(0.5)) this.weiterSzene(0);
    }
  }

  private weiterSzene(antwort: number): void {
    const s = this.szene;
    if (!s) return;
    const naechstes = s.gen.next(antwort);
    if (naechstes.done) {
      this.szene = undefined;
      this.ueberschrieben.clear();
      this.blick = undefined;
      this.erwartet = undefined;
      this.seite = undefined;
      if (this.blase?.wartet) this.blase = undefined;
      this.figuren.muffin.geht = false;
      this.figuren.brownie.geht = false;
      const weitere = this.warteschlange.shift();
      if (weitere) this.starte(weitere);
      else this.setzeFort();
      return;
    }
    const a = naechstes.value;
    s.anweisung = a;
    s.seit = 0;
    if (a.tu === 'sag') {
      const text = this.gedaempft(a.wer, a.text);
      const klein = a.klein || (a.wer === 'brownie' && this.leise) || undefined;
      this.blase = { wer: a.wer, text, wartet: true, bis: 0, klein };
      this.ereignis({ art: 'sagt', wer: a.wer, text });
    } else if (a.tu === 'seite') this.seite = a.text;
    else if (a.tu === 'erwarte') this.erwartet = a.ton;
    else if (a.tu === 'schieb') s.start = this.ding(a.ding)?.x ?? this.dingDaten(a.ding).x;
    else if (a.tu === 'musikHalt') this.ereignis({ art: 'musikHalt' });
    else if (a.tu === 'hupf') {
      s.start = this.figuren[a.wer].x;
      s.startY = this.fuss(a.wer);
    }
  }

  /** Nach dem Gespräch dazwischen geht es weiter, wo man war, außer man ist jetzt in einem anderen Raum. */
  private setzeFort(): void {
    const davor = this.unterbrochen;
    this.unterbrochen = undefined;
    if (!davor || davor.raum !== this.raum.id) return;
    this.weg = davor.weg;
    if (davor.kasterl.toene.length && davor.kasterl.name === undefined) this.kasterl = { toene: davor.kasterl.toene, x: this.x };
  }

  /** Einen Schritt auf x zu, true wenn angekommen */
  private ruecke(wer: Wer, x: number, tempo: number = WERTE.tempo[wer]): boolean {
    const f = this.figuren[wer];
    const weg = x - f.x;
    const weit = tempo * SCHRITT;
    f.da = true;
    if (Math.abs(weg) <= weit) {
      f.x = x;
      f.geht = false;
      return true;
    }
    f.x += Math.sign(weg) * weit;
    f.blick = weg > 0 ? 1 : -1;
    f.geht = true;
    f.dauer = undefined;
    f.y = undefined;
    return false;
  }

  private laufe(e: Eingabe): void {
    const f = this.figur;
    this.angetippt = undefined;
    // Wer im Heft liest, bleibt stehen, auch auf dem Weg zum Angetippten.
    if (this.heft.offen) {
      f.geht = false;
      return;
    }
    const [links, rechts] = this.grenzen();
    let richtung: -1 | 0 | 1 = 0;
    let weit = WERTE.tempo[this.wer] * SCHRITT;
    if (e.gehe && !this.gehSperre && !this.wartetAufWeiter) {
      this.brichAb();
      richtung = e.gehe;
    } else if (this.weg) {
      const rest = Math.max(links, Math.min(rechts, this.weg.x)) - f.x;
      if (rest) {
        richtung = rest > 0 ? 1 : -1;
        weit = Math.min(weit, Math.abs(rest));
      }
    }
    if (this.weg) this.angetippt = { ziel: this.weg.ziel };
    const vorher = f.x;
    if (richtung) {
      f.blick = richtung;
      f.x = Math.max(links, Math.min(rechts, f.x + richtung * weit));
      f.dauer = undefined;
      f.y = undefined;
    }
    f.geht = f.x !== vorher;
    if (f.geht) this.gewaehlt = this.weg?.ziel;

    // Gegen die Grenze gedrückt oder darüber hinaus getippt
    const gegen: -1 | 0 | 1 =
      richtung === -1 && f.x <= links && (e.gehe === -1 || (this.weg !== undefined && this.weg.x < links))
        ? -1
        : richtung === 1 && f.x >= rechts && (e.gehe === 1 || (this.weg !== undefined && this.weg.x > rechts))
          ? 1
          : this.weg && !this.weg.ziel && f.x <= links && this.weg.x < links
            ? -1
            : this.weg && !this.weg.ziel && f.x >= rechts && this.weg.x > rechts
              ? 1
              : 0;

    let angekommen = false;
    if (this.weg && f.x === Math.max(links, Math.min(rechts, this.weg.x))) {
      if (this.weg.ziel) {
        this.gewaehlt = this.weg.ziel;
        const ziel = this.alleZiele().find((z) => z.id === this.weg!.ziel);
        if (ziel && ziel.x !== f.x && ziel.id !== 'selbst') f.blick = ziel.x > f.x ? 1 : -1;
      }
      this.weg = undefined;
      angekommen = true;
    }
    // Der Weg zum Angetippten gehört noch zum Pfiff: Unterwegs verfällt nichts.
    const vonSelbst = angekommen || this.weg !== undefined;
    if (vonSelbst) this.kasterl.x = f.x;
    const pfiff = angekommen && this.pfiffWartet;
    if (pfiff) this.wirke(this.kasterl.toene);
    // Wer am Ausgang noch pfeift, meint das Ding und geht nicht gleich hinaus.
    if (gegen && !this.warAnGrenze && !pfiff) {
      const szene = this.raum.anDerGrenze?.(this, gegen);
      if (szene) this.starte(szene);
    }
    this.warAnGrenze = gegen !== 0 && !pfiff;
    if (!vonSelbst && this.kasterl.toene.length && this.kasterl.name === undefined && Math.abs(f.x - this.kasterl.x) > WEGGEHEN) {
      this.kasterl = { toene: [], x: 0 };
    }
  }

  /** Der Weg zum Angetippten ist abgebrochen: Was für dort gepfiffen war, ist weg. */
  private brichAb(): void {
    if (this.weg && this.pfiffWartet) this.kasterl = { toene: [], x: 0 };
    this.weg = undefined;
  }

  /** Die andere Figur geht hinterher. */
  private folge(): void {
    if (this.szene) return;
    const begleiter = this.raum.begleiter?.(this);
    if (!begleiter || !('folgt' in begleiter)) return;
    const f = this.figuren[this.andere];
    const abstand = this.x - f.x;
    if (Math.abs(abstand) > ABSTAND) this.ruecke(this.andere, this.x - Math.sign(abstand) * ABSTAND);
    else f.geht = false;
  }

  private sichere(): void {
    if (this.szene || this.raum.nieSpeichern) return;
    const jetzt = JSON.stringify(this.stand);
    if (jetzt === this.gesichert) return;
    this.gesichert = jetzt;
    this.ereignis({ art: 'gespeichert', stand: JSON.parse(jetzt) as Stand });
  }

  /** Alle Rätsel dieser Figur aus allen Räumen */
  raetselAlle(): Raetsel[] {
    // Die Räume ändern sich nicht, gefragt wird in jedem Schritt.
    this.raetsel ??= Object.values(this.raeume)
      .flatMap((r) => r.raetsel)
      .filter((r) => !r.wer || r.wer === this.wer)
      .sort((a, b) => a.nr - b.nr);
    return this.raetsel;
  }
}
