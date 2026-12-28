import { Blase, draengle } from './Blase';
import { Kette } from './Kette';
import { beruehre, trifft } from './kontakt';
import type { Ort } from '../Karte';
import type { Gegner } from '../gegner/Gegner';
import type { Grosser } from '../gegner/Grosser';
import type { Spielfigur } from '../Spielfigur';
import type { Blasensorte, Eingabe } from '../typen';
import type { Welt } from '../Welt';
import { WERTE } from '../werte';

const W = WERTE.blase;

/** Alle Blasen: niesen, treiben, fangen, platzen. */
export class Blasenbad {
  readonly blasen: Blase[] = [];
  private nr = 0;

  constructor(private readonly welt: Welt) {}

  schritt(): void {
    for (const b of [...this.blasen]) {
      b.bewege(this.welt.karte);
      if (b.fliegt || b.alter < 3) this.fange(b);
      if (b.zuendung !== undefined && --b.zuendung <= 0) this.platze(b, b.kette);
      else if (b.leer && b.alter >= b.lebenszeit) this.platze(b);
      else if (b.inhalt.length && b.seitFang >= b.haelt) this.lassAus(b);
    }
    draengle(this.blasen);
  }

  niese(f: Spielfigur): void {
    const art = f.werte.blase as Blase['art'];
    const eigene = this.blasen.filter((b) => b.wer === f.wer && b.leer);
    if (eigene.length >= W[art].hoechstens) this.platze(eigene[0]);
    f.niespause = f.werte.niesPause;
    f.niespuffer = 0;
    const b = new Blase(this.nr++, f.wer, art, f.x + f.blick * 5, f.y - Math.max(f.hoehe / 2, 5) - 1, f.blick);
    if (f.shampoo > 0) Object.assign(b, { r: b.r + WERTE.fundstuecke.shampoo.radiusMehr, platz: b.platz + WERTE.fundstuecke.shampoo.platzMehr });
    this.blasen.push(b);
    this.welt.melde({ art: 'niest', wer: f.wer, x: f.x + f.blick * 9, y: b.y });
    this.fange(b);
  }

  /** Eine Blase, die von selbst hereinkommt. */
  besuch(sorte: Blasensorte, von: Ort, ziel?: Ort, zeichen?: string): Blase {
    const b = Blase.besuch(this.nr++, sorte, von, ziel, zeichen);
    this.blasen.push(b);
    this.welt.melde({ art: 'besuch', sorte, x: von.x, y: von.y });
    return b;
  }

  /** Steckt jemanden sofort in eine Blase, ohne Niesen. */
  packeEin(g: Gegner): void {
    const b = Blase.besuch(this.nr++, 'nies', { x: g.x, y: g.y - g.hoehe / 2 });
    b.platz = 1;
    this.blasen.push(b);
    this.nimmAuf(b, g);
  }

  /** Eine leere Hülle für die andere Figur, ohne Flug. */
  huelle(b: Blase, f: Spielfigur): void {
    b.figur = f;
    b.r = Math.max(b.r, WERTE.zuZweit.huelleRadius);
    b.fliegt = false;
    b.vx = 0;
    b.x = f.x;
    b.y = f.mitteY;
  }

  /** Figur gegen alle Blasen. Pro Schritt gibt es höchstens einen Hüpfer. */
  stosse(f: Spielfigur, e: Eingabe): void {
    const will = f.willHupfen(e);
    for (const b of [...this.blasen]) {
      if (b.weg || b.figur === f) continue;
      const was = beruehre(f, b, will);
      if (was === 'hupfen') {
        f.hupfe(b.y - b.r + 1, this.welt.karte);
        b.vy += W.eintauchTempo;
        this.welt.melde({ art: 'hupft', wer: f.wer, x: b.x, y: b.y - b.r, blase: b.nr });
        return;
      }
      if (was === 'platzen' || (was === 'schubsen' && b.haftet)) {
        if (!f.amBoden && f.vy > 0) f.vy = -WERTE.figur.hopserBeimPlatzen;
        this.platze(b, new Kette(f.wer, f.vx ? (Math.sign(f.vx) as 1 | -1) : f.blick));
      } else if (was === 'schubsen') b.x += Math.sign(b.x - f.x || 1) * W.schubsTempo;
    }
  }

