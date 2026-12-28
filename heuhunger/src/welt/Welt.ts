import { Brocken } from './Brocken';
import type { Ereignis, Fundstueck, Gatter, Pflanze, Roboter, Schalter, Schalterart, Steg } from './Dinge';
import { Figurkoerper, MASSE } from './Figurkoerper';
import { Gefahren } from './Gefahren';
import { KACHEL, mitteX, trifft, unten } from './geometrie';
import { Karte } from './Karte';
import { Physik } from './Physik';
import { RUHE, type Eingabe, type Haltung, type Leveldaten, type Paareingabe, type Rechteck, type Spieldaten, type Wer } from './typen';
import { alleAmZiel, rastetEin, wartetAufBlick } from './Getrennt';
import { istPaar, nurWarten, wartetAmUfer } from './ZuZweit';

export const DT = 1 / 60;
const SINN_DAUER = 0.5;
/** Schon ein Haar unter der Kante zählt als darunter, sonst geht der Boden mitten im Sprung über jemandem zu. */
const EPS = 0.01;
/** Sekunden zum Öffnen und Schließen. Zu geht es schnell, damit niemand von der Platte durchs Gatter sprintet. */
const GATTER_AUF = 0.35;
const GATTER_ZU = 0.18;
/** Pixel über der glatten Kachelhöhe, damit ein Sprung auf die Kante sicher gelingt. */
const SPRUNG_ZUGABE = 7;
const SCHALTERART: Record<string, Schalterart> = {
  a: 'platte', b: 'platte', c: 'platte',
  r: 'riegel', s: 'riegel',
  h: 'hebel', i: 'hebel',
  t: 'ziel',
  D: 'station',
};
export const HAUS = { b: 48, h: 40 };

/**
 * Die ganze Spielwelt eines Levels, ohne Grafik und Ton.
 * `schritt` rechnet 1/60 Sekunde weiter; was dabei passiert ist, steht in `ereignisse`.
 */
export class Welt {
  readonly karte: Karte;
  readonly figuren: Figurkoerper[] = [];
  readonly brocken: Brocken[] = [];
  readonly gatter: Gatter[] = [];
  readonly stege: Steg[] = [];
  readonly schalter: Schalter[] = [];
  readonly funde: Fundstueck[] = [];
  readonly pflanzen: Pflanze[] = [];
  readonly roboter: Roboter[] = [];
  readonly haeuser: Rechteck[] = [];
  readonly loecher: Rechteck[] = [];
  readonly duftmarken: { x: number; y: number }[] = [];
  readonly gefahren: Gefahren;
  /** Meist eines. Gehen beide getrennte Wege, hat jede Figur ihr eigenes. */
  readonly ziele: Rechteck[] = [];

  aktiv = 0;
  getrennt: boolean;
  zeit = 0;
  fertig = false;
  punkte = 0;
  erwischt = 0;
  /** Sekunden, für die Muffins Markierungen noch zu sehen sind. */
  sondiert = 0;
  /** Hat Muffin in diesem Level schon einmal geschaut? */
  geschaut = false;
  geschnuppert = 0;
  gerochen: { x: number; y: number; art: string }[] = [];
  ereignisse: Ereignis[] = [];
  readonly physik: Physik;
  private readonly versunken: { b: Brocken; art: string; spalte: number; zeile: number; in: number }[] = [];
  private readonly herkunft = new Map<Brocken, { spalte: number; zeile: number; haengt: boolean }>();

  constructor(
    readonly level: Leveldaten,
    readonly daten: Spieldaten,
    /** Zwei Personen spielen: beide Figuren sind immer gesteuert, niemand wechselt oder läuft nach. */
    public zuZweit = false,
  ) {
    this.karte = new Karte(level.karte);
    this.physik = new Physik(this);
    this.getrennt = level.treffen ?? false;
    this.richteEin();
    this.gefahren = new Gefahren(this);
  }

  get figur(): Figurkoerper {
    return this.figuren[this.aktiv];
  }

  hole(wer: Wer): Figurkoerper | undefined {
    return this.figuren.find((f) => f.wer === wer);
  }

  /** Alle Figuren, die gerade jemand steuert. */
  get gespielte(): Figurkoerper[] {
    return this.zuZweit ? this.figuren : [this.figur];
  }

  /** Steuert gerade jemand diese Figur, oder läuft sie nach? */
  istGespielt(f: Figurkoerper): boolean {
    return this.zuZweit || f === this.figur || f.folgt;
  }

  andere(f: Figurkoerper): Figurkoerper | undefined {
    return this.figuren.find((g) => g !== f);
  }

