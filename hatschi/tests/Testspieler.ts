import type { Blase } from '../src/welt/blasen/Blase';
import type { Grosser } from '../src/welt/gegner/Grosser';
import { Oberlurch } from '../src/welt/gegner/Oberlurch';
import { Sockenkoenig } from '../src/welt/gegner/Sockenkoenig';
import type { Spielfigur } from '../src/welt/Spielfigur';
import { NICHTS, type Eingabe, type Wer } from '../src/welt/typen';
import type { Welt } from '../src/welt/Welt';
import { Wegweiser, type Flaeche, type Weg } from './Wegweiser';

type Punkt = { x: number; y: number };

/** So weit fliegt eine Blase, mit etwas Reserve. */
const WEIT: Record<Wer, number> = { muffin: 62, brownie: 42 };
/** So viele Blasen müssen kleben, bevor er hineinspringt. */
const GENUG: Record<Wer, number> = { muffin: 6, brownie: 4 };
const GREIFHOEHE: Record<Wer, number> = { muffin: 60, brownie: 70 };

/** Spielt ein Level über dieselben Eingaben wie ein Mensch: hingehen, anniesen, hineinspringen. */
export class Testspieler {
  private readonly weg: Wegweiser;
  private vorher: Eingabe = NICHTS;
  /** Wohin der laufende Sprung geht */
  private landung?: Flaeche;
  private federziel?: Flaeche;
  private fallziel?: Flaeche;
  /** Wohin er vor dem Sprung eines Großen davonläuft */
  private flucht?: number;
  /** Schritte, seit er zuletzt wo gestanden ist */
  private inDerLuft = 0;
  private holtAus = false;
  private greiftAn = false;
  /** Springt gerade hinauf, um dort zu niesen */
  private springtAn = false;

  constructor(
    private readonly welt: Welt,
    private readonly wer: Wer,
  ) {
    this.weg = new Wegweiser(welt.karte, wer);
  }

  druecke(): Eingabe {
    const e = { ...NICHTS, neu: { sprung: false, niesen: false } };
    const f = this.welt.figur(this.wer)!;
    if (f.zustand === 'huelle') e.sprung = !this.vorher.sprung;
    else if (f.zustand === 'frei') this.entscheide(f, e);
    e.neu.sprung = e.sprung && !this.vorher.sprung;
    e.neu.niesen = e.niesen && !this.vorher.niesen;
    this.vorher = e;
    return e;
  }

  private entscheide(f: Spielfigur, e: Eingabe): void {
    if (!f.amBoden) return this.fliege(f, e);
    this.landung = this.fallziel = undefined;
    this.springtAn = false;
    this.inDerLuft = 0;
    const hier = this.weg.unter(f.x, f.y);
    const beute = this.volleBlase(f);
    const gegner = this.naechster(f, this.welt.gegner.filter((g) => !g.gefangen && !g.gross));
    // Wer herankommt, wird angeniest, egal was gerade der Plan war.
    if (gegner && this.zieltAuf(f, gegner) && Math.abs(gegner.x - f.x) < WEIT[this.wer]) return this.niese(f, e, gegner);
    const grosser = this.welt.gegner.find((g) => g.gross) as Grosser | undefined;
    if (grosser && hier) return this.kaempfe(f, e, hier, grosser);
    if (hier && this.weicheAus(f, e, hier)) return;
    if (beute && hier) return this.holeBlase(f, e, hier, beute);
    if (gegner && hier) return this.jage(f, e, hier, gegner);
    const futter = this.naechster(f, this.welt.beute.futter);
    if (futter && hier) this.geheNach(f, e, hier, this.weg.unter(futter.x, futter.y), futter.x);
  }

  /** Was knapp über einem ist, kann einem gleich auf den Kopf fallen. */
  private weicheAus(f: Spielfigur, e: Eingabe, hier: Flaeche): boolean {
    const oben = this.welt.gegner.find((g) => !g.gefangen && g.art !== 'kluppe' && Math.abs(g.x - f.x) < 20 && g.y <= f.y - 9 && g.y > f.y - 34);
    if (!oben) return false;
    let seite = Math.sign(f.x - oben.x) || 1;
    if (f.x + seite * 16 < hier.von || f.x + seite * 16 > hier.bis) seite = -seite;
    this.lauf(e, seite * 9);
    return true;
  }