  /** Platzt sofort. Mit Kette zünden die Nachbarinnen gleich nach. */
  platze(b: Blase, kette?: Kette): void {
    if (b.weg) return;
    this.entferne(b);
    const { welt } = this;
    let punkte = 0;
    if (kette) {
      kette.glieder++;
      kette.x = b.x;
      kette.y = b.y;
      for (const g of b.inhalt) punkte += welt.beute.schleudere(g, b, kette);
      this.zuendeNachbarn(b, kette);
      if (b.inhalt.length) welt.zuZweit.pruefeDoppelplatzer(kette);
      if (b.haftet) this.schlage(b, b.haftet, kette);
      if (b.istBesuch) welt.wirkungen.loese(b, kette);
    }
    welt.melde({ art: 'platzt', wer: kette?.wer, x: b.x, y: b.y, r: b.r, glied: kette?.glieder ?? 0, gegner: b.inhalt.length, punkte });
    if (kette && b.inhalt.length) welt.nachschub.belohne(kette.gegner);
    if (kette && kette.gegner > 1 && b.inhalt.length) welt.melde({ art: 'kette', wer: kette.wer, x: b.x, y: b.y, gegner: kette.gegner });
    if (b.figur) welt.zuZweit.wickleAus(b.figur);
  }

  entferne(b: Blase): void {
    b.weg = true;
    const i = this.blasen.indexOf(b);
    if (i >= 0) this.blasen.splice(i, 1);
  }

  private schlage(b: Blase, g: Grosser, kette: Kette): void {
    const { schadenKlein, schadenGross } = WERTE.grosse;
    g.verletze(this.welt, kette.zaehleSchlag(b.art === 'gross' ? schadenGross : schadenKlein), kette);
  }

  private zuendeNachbarn(b: Blase, kette: Kette): void {
    for (const n of this.blasen) {
      if (n.zuendung !== undefined || n.fliegt) continue;
      if (Math.hypot(n.x - b.x, n.y - b.y) > (n.r + b.r) * WERTE.kette.reichweite) continue;
      n.zuendung = WERTE.kette.abstandZeit;
      n.kette = kette;
    }
  }

  private fange(b: Blase): void {
    for (const g of this.welt.gegner) {
      if (g.gefangen || !b.hatPlatz || !trifft(b, g.x, g.y - g.hoehe / 2, g.halb)) continue;
      if (!g.gross) this.nimmAuf(b, g);
      else if (!b.haftet && b.leer && (g as Grosser).klebe(b)) this.welt.melde({ art: 'klebt', x: b.x, y: b.y });
    }
    if (b.leer && !b.haftet) this.welt.zuZweit.versucheWickeln(b);
  }

  private nimmAuf(b: Blase, g: Gegner): void {
    g.gefangen = true;
    g.gereizt = 0;
    b.inhalt.push(g);
    b.seitFang = 0;
    b.haelt = this.welt.karte.daten.gefangenZeit ?? WERTE.gefangen.zeit;
    this.welt.fortschritt();
    this.welt.melde({ art: 'faengt', x: b.x, y: b.y, anzahl: b.inhalt.length });
  }

  /** Zu lange gewartet: Die Lurche brechen aus und sind beleidigt. */
  private lassAus(b: Blase): void {
    this.entferne(b);
    b.inhalt.forEach((g, i) => g.brichAus(b.x + (i ? 6 : 0), b.y, this.welt.karte));
    this.welt.melde({ art: 'platzt', x: b.x, y: b.y, r: b.r, glied: 0, gegner: 0, punkte: 0 });
    this.welt.melde({ art: 'befreit', x: b.x, y: b.y });
  }
}