  melde(art: string, r: Rechteck, extra: { wer?: string; wert?: number } = {}): void {
    this.ereignisse.push({ art, x: mitteX(r), y: r.y, ...extra });
  }

  // --- Aufbau ------------------------------------------------------------------

  private richteEin(): void {
    const futter = Object.entries(this.daten.futter);
    const pflanzen = Object.entries(this.daten.pflanzen);
    for (const { zeichen: c, spalte, zeile } of this.karte.funde) {
      const x = spalte * KACHEL;
      const boden = (zeile + 1) * KACHEL;
      const futterart = futter.find(([, w]) => w.zeichen === c);
      const pflanze = pflanzen.find(([, w]) => w.zeichen === c);
      if (c === 'M') this.figuren.push(new Figurkoerper('muffin', spalte, zeile));
      else if (c === 'B') this.figuren.push(new Figurkoerper('brownie', spalte, zeile));
      else if (futterart) this.legeHin(futterart[0], spalte, zeile);
      else if (pflanze) this.pflanzen.push({ art: pflanze[0], x: x + 2, y: boden - 10, b: 12, h: 10, nach: 0 });
      else if (c === 'H') this.haeuser.push({ x, y: boden - HAUS.h, ...HAUS });
      else if (c === 'Z') this.ziele.push({ x: x - 12, y: boden - 24, b: 40, h: 24 });
      else if (c === 'o') this.funde.push({ art: 'salat', x: x + 3, y: boden - 10, b: 10, h: 9, weg: false });
      else if (c === 'L') this.funde.push({ art: 'leckerli', x: x + 4, y: boden - 11, b: 8, h: 8, weg: false });
      else if (c === 'O') this.legeBlatt({ x: x - 4, y: boden - 7 });
      else if (c === 'x') this.loecher.push({ x, y: boden - KACHEL, b: KACHEL, h: KACHEL });
      else if (c === 'd') this.duftmarken.push({ x: x + 8, y: boden - 8 });
      else if (c === 'R') this.roboter.push({ x: x - 5, y: boden - 10, b: 26, h: 10, richtung: 1, an: true, saugt: 0 });
      else if ('1234'.includes(c)) this.baueGatter(c, spalte, zeile);
      else if ('56789'.includes(c)) this.stege.push({ ziffer: c, x, y: zeile * KACHEL, b: KACHEL, h: 4, da: false });
      else if (SCHALTERART[c]) this.baueSchalter(c, x, boden);
      else throw new Error(`Level ${this.level.id}: unbekanntes Zeichen „${c}“ in Zeile ${zeile + 1}, Spalte ${spalte + 1}`);
    }
    this.figuren.sort((a, b) => this.level.figuren.indexOf(a.wer) - this.level.figuren.indexOf(b.wer));
  }

  private legeBlatt(heim: { x: number; y: number }, ort = heim): void {
    this.funde.push({ art: 'blatt', ...ort, b: 24, h: 7, weg: false, heim });
  }

  /** Bringt alle großen Blätter an ihren ersten Platz, sonst käme Muffin allein nicht mehr weiter. */
  private raeumeBlaetterHeim(f: Figurkoerper): void {
    for (const d of this.funde) if (d.art === 'blatt' && !d.weg && d.heim) Object.assign(d, d.heim);
    if (f.blatt && f.blattHeim) this.legeBlatt(f.blattHeim);
    f.blatt = false;
  }

  private legeHin(art: string, spalte: number, zeile: number, haengt?: boolean): void {
    const b = new Brocken(art, this.daten.futter[art], spalte, zeile);
    const darueber = this.karte.feld(spalte, zeile - 1);
    const darunter = this.karte.feld(spalte, zeile + 1);
    b.haengt = haengt ?? ('#=n'.includes(darueber) && !'#=nf'.includes(darunter));
    if (b.haengt) b.y = zeile * KACHEL + 2;
    this.brocken.push(b);
    this.herkunft.set(b, { spalte, zeile, haengt: b.haengt });
  }

  private baueGatter(ziffer: string, spalte: number, zeile: number): void {
    const luft = this.level.spalt?.includes(ziffer) ? KACHEL / 2 : 0;
    const altes = this.gatter.find((g) => g.ziffer === ziffer && g.spalte === spalte);
    if (altes) altes.unten = (zeile + 1) * KACHEL - luft;
    else {
      this.gatter.push({
        ziffer, spalte, x: spalte * KACHEL + 3, oben: zeile * KACHEL, unten: (zeile + 1) * KACHEL - luft, offen: 0, rastet: false,
      });
    }
  }