  // --- Ziele -------------------------------------------------------------------

  private volleBlase(f: Spielfigur): Blase | undefined {
    return this.naechster(f, this.welt.bad.blasen.filter((b) => b.inhalt.length && !b.fliegt));
  }

  private naechster<T extends Punkt>(f: Spielfigur, liste: T[]): T | undefined {
    const weit = (p: Punkt): number => Math.abs(p.x - f.x) + 2.5 * Math.abs(p.y - f.y);
    return [...liste].sort((a, b) => weit(a) - weit(b))[0];
  }

  private zieltAuf(f: Spielfigur, g: Punkt): boolean {
    return Math.abs(g.y - f.y) < 9;
  }

  private niese(f: Spielfigur, e: Eingabe, g: Punkt): void {
    const seite = Math.sign(g.x - f.x) || 1;
    if (f.blick !== seite) e[seite > 0 ? 'rechts' : 'links'] = true;
    else {
      e.niesen = !this.vorher.niesen;
      // Zu nah: beim Niesen zurückweichen geht nicht, also drüberspringen.
      if (Math.abs(g.x - f.x) < 16 && f.niespause > 6) e.sprung = true;
    }
  }

  /** Gegen einen Großen: Abstand halten, vollkleben, dann hineinspringen. */
  private kaempfe(f: Spielfigur, e: Eingabe, hier: Flaeche, g: Grosser): void {
    const dx = g.x - f.x;
    const seite = Math.sign(dx) || 1;
    const rand = seite > 0 ? f.x - hier.von : hier.bis - f.x;
    if (g instanceof Oberlurch && g.kommt) return this.weicheAufsBrett(f, e, hier, g);
    // Nur dort hineinspringen, wo auf der eigenen Seite etwas klebt
    const davor = this.welt.bad.blasen.some((b) => b.haftet === g && (b.x - g.x) * seite < -g.halb / 2);
    if (davor && (this.greiftAn || g.kleben >= GENUG[this.wer])) {
      this.greiftAn = true;
      this.lauf(e, dx);
      return;
    }
    this.greiftAn = false;
    const springt = (g instanceof Sockenkoenig || g instanceof Oberlurch) && (g.lage === 'duckt' || g.lage === 'springt');
    if (!springt) this.flucht = undefined;
    else if (this.flucht !== undefined || Math.abs(g.zielX - f.x) < 60) {
      // Einmal entscheiden: zur Wand, wenn hinter der Landung Platz ist, sonst unter ihm durch
      const platz = seite > 0 ? g.zielX - hier.von : hier.bis - g.zielX;
      this.flucht ??= g.zielX - (platz > 56 ? seite : -seite) * 50;
      const versperrt = g.lage === 'duckt' && Math.sign(this.flucht - f.x) === seite;
      return this.lauf(e, versperrt || Math.abs(this.flucht - f.x) < 4 ? 0 : this.flucht - f.x);
    }
    if (hier.y < g.y - 4) {
      // Wieder hinunter, dorthin, wo Platz ist
      const daneben = [g.x - seite * 64, g.x + seite * 64].find((x) => x > 24 && x < 296)!;
      return this.geheNach(f, e, hier, this.weg.unter(daneben, g.y - 2), daneben);
    }
    if (Math.abs(dx) < 60 && rand <= 14) {
      // In der Ecke: aufs Brett hinauf und über ihn drüber
      const oben = this.weg.flaechen.filter((a) => a.y < f.y && a.y > f.y - 90 && Math.abs((a.von + a.bis) / 2 - f.x) < 90).sort((a, b) => a.y - b.y)[0];
      if (oben) return this.geheNach(f, e, hier, oben, f.x);
    }
    if (Math.abs(dx) < 52 && rand > 14) return this.lauf(e, -dx);
    if (Math.abs(dx) > WEIT[this.wer] + 12) return this.lauf(e, dx);
    if (f.blick !== seite) return this.lauf(e, dx);
    e.niesen = !this.vorher.niesen;
  }

