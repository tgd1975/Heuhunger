import { Brocken } from './Brocken';
import { Figurkoerper, MASSE } from './Figurkoerper';
import { mitteX, trifft, unten } from './geometrie';
import type { Haltung, Rechteck } from './typen';
import type { Welt } from './Welt';
import { haeltDagegen } from './ZuZweit';

type Koerper = Figurkoerper | Brocken;
const EPS = 0.01;
const DRUCK_BIS_MELDUNG = 0.7;

/** Zusammenstöße, Schieben und Tragen. Alle Körper sind achsenparallele Rechtecke. */
export class Physik {
  constructor(private readonly welt: Welt) {}

  /** Alles rundum Feste im Bereich. Was `k` schon berührt, zählt nicht, damit nichts stecken bleibt. */
  feste(k: Rechteck | undefined, bereich: Rechteck): Rechteck[] {
    const { karte, gatter, brocken } = this.welt;
    // Von unten springt man durch Karotten durch, sonst versperren sie einen Aufstieg.
    const steigt = k instanceof Figurkoerper && k.vy < 0;
    const liste: Rechteck[] = [
      ...karte.feste(bereich),
      // Auch ein offenes Gatter lässt kein Futter durch, nur der Spalt darunter. Sonst käme es auf die falsche Seite.
      ...gatter.map((g) => this.welt.gatterRechteck(g, k instanceof Brocken ? 0 : g.offen)).filter((r) => r.h > 0),
      ...brocken.filter((b) => b !== k && !b.weg && !b.steckt && !b.haengt && !b.boot && !(steigt && b.werte.steckt)),
    ];
    return liste.filter((r) => trifft(r, bereich) && !(k && trifft(r, k)));
  }

  /** Einseitige Flächen, auf denen `k` stehen kann, wenn es von oben kommt. */
  private flaechen(k: Koerper, bereich: Rechteck): { r: Rechteck; ding?: object }[] {
    const w = this.welt;
    const liste: { r: Rechteck; ding?: object }[] = [];
    if (!(k instanceof Brocken && k.faelltDurch)) {
      for (const r of w.karte.bretter(bereich)) liste.push({ r });
      for (const s of w.stege) if (s.da) liste.push({ r: s });
    }
    for (const b of w.brocken) if (b !== k && !b.weg && (b.steckt || b.boot)) liste.push({ r: b, ding: b });
    if (k instanceof Figurkoerper) {
      for (const r of w.roboter) liste.push({ r, ding: r });
      if (k.wer === 'muffin') {
        const brownie = w.hole('brownie');
        if (brownie && brownie.gefangen === 0) liste.push({ r: brownie, ding: brownie });
      }
    }
    return liste;
  }

  /** Verschiebt waagrecht und liefert die zurückgelegte Strecke. */
  bewegeX(k: Koerper, dx: number): number {
    if (Math.abs(dx) < 1e-6) return 0;
    const start = k.x;
    const ziel: Rechteck = { x: Math.min(k.x, k.x + dx), y: k.y, b: k.b + Math.abs(dx), h: k.h };
    let weg = dx;
    for (const r of this.feste(k, ziel)) {
      if (weg !== 0 && k instanceof Figurkoerper && r instanceof Brocken && k.aufBoden) weg = this.schiebe(k, r, weg);
      weg = dx > 0 ? Math.min(weg, Math.max(0, r.x - (k.x + k.b))) : Math.max(weg, Math.min(0, r.x + r.b - k.x));
    }
    k.x += weg;
    this.nimmMit(k, k.x - start);
    return k.x - start;
  }