  private baueSchalter(c: string, x: number, boden: number): void {
    const art = SCHALTERART[c];
    const form: Record<Schalterart, Rechteck> = {
      platte: { x: x - 1, y: boden - 3, b: 18, h: 3 },
      riegel: { x: x + 1, y: boden - 10, b: 14, h: 10 },
      hebel: { x: x + 1, y: boden - 14, b: 14, h: 12 },
      ziel: { x: x + 1, y: boden - 14, b: 14, h: 14 },
      station: { x: x + 1, y: boden - 12, b: 14, h: 12 },
    };
    this.schalter.push({ zeichen: c, art, an: false, noetig: this.level.schwer?.[c] ?? 1, ...form[art] });
  }

  // --- Ablauf ------------------------------------------------------------------

  /** Allein kommt eine Eingabe für die gespielte Figur, zu zweit eine für jede. */
  schritt(e: Eingabe | Paareingabe): void {
    if (this.fertig) return;
    this.zeit += DT;
    this.sondiert = Math.max(0, this.sondiert - DT);
    this.geschnuppert = Math.max(0, this.geschnuppert - DT);
    this.karte.altere(DT, (spalte, zeile) => this.sitztUnter(spalte, zeile));

    if (this.zuZweit) this.bewegeBeide(istPaar(e) ? e : { muffin: RUHE, brownie: RUHE, [this.figur.wer]: e });
    else this.bewegeEine(istPaar(e) ? e[this.figur.wer] : e);
    this.bewegeBrocken();
    this.werteSchalterAus();
    this.boeden();
    this.gefahren.schritt(DT);
    this.sammle();
    this.pruefeTreffen();
    this.pruefeZiel();
  }

  private bewegeEine(e: Eingabe): void {
    if (e.neu.wechsel) this.wechsle();
    if (e.neu.pfiff) this.pfeife();
    this.figuren.forEach((f, i) => {
      const eingabe = i === this.aktiv ? e : f.folgt ? this.folge(f) : undefined;
      this.bewegeFigur(f, eingabe ?? RUHE, eingabe !== undefined);
    });
  }

  private bewegeBeide(paar: Paareingabe): void {
    const eingaben = this.figuren.map((f, i) => (this.getrennt && i !== this.aktiv ? nurWarten(paar[f.wer]) : paar[f.wer]));
    this.figuren.forEach((f, i) => {
      const { links, rechts, neu } = eingaben[i];
      f.will = links === rechts ? 0 : rechts ? 1 : -1;
      if (neu.pfiff) this.melde('pfiff', f, { wer: f.wer });
    });
    this.figuren.forEach((f, i) => this.bewegeFigur(f, eingaben[i], true));
  }

  /** Mitten im Level: Eine Person spielt mit dieser Figur weiter und kann ab jetzt wechseln. */
  spieleAllein(wer: Wer): void {
    if (!this.zuZweit) return;
    this.zuZweit = false;
    // Vor dem Treffen lässt sich nur die erste Figur spielen.
    if (!this.getrennt) this.aktiv = Math.max(0, this.figuren.findIndex((f) => f.wer === wer));
  }

  wechsle(): void {
    if (this.figuren.length < 2 || this.getrennt || this.zuZweit) return;
    this.aktiv = 1 - this.aktiv;
    this.figur.folgt = false;
    this.melde('wechsel', this.figur, { wer: this.figur.wer });
  }

  private pfeife(): void {
    this.melde('pfiff', this.figur, { wer: this.figur.wer });
    const andere = this.andere(this.figur);
    if (!andere || this.getrennt) return;
    andere.folgt = !andere.folgt;
    this.melde(andere.folgt ? 'folgt' : 'bleibt', andere, { wer: andere.wer });
  }

  /** Einfache Nachlaufregel: hin zur aktiven Figur, über Hindernisse und Lücken springen. */
  private folge(f: Figurkoerper): Eingabe {
    const ziel = this.figur;
    const dx = mitteX(ziel) - mitteX(f);
    const e: Eingabe = { ...RUHE, neu: { ...RUHE.neu } };
    if (f.haltung === 'kriechen') e.runter = !this.physik.passt(f, 'normal');
    if (Math.abs(dx) < 26) return e;
    const richtung = dx > 0 ? 1 : -1;
    e.rechts = richtung > 0;
    e.links = richtung < 0;
    const vorne: Rechteck = { x: richtung > 0 ? f.x + f.b : f.x - 4, y: f.y, b: 4, h: f.h };
    const versperrt = this.physik.feste(f, vorne).length > 0;
    if (versperrt && f.wer === 'muffin') {
      const spalt = { ...vorne, y: unten(f) - MASSE.kriechen.h, h: MASSE.kriechen.h };
      if (this.physik.feste(f, spalt).length === 0) e.runter = true;
    }
    const abgrund = !this.physik.traegt({ x: richtung > 0 ? f.x + f.b : f.x - 8, y: unten(f), b: 8, h: 10 }, f);
    const springt = (versperrt && !e.runter) || (abgrund && unten(ziel) <= unten(f) + 4);
    if (springt && f.aufBoden) e.neu.sprung = true;
    e.sprung = springt || f.vy < 0;
    return e;
  }