  /** Rollt er los, geht es aufs nächste Brett, und dort wird gewartet. */
  private weicheAufsBrett(f: Spielfigur, e: Eingabe, hier: Flaeche, g: Oberlurch): void {
    this.greiftAn = false;
    if (hier.y < g.y - 4) return this.lauf(e, Math.abs((hier.von + hier.bis) / 2 - f.x) > 6 ? (hier.von + hier.bis) / 2 - f.x : 0);
    const weit = (a: Flaeche): number => Math.max(a.von - f.x, f.x - a.bis, 0);
    const oben = this.weg.flaechen.filter((a) => a.y < hier.y && a.y > hier.y - 50).sort((a, b) => weit(a) - weit(b))[0];
    if (oben) this.geheNach(f, e, hier, oben, f.x);
  }

  private jage(f: Spielfigur, e: Eingabe, hier: Flaeche, g: Punkt): void {
    const dort = this.weg.unter(g.x, g.y);
    const hoch = f.y - g.y;
    const dx = g.x - f.x;
    // Was über einem hängt oder fliegt, wird im Sprung angeniest.
    if (dort === hier && hoch > 8 && hoch < 46 && Math.abs(dx) < WEIT[this.wer]) {
      if (Math.abs(dx) < 22) this.lauf(e, f.x + Math.sign(-dx || 1) * 16 > hier.von && f.x + Math.sign(-dx || 1) * 16 < hier.bis ? -dx || 9 : dx || -9);
      else if (Math.sign(dx) !== f.blick) this.lauf(e, dx);
      else if (!this.vorher.sprung) e.sprung = this.springtAn = true;
      return;
    }
    if (dort) this.geheNach(f, e, hier, dort, g.x);
  }

  private holeBlase(f: Spielfigur, e: Eingabe, hier: Flaeche, b: Blase): void {
    const greif = GREIFHOEHE[this.wer];
    const mitte = (a: Flaeche): number => Math.min(a.bis - 6, Math.max(a.von + 6, b.x));
    const passt = (a: Flaeche): boolean => a.y - b.y < greif && a.y - b.y > -4 && this.weg.freiHinauf(mitte(a), a.y, b.y);
    if (passt(hier) && b.x > hier.von - 24 && b.x < hier.bis + 24) {
      const dx = b.x - f.x;
      if (Math.abs(dx) > 12) this.lauf(e, dx);
      else {
        this.lauf(e, dx || 1);
        if (f.y - b.y > 20) e.sprung = !this.vorher.sprung && !this.gefahrOben(f);
      }
      return;
    }
    const gute = this.weg.flaechen.filter((a) => passt(a) && b.x > a.von - 24 && b.x < a.bis + 24);
    const ziel = gute.sort((a, c) => a.y - c.y)[0];
    if (ziel) this.geheNach(f, e, hier, ziel, b.x);
  }

  // --- Wege --------------------------------------------------------------------

  private lauf(e: Eingabe, dx: number): void {
    if (Math.abs(dx) > 1) e[dx > 0 ? 'rechts' : 'links'] = true;
  }

  private geheNach(f: Spielfigur, e: Eingabe, hier: Flaeche, dort: Flaeche | undefined, x: number): void {
    if (!dort) return;
    if (hier === dort) return this.lauf(e, Math.abs(x - f.x) > 3 ? x - f.x : 0);
    const weg = this.weg.naechster(hier, dort);
    if (weg?.art === 'springen') this.springe(f, e, weg);
    else if (weg?.art === 'fallen') {
      const kante = weg.kante! > 0 ? hier.bis : hier.von;
      if (Math.abs(kante - f.x) < 16 && this.untenBesetzt(kante + weg.kante! * 8, f.y)) return;
      this.fallziel = weg.ziel;
      this.lauf(e, weg.kante! * 9);
    }
    else if (weg?.art === 'federn') {
      this.federziel = weg.ziel;
      this.lauf(e, weg.feder! - f.x || 9);
    } else if (weg?.art === 'reiten') this.reite(f, e, hier, weg);
  }