  /** Versucht, Futter vor der Figur herzuschieben. Liefert die mögliche Strecke der Figur. */
  private schiebe(f: Figurkoerper, b: Brocken, dx: number): number {
    if (!b.werte.schiebbar || b.schwimmt) return dx;
    f.schiebt = true;
    if (this.welt.zuZweit) {
      if (haeltDagegen(this.welt, f, b, dx)) {
        this.druecke(f, b, 'klemmt');
        return dx;
      }
      // Schieben beide, soll es nicht doppelt so schnell gehen.
      if (b.geschobenUm === this.welt.zeit) return dx;
    }
    if (b.werte.zuZweit && b.stufe === 0 && !this.hilft(f, dx)) {
      this.druecke(f, b, 'zu_schwer');
      return dx;
    }
    if (b.werte.rollt) {
      if (b.vx === 0 && this.bewegeX(b, Math.sign(dx) * 0.05) !== 0) {
        if (b.aufBoden) this.welt.melde('rollt', b);
        b.vx = Math.sign(dx) * 90;
      }
      return dx;
    }
    b.geschobenUm = this.welt.zeit;
    const tempo = this.welt.daten.bewegung.schiebetempo / 60;
    const schub = this.bisRast(b, Math.sign(dx) * Math.min(Math.abs(dx), tempo));
    if (schub === 0) return 0;
    if (Math.abs(this.bewegeX(b, schub)) < EPS) this.druecke(f, b, 'klemmt');
    else f.druck = 0;
    return schub;
  }

  /** Meldet einmal, wenn eine Figur eine Weile vergeblich schiebt. */
  private druecke(f: Figurkoerper, b: Brocken, art: string): void {
    const vorher = f.druck;
    f.druck += 1 / 60;
    if (vorher < DRUCK_BIS_MELDUNG && f.druck >= DRUCK_BIS_MELDUNG) this.welt.melde(art, b, { wer: f.wer });
  }

  /** Mitten auf einer Platte, die es allein hält, rastet Futter ein und braucht einen Moment Nachdruck. */
  private bisRast(b: Brocken, schub: number): number {
    const platte = this.welt.schalter.find((s) => s.art === 'platte' && trifft(s, b) && b.jetzt.gewicht >= s.noetig);
    if (!platte) return schub;
    const rest = mitteX(platte) - mitteX(b);
    if (Math.abs(rest) < EPS) {
      b.rast -= 1 / 60;
      return b.rast > 0 ? 0 : schub;
    }
    if (Math.sign(rest) !== Math.sign(schub) || Math.abs(rest) > Math.abs(schub)) return schub;
    b.rast = this.welt.daten.bewegung.rastSekunden;
    return rest;
  }

  /** Steht die andere Figur dicht hinter oder neben der schiebenden? Zu zweit muss sie auch wirklich mitschieben. */
  private hilft(f: Figurkoerper, dx: number): boolean {
    const g = this.welt.andere(f);
    if (!g || !g.aufBoden || Math.abs(unten(g) - unten(f)) > 4) return false;
    if (this.welt.zuZweit && g.will !== Math.sign(dx)) return false;
    const dahinter = (mitteX(f) - mitteX(g)) * Math.sign(dx);
    return dahinter > -8 && dahinter < 48;
  }

  private nimmMit(traeger: object, dx: number): void {
    if (Math.abs(dx) < 1e-6) return;
    for (const f of this.welt.figuren) if (f !== traeger && f.traeger === traeger) this.bewegeX(f, dx);
  }

  /** Bewegt eine Trägerfläche ohne eigene Kollision (Roboter) samt Mitfahrenden. */
  trage(traeger: object, dx: number): void {
    this.nimmMit(traeger, dx);
  }