  // --- Figuren -----------------------------------------------------------------

  private bewegeFigur(f: Figurkoerper, e: Eingabe, gesteuert: boolean): void {
    f.popcorn = Math.max(0, f.popcorn - DT);
    f.rund = Math.max(0, f.rund - DT);
    f.kauZeit = Math.max(0, f.kauZeit - DT);
    if (f.gefangen > 0) return this.fluechte(f);

    if (gesteuert) this.waehleHaltung(f, e);
    let richtung = (e.rechts ? 1 : 0) - (e.links ? 1 : 0);
    if (richtung) f.blick = richtung > 0 ? 1 : -1;
    if (f.haltung === 'maennchen') richtung = 0;
    const w = this.daten.bewegung[f.wer];
    const tempo = (f.haltung === 'kriechen' ? w.kriechtempo : w.tempo) * (f.rund > 0 ? 0.5 : 1);
    f.vx = richtung * tempo;

    this.springe(f, e, w.sprung);
    this.zuegle(f);
    this.zoegere(f);
    this.fahreBoot(f, richtung);

    f.schiebt = false;
    this.physik.bewegeX(f, f.vx * DT);
    if (!f.schiebt) f.druck = 0;
    f.vy = Math.min(320, f.vy + this.daten.bewegung.schwerkraft * DT);
    const vorher = f.aufBoden;
    this.physik.faelle(f, f.vy * DT);
    if (f.aufBoden && !vorher) this.melde('landet', f, { wer: f.wer });

    this.pruefeDeckung(f);
    if (gesteuert) {
      this.spuere(f, e);
      this.fresse(f, e);
    }
    if (f.haltung === 'maennchen') this.greife(f);
    const kante = this.karte.wasser(f);
    if (kante !== undefined && unten(f) > kante + 5) this.erwische(f, 'nass');
  }

  private waehleHaltung(f: Figurkoerper, e: Eingabe): void {
    let wunsch: Haltung = 'normal';
    if (f.wer === 'muffin' && e.runter && (f.aufBoden || f.haltung === 'kriechen')) wunsch = 'kriechen';
    if (f.wer === 'brownie' && e.hoch && !e.sprung && (f.aufBoden || f.haltung === 'maennchen')) wunsch = 'maennchen';
    if (wunsch !== f.haltung) this.physik.aendereHaltung(f, wunsch);
  }

  private springe(f: Figurkoerper, e: Eingabe, kacheln: number): void {
    f.seitBoden = f.aufBoden ? 0 : f.seitBoden + DT;
    f.sprungWunsch = e.neu.sprung ? 0 : f.sprungWunsch + DT;
    if (f.sprungWunsch < 0.12 && f.seitBoden < 0.09 && f.haltung === 'normal') {
      const hoch = f.rund > 0 ? 1 : kacheln + (f.popcorn > 0 ? this.daten.bewegung.popcornSprung : 0);
      f.vy = -Math.sqrt(2 * this.daten.bewegung.schwerkraft * (hoch * KACHEL + SPRUNG_ZUGABE));
      f.seitBoden = f.sprungWunsch = 1;
      f.aufBoden = false;
      f.traeger = undefined;
      if (f.blatt) {
        f.blatt = false;
        this.legeBlatt(f.blattHeim!, { x: mitteX(f) - 12, y: unten(f) - 7 });
      }
      this.melde('sprung', f, { wer: f.wer });
    }
    if (!e.sprung && f.vy < -110) f.vy = -110;
  }

  /** Muffin geht ohne Deckung nur ein Stück weit. */
  private zuegle(f: Figurkoerper): void {
    if (f.wer !== 'muffin') return;
    const b = this.hole('brownie');
    const nah = b && Math.hypot(mitteX(b) - mitteX(f), unten(b) - unten(f)) <= this.daten.bewegung.naeheKacheln * KACHEL;
    const imBoot = f.traeger instanceof Brocken && f.traeger.boot;
    if (f.deckung || nah || imBoot || this.level.zeit) {
      f.anker = mitteX(f);
      f.mutlos = false;
      return;
    }
    const weg = mitteX(f) + f.vx * DT - f.anker;
    const zuWeit = Math.abs(weg) > this.level.mut * KACHEL && Math.sign(weg) === Math.sign(f.vx);
    if (zuWeit) {
      f.vx = 0;
      if (!f.mutlos) this.melde('mutlos', f, { wer: f.wer });
    }
    f.mutlos = zuWeit || (f.mutlos && f.vx === 0);
  }