  private springe(f: Spielfigur, e: Eingabe, { ziel, absprung }: Weg): void {
    const kosten = (x: number): number => Math.abs(x - f.x) + 1.5 * Math.max(0, ziel.von + 8 - x, x - ziel.bis + 8);
    // Nicht genau unter einer Kluppe hinaufspringen
    const kluppen = this.welt.gegner.filter((g) => g.art === 'kluppe' && !g.gefangen && g.y < f.y && g.y > f.y - 70);
    const frei = absprung!.filter((x) => !kluppen.some((g) => Math.abs(g.x - x) < 18));
    const ab = [...(frei.length ? frei : absprung!)].sort((p, q) => kosten(p) - kosten(q))[0];
    if (Math.abs(ab - f.x) > 3) return this.lauf(e, ab - f.x);
    if (this.vorher.sprung || this.gefahrOben(f)) return;
    e.sprung = true;
    this.landung = ziel;
  }

  /** Niemandem von unten in den Bauch springen. */
  private gefahrOben(f: Spielfigur): boolean {
    return this.welt.gegner.some((g) => !g.gefangen && g.art !== 'kluppe' && Math.abs(g.x - f.x) < 26 && g.y < f.y - 8 && g.y > f.y - 56);
  }

  /** Vor dem Hinunterlassen schauen, ob dort gerade jemand geht. */
  private untenBesetzt(x: number, y: number): boolean {
    return this.welt.gegner.some((g) => !g.gefangen && !g.gross && g.art !== 'kluppe' && Math.abs(g.x - x) < 24 && g.y > y + 8 && g.y < y + 60);
  }

  /** An die Wand niesen, warten, bis die Blase steigt, und mit gehaltener Taste darüberhüpfen. */
  private reite(f: Spielfigur, e: Eingabe, hier: Flaeche, { ziel }: Weg): void {
    const seite = ziel.von + ziel.bis < hier.von + hier.bis ? -1 : 1;
    const wand = seite < 0 ? hier.von : hier.bis;
    const blase = this.welt.bad.blasen
      .filter((b) => b.leer && !b.fliegt && Math.abs(b.x - wand) < 26 && b.y > f.y - 34)
      .sort((a, b) => a.y - b.y)[0];
    if (blase && f.y - blase.y > 18) {
      if (this.vorher.sprung) return;
      e.sprung = true;
      this.landung = ziel;
      this.lauf(e, seite);
      return;
    }
    if (blase) return;
    // Mit Blick zur Wand stehen bleiben heißt: von weiter innen herangehen.
    const weg = Math.abs(wand - f.x);
    if (weg < 20 || f.blick !== seite) this.holtAus = true;
    if (weg > 44) this.holtAus = false;
    if (this.holtAus) return this.lauf(e, -seite * 9);
    if (weg > 36) return this.lauf(e, seite * 9);
    e.niesen = !this.vorher.niesen;
  }

  private fliege(f: Spielfigur, e: Eingabe): void {
    const nah = this.welt.gegner.find((g) => !g.gefangen && this.zieltAuf(f, g) && Math.abs(g.x - f.x) < WEIT[this.wer] && Math.sign(g.x - f.x) === f.blick);
    if (nah) e.niesen = !this.vorher.niesen;
    // Hüpft er endlos auf Blasen unter der Decke, lässt er einmal los.
    if (++this.inDerLuft > 200) return;
    // Von einer Feder hochgeschleudert: dorthin steuern, wohin es gehen sollte.
    if (f.vy < -4 && this.federziel) this.landung = this.federziel;
    this.federziel = undefined;
    const l = this.landung;
    if (!l) {
      if (this.fallziel && f.vy > 0) {
        // Erst unter die Kante, dann hinein
        const z = this.fallziel;
        const drin = Math.min(z.bis - 8, Math.max(z.von + 8, f.x));
        if (Math.abs(drin - f.x) > 2) this.lauf(e, drin - f.x);
        return;
      }
      if (this.springtAn) {
        e.sprung = f.vy < 0;
        return;
      }
      const b = this.volleBlase(f);
      if (b && f.vy < 0) {
        e.sprung = true;
        this.lauf(e, b.x - f.x);
      }
      return;
    }
    e.sprung = true;
    const drin = Math.min(l.bis - 8, Math.max(l.von + 8, f.x));
    const blase = this.welt.bad.blasen.find((b) => b.leer && Math.abs(b.x - f.x) < 40 && b.y > f.y - 4 && b.y < f.y + 30);
    if (f.y > l.y && f.vy > 0 && blase) this.lauf(e, blase.x - f.x);
    else if (Math.abs(drin - f.x) > 2) this.lauf(e, drin - f.x);
  }
}