  faelle(k: Koerper, dy: number): void {
    k.aufBoden = false;
    if (k instanceof Figurkoerper) k.traeger = undefined;
    if (dy < 0) {
      const ziel: Rechteck = { x: k.x, y: k.y + dy, b: k.b, h: k.h - dy };
      let weg = dy;
      for (const r of this.feste(k, ziel)) weg = Math.max(weg, Math.min(0, r.y + r.h - k.y));
      if (weg > dy) k.vy = 0;
      k.y += weg;
      return;
    }
    const fuss = unten(k);
    const ziel: Rechteck = { x: k.x, y: k.y, b: k.b, h: k.h + dy + EPS * 2 };
    let weg = dy;
    let auf: object | undefined;
    let steht = false;
    const pruefe = (r: Rechteck, ding?: object): void => {
      const platz = r.y - fuss;
      if (platz < -EPS || platz > weg + EPS) return;
      weg = Math.max(0, platz);
      auf = ding;
      steht = true;
    };
    for (const r of this.feste(k, ziel)) pruefe(r, r instanceof Brocken ? r : undefined);
    for (const { r, ding } of this.flaechen(k, ziel)) if (trifft({ x: r.x, y: r.y, b: r.b, h: Math.max(r.h, 2) }, ziel)) pruefe(r, ding);
    k.y += weg;
    if (steht) {
      k.vy = 0;
      k.aufBoden = true;
      if (k instanceof Figurkoerper) k.traeger = auf;
    }
  }

  /** Liegt die Mitte über der Kante, rutscht das Stück hinunter, statt halb in der Luft zu hängen. */
  kippe(b: Brocken): void {
    const y = unten(b);
    const haelt = (x: number): boolean => this.traegt({ x: x - 1, y, b: 2, h: 2 }, b);
    if (!b.aufBoden || haelt(mitteX(b))) return;
    const links = haelt(b.x + 1);
    const rechts = haelt(b.x + b.b - 1);
    if (links !== rechts) this.bewegeX(b, links ? 1 : -1);
  }

  /** Gibt es im Bereich irgendetwas, worauf man stehen kann? */
  traegt(bereich: Rechteck, k: Koerper): boolean {
    return this.feste(undefined, bereich).length > 0 || this.flaechen(k, bereich).some(({ r }) => trifft(r, bereich));
  }

  private stelle(f: Figurkoerper, haltung: Haltung): Rechteck | undefined {
    const { b, h } = MASSE[haltung];
    const frei = [0, 2, -2, 4, -4, 6, -6]
      .map((versatz): Rechteck => ({ x: mitteX(f) - b / 2 + versatz, y: unten(f) - h, b, h }))
      .filter((r) => this.feste(f, r).length === 0);
    // Wer sich schmal macht, soll dabei nicht von der Kante rutschen.
    return frei.find((r) => !f.aufBoden || this.traegt({ x: r.x, y: unten(f), b: r.b, h: 2 }, f)) ?? frei[0];
  }

  passt(f: Figurkoerper, haltung: Haltung): boolean {
    return this.stelle(f, haltung) !== undefined;
  }

  aendereHaltung(f: Figurkoerper, haltung: Haltung): boolean {
    const r = this.stelle(f, haltung);
    if (!r) return false;
    const lift = r.y - f.y;
    const oben = this.welt.figuren.find((g) => g.traeger === f);
    if (oben && lift < 0) {
      const ziel: Rechteck = { x: oben.x, y: oben.y + lift, b: oben.b, h: oben.h };
      if (this.feste(oben, ziel).length > 0) return false;
    }
    f.x = r.x;
    f.y = r.y;
    f.b = r.b;
    f.h = r.h;
    f.haltung = haltung;
    if (oben) oben.y += lift;
    return true;
  }

  /** Schiebt ein gewachsenes Stück so weit zur Seite, dass es in nichts steckt. */
  rueckeFrei(b: Brocken, f: Figurkoerper): void {
    if (trifft(b, f)) b.x = mitteX(b) > mitteX(f) ? f.x + f.b : f.x - b.b;
    const steckt = (r: Rechteck): boolean => this.welt.karte.feste(r).some((s) => trifft(s, r));
    const start = b.x;
    for (let d = 0; d <= 20; d++) {
      for (const s of [d, -d]) {
        if (!steckt({ x: start + s, y: b.y, b: b.b, h: b.h })) {
          b.x = start + s;
          return;
        }
      }
    }
  }
}