  /** Im Einführungslevel: Muffin betritt den hohlen Boden nicht, bevor er geschaut hat. */
  private zoegere(f: Figurkoerper): void {
    if (f.wer === 'brownie') return this.warteAufBlick(f);
    const grenze = this.level.erstSchauen;
    if (grenze === undefined || f.wer !== 'muffin') return;
    const davor = mitteX(f) <= grenze * KACHEL;
    const halt = !this.geschaut && davor && mitteX(f) + f.vx * DT > grenze * KACHEL;
    if (halt && !f.zoegert) this.melde('erst_schauen', f, { wer: f.wer });
    if (halt) f.vx = 0;
    f.zoegert = halt;
  }

  private warteAufBlick(f: Figurkoerper): void {
    const halt = wartetAufBlick(this, f, f.vx * DT);
    // Ohne Namen, denn das geht beide an.
    if (halt && !f.zoegert) this.melde('blick_noetig', f);
    if (halt) f.vx = 0;
    f.zoegert = halt;
  }

  private fahreBoot(f: Figurkoerper, richtung: number): void {
    const boot = f.traeger;
    if (!(boot instanceof Brocken) || !boot.boot || richtung === 0 || !f.aufBoden) return;
    const gefahren = this.physik.bewegeX(boot, richtung * this.daten.bewegung.boottempo * DT);
    if (Math.abs(gefahren) > 0.01) f.vx = 0;
  }

  private pruefeDeckung(f: Figurkoerper): void {
    const kopf: Rechteck = { x: mitteX(f) - 3, y: unten(f) - 34, b: 6, h: 26 };
    const haus = this.haeuser.find((h) => trifft({ x: mitteX(f) - 1, y: f.y, b: 2, h: f.h }, h));
    f.deckung =
      f.blatt ||
      haus !== undefined ||
      this.karte.feste(kopf).some((r) => trifft(r, kopf)) ||
      this.karte.bretter(kopf).some((r) => trifft(r, kopf)) ||
      this.stege.some((s) => s.da && trifft(s, kopf));
    if (haus && f.aufBoden) {
      const neu = { x: mitteX(haus), y: unten(f) };
      if (Math.abs(f.rueckzug.x - neu.x) > 1) this.melde('haus', haus);
      f.rueckzug = neu;
    }
  }

  private spuere(f: Figurkoerper, e: Eingabe): void {
    const still = Math.abs(f.vx) < 1 && f.aufBoden;
    if (!e.sinn || !still) {
      f.sinnZeit = 0;
      return;
    }
    if (f.wer === 'muffin' && !f.deckung) {
      if (f.sinnZeit === 0) this.melde('braucht_deckung', f, { wer: f.wer });
      f.sinnZeit = DT;
      return;
    }
    const vorher = f.sinnZeit;
    f.sinnZeit += DT;
    if (vorher < SINN_DAUER && f.sinnZeit >= SINN_DAUER) {
      if (f.wer === 'muffin') {
        this.sondiert = this.daten.bewegung.sichtSekunden;
        this.geschaut = true;
        this.melde('sondiert', f, { wer: f.wer });
      } else this.schnuppere(f);
    }
  }

  private schnuppere(f: Figurkoerper): void {
    const weite = this.daten.bewegung.schnupperKacheln * KACHEL;
    const stoerer = this.brocken.filter((b) => !b.weg && b.werte.duftet);
    const riechbar = (x: number, y: number): boolean =>
      Math.hypot(x - mitteX(f), y - f.y) < weite &&
      !stoerer.some((s) => Math.hypot(x - mitteX(s), y - s.y) < s.werte.duftet! * KACHEL);
    const quellen = [
      ...this.duftmarken.map((d) => ({ ...d, art: 'spur' })),
      ...this.funde.filter((d) => d.art === 'leckerli' && !d.weg).map((d) => ({ x: mitteX(d), y: d.y + 4, art: 'leckerli' })),
      ...this.pflanzen.filter((p) => p.nach === 0 && this.daten.pflanzen[p.art].giftig).map((p) => ({ x: mitteX(p), y: p.y, art: 'gift' })),
    ];
    this.gerochen = quellen.filter((q) => riechbar(q.x, q.y));
    this.geschnuppert = this.daten.bewegung.sichtSekunden;
    const gestoert = stoerer.some((s) => Math.hypot(mitteX(f) - mitteX(s), f.y - s.y) < weite);
    this.melde(gestoert ? 'fenchelnase' : this.gerochen.length ? 'geschnuppert' : 'riecht_nichts', f, { wer: f.wer });
  }

  private fresse(f: Figurkoerper, e: Eingabe): void {
    const will = this.level.zeit ? e.fressen : e.neu.fressen;
    if (!will || f.kauZeit > 0) return;
    const maul: Rechteck = { x: f.blick > 0 ? f.x + f.b / 2 : f.x - 10, y: f.y - 2, b: f.b / 2 + 10, h: f.h + 4 };
    const pflanze = this.pflanzen.find((p) => p.nach === 0 && trifft(p, maul));
    if (pflanze) return this.pflueckeAb(f, pflanze);
    const futter = this.brocken
      .filter((b) => !b.weg && !b.steckt && !b.boot && trifft(b, maul))
      .sort((a, b) => Math.abs(mitteX(a) - mitteX(f)) - Math.abs(mitteX(b) - mitteX(f)))[0];
    if (!futter) return;
    futter.beiss();
    if (!futter.weg) this.physik.rueckeFrei(futter, f);
    f.kauZeit = futter.werte.bissSekunden;
    this.melde(futter.weg ? 'weggefressen' : 'biss', futter, { wer: f.wer });
    if (futter.weg && futter.werte.nachschub) {
      this.bringeNach(futter);
      this.melde('kommt_wieder', f, { wer: f.wer });
    }
    if (futter.art === 'altheu' || (futter.art === 'heupfropf' && futter.stufe === 1)) this.melde('altes_heu', f, { wer: f.wer });
  }

  private pflueckeAb(f: Figurkoerper, p: Pflanze): void {
    const art = this.daten.pflanzen[p.art];
    p.nach = 18;
    f.kauZeit = 0.22;
    if (art.giftig) {
      this.punkte = Math.floor(this.punkte / 2);
      f.ernte = Math.floor(f.ernte / 2);
      this.melde('bauchweh', f, { wer: f.wer });
      return this.erwische(f, 'gift');
    }
    this.punkte += art.punkte;
    f.ernte += art.punkte;
    this.melde('ernte', p, { wert: art.punkte, wer: f.wer });
    if (!art.blaeht) return;
    f.kleeZeiten = [...f.kleeZeiten.filter((z) => this.zeit - z < 5), this.zeit];
    if (f.kleeZeiten.length >= 3) {
      f.rund = 5;
      f.kleeZeiten = [];
      this.melde('kugelrund', f, { wer: f.wer });
    }
  }

  /** Brownie holt mit den Pfoten, was über ihr hängt oder liegt. */
  private greife(f: Figurkoerper): void {
    const pfoten: Rechteck = { x: mitteX(f) - 10, y: f.y - 16, b: 20, h: 18 };
    for (const b of this.brocken) {
      if (b.weg || b.steckt || b.faelltDurch || !(b.haengt || b.aufBoden) || !trifft(b, pfoten)) continue;
      b.haengt = false;
      b.faelltDurch = true;
      b.vx = f.blick * 55;
      b.vy = -40;
      this.melde('geholt', b, { wer: f.wer });
    }
    for (const s of this.schalter) if (s.art === 'hebel' && !s.an && trifft(s, pfoten)) this.schalte(s);
  }

  erwische(f: Figurkoerper, wodurch: string): void {
    if (f.gefangen > 0) return;
    f.gefangen = 0.9;
    if (f.wer === 'muffin') this.raeumeBlaetterHeim(f);
    this.erwischt++;
    this.melde('erwischt', f, { wer: f.wer });
    this.melde(wodurch, f, { wer: f.wer });
  }

  private fluechte(f: Figurkoerper): void {
    f.gefangen -= DT;
    if (f.gefangen > 0) return;
    f.gefangen = 0;
    f.haltung = 'normal';
    f.b = MASSE.normal.b;
    f.h = MASSE.normal.h;
    f.x = f.rueckzug.x - f.b / 2;
    f.y = f.rueckzug.y - f.h;
    f.vx = f.vy = 0;
    f.traeger = undefined;
    f.anker = f.rueckzug.x;
    f.folgt = false;
    this.melde('zurueck', f, { wer: f.wer });
  }

  // --- Futter und Schalter -------------------------------------------------------

  private bewegeBrocken(): void {
    for (const b of this.brocken) {
      if (b.weg || b.haengt || b.steckt) continue;
      const kante = this.karte.wasser(b);
      if (kante !== undefined && unten(b) >= kante) {
        if (b.werte.bootAb !== undefined) {
          if (!b.schwimmt) this.melde('platsch', b);
          b.schwimmt = true;
          b.y = kante - 4;
          b.vx = b.vy = 0;
          this.treibe(b);
          continue;
        }
        if (unten(b) > kante + 6) {
          this.melde('platsch', b);
          this.bringeNach(b);
          continue;
        }
      }
      b.schwimmt = false;
      if (b.vx) {
        const weit = this.physik.bewegeX(b, b.vx * DT);
        // Rollendes prallt mit halbem Schwung ab, damit es in keiner Ecke festliegt.
        if (Math.abs(weit) < Math.abs(b.vx * DT) - 0.01) b.vx = b.werte.rollt && Math.abs(b.vx) > 30 ? -b.vx / 2 : 0;
      }
      b.vy = Math.min(300, b.vy + this.daten.bewegung.schwerkraft * DT);
      const vorher = b.aufBoden;
      this.physik.faelle(b, b.vy * DT);
      if (b.aufBoden) {
        if (!vorher) this.melde('plumps', b);
        b.faelltDurch = false;
        if (!b.werte.rollt) b.vx = 0;
        if (b.werte.steckt) this.physik.kippe(b);
      }
      if (b.werte.steckt && b.stufe === 0 && !b.aufBoden) {
        const loch = this.loecher.find((l) => trifft(l, b) && !this.brocken.some((c) => c.steckt && trifft(c, l)));
        if (loch) {
          b.steckt = true;
          b.x = loch.x;
          b.y = loch.y;
          b.vx = b.vy = 0;
          this.melde('steckt', b);
        }
      }
    }
    for (const v of [...this.versunken]) {
      v.in -= DT;
      if (v.in > 0) continue;
      this.versunken.splice(this.versunken.indexOf(v), 1);
      // Nachschub hängt nie: So kommt auch heran, wer allein auf dieser Seite ist.
      this.legeHin(v.art, v.spalte, v.zeile, false);
      this.melde('nachschub', this.brocken[this.brocken.length - 1]);
    }
  }

  /** Ein verlassenes Boot treibt langsam an das Ufer, auf dessen Seite die gespielte Figur ist. Zu zweit zu der, die wartet. */
  private treibe(b: Brocken): void {
    const drin = this.figuren.filter((f) => f.traeger === b);
    if (drin.length) b.zuletzt = drin;
    b.leer = drin.length ? 0 : b.leer + DT;
    if (!b.boot || b.leer <= this.daten.bewegung.treibtNach) return;
    const ziel = this.zuZweit ? wartetAmUfer(this, b) : this.figur;
    if (!ziel) return;
    const weg = mitteX(ziel) - mitteX(b);
    this.physik.bewegeX(b, Math.sign(weg) * Math.min(Math.abs(weg), this.daten.bewegung.treibtempo * DT));
  }

  /** Verlorenes Futter liegt kurz darauf wieder heil an seinem ersten Platz. */
  bringeNach(b: Brocken): void {
    b.weg = true;
    const ort = this.herkunft.get(b)!;
    this.versunken.push({ b, art: b.art, spalte: ort.spalte, zeile: ort.zeile, in: this.daten.bewegung.nachschubSekunden });
  }

  private schalte(s: Schalter): void {
    s.an = true;
    this.melde('schaltet', s);
  }

  private werteSchalterAus(): void {
    for (const s of this.schalter) {
      if (s.art === 'platte') {
        const last =
          this.brocken.filter((b) => !b.weg && b.aufBoden && trifft(b, s)).reduce((n, b) => n + b.jetzt.gewicht, 0) +
          this.figuren.filter((f) => f.aufBoden && f.gefangen === 0 && trifft(f, s)).length;
        const an = last >= s.noetig;
        if (an !== s.an) this.melde(an ? 'platte_an' : 'platte_aus', s);
        s.an = an;
      } else if (!s.an) {
        if ((s.art === 'riegel' || s.art === 'station') && this.figuren.some((f) => trifft(f, s))) this.schalte(s);
        const treffer = s.art === 'ziel' && this.brocken.find((b) => !b.weg && b.werte.rollt && trifft(b, s));
        if (treffer) {
          // Die Gurke bleibt in der Glocke, sonst läge sie später im Weg.
          treffer.weg = true;
          this.schalte(s);
        }
      }
    }
    for (const g of this.gatter) {
      if (rastetEin(this, g)) {
        g.rastet = true;
        this.melde('rastet', this.gatterRechteck(g, 0));
      }
      const auf = g.rastet || this.istAn(g.ziffer);
      const r = this.gatterRechteck(g, 0);
      if (!auf && g.offen > 0 && [...this.figuren, ...this.brocken.filter((b) => !b.weg)].some((k) => trifft(k, r))) continue;
      const neu = Math.max(0, Math.min(1, g.offen + (auf ? DT / GATTER_AUF : -DT / GATTER_ZU)));
      if (neu > 0 && g.offen === 0) this.melde('gatter', r);
      g.offen = neu;
    }
    for (const s of this.stege) {
      const da = this.istAn(s.ziffer);
      if (da && !s.da) this.melde('steg', s);
      s.da = da;
    }
    for (const r of this.roboter) if (r.an && this.schalter.some((s) => s.art === 'station' && s.an)) {
      r.an = false;
      this.melde('roboter_aus', r);
    }
  }

  private istAn(ziffer: string): boolean {
    const quellen = Object.entries(this.level.verbindungen ?? {}).filter(([, ziele]) => ziele.includes(ziffer));
    return quellen.length > 0 && quellen.every(([c]) => this.schalter.filter((s) => s.zeichen === c).every((s) => s.an));
  }

  gatterRechteck(g: Gatter, offen = g.offen): Rechteck {
    return { x: g.x, y: g.oben, b: KACHEL - 6, h: (g.unten - g.oben) * (1 - offen) };
  }

  /** Hohle Böden brechen unter Figuren kurz nach dem Betreten ein. */
  private boeden(): void {
    for (const f of this.figuren) {
      if (!f.aufBoden) continue;
      const fuss: Rechteck = { x: mitteX(f) - 3, y: unten(f), b: 6, h: 2 };
      for (const { spalte, zeile } of this.karte.hohle(fuss)) {
        this.karte.eingebrochen.set(`${spalte},${zeile}`, 3.5);
        this.melde('bricht', { x: spalte * KACHEL, y: zeile * KACHEL, b: KACHEL, h: KACHEL });
      }
    }
  }

  /** Ist eine Figur in der Grube unter diesem Boden? Der Umkreis deckt auch breitere Gruben ab. */
  private sitztUnter(spalte: number, zeile: number): boolean {
    return this.figuren.some((f) => Math.abs(mitteX(f) / KACHEL - spalte - 0.5) < 4 && unten(f) > zeile * KACHEL + EPS);
  }

  private sammle(): void {
    for (const p of this.pflanzen) p.nach = Math.max(0, p.nach - DT);
    for (const d of this.funde) {
      if (d.weg) continue;
      this.holeHeim(d);
      const f = this.figuren.find((g) => g.gefangen === 0 && trifft(g, d));
      if (!f) continue;
      if (d.art === 'blatt') {
        if (f.wer !== 'muffin' || f.blatt || !f.aufBoden || f.seitBoden > 0) continue;
        f.blatt = true;
        f.blattHeim = d.heim;
      }
      d.weg = true;
      this.melde(d.art, d, { wer: f.wer });
      if (d.art === 'leckerli') for (const g of this.figuren) g.popcorn = this.daten.bewegung.popcornSekunden;
    }
  }

  /** Ein abgeworfenes Blatt, das Muffin zurücklässt, liegt nach kurzer Zeit wieder am ersten Platz. */
  private holeHeim(d: Fundstueck): void {
    if (!d.heim || d.x === d.heim.x) return;
    const m = this.hole('muffin');
    const nah = m !== undefined && Math.abs(mitteX(m) - mitteX(d)) < 3 * KACHEL;
    d.verlassen = nah ? 0 : (d.verlassen ?? 0) + DT;
    if (d.verlassen < this.daten.bewegung.blattHeimSekunden) return;
    Object.assign(d, d.heim);
    this.melde('nachschub', d);
  }

  private pruefeTreffen(): void {
    if (!this.getrennt) return;
    const [a, b] = this.figuren;
    if (Math.abs(mitteX(a) - mitteX(b)) > 34 || Math.abs(unten(a) - unten(b)) > 6) return;
    this.getrennt = false;
    this.melde('treffen', b, { wer: b.wer });
    this.wechsle();
  }

  private pruefeZiel(): void {
    if (this.level.zeit) {
      if (this.zeit >= this.level.zeit) this.beende();
    } else if (alleAmZiel(this)) this.beende();
  }

  private beende(): void {
    this.fertig = true;
    this.melde('fertig', this.ziele[0] ?? this.figur);
  }

  zaehle(art: 'salat' | 'leckerli'): { da: number; alle: number } {
    const liste = this.funde.filter((d) => d.art === art);
    return { da: liste.filter((d) => d.weg).length, alle: liste.length };
  }
}
