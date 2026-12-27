import { Blase, draengle } from './Blase';
import { Kette } from './Kette';
import { beruehre, trifft } from './kontakt';
import type { Lurch } from './Lurch';
import type { Spielfigur } from './Spielfigur';
import type { Eingabe } from './typen';
import type { Welt } from './Welt';
import { WERTE } from './werte';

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
      else if (b.leer && b.alter >= W.lebenszeit) this.platze(b);
      else if (b.inhalt.length && b.seitFang >= WERTE.gefangen.zeit) this.lassAus(b);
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
    this.blasen.push(b);
    this.welt.melde({ art: 'niest', wer: f.wer, x: f.x + f.blick * 9, y: b.y });
    this.fange(b);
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
      if (was === 'platzen') {
        if (!f.amBoden && f.vy > 0) f.vy = -WERTE.figur.hopserBeimPlatzen;
        this.platze(b, new Kette(f.wer));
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
    }
    welt.melde({ art: 'platzt', wer: kette?.wer, x: b.x, y: b.y, r: b.r, glied: kette?.glieder ?? 0, gegner: b.inhalt.length, punkte });
    if (kette && kette.gegner > 1 && b.inhalt.length) welt.melde({ art: 'kette', wer: kette.wer, x: b.x, y: b.y, gegner: kette.gegner });
    if (b.figur) welt.zuZweit.wickleAus(b.figur);
  }

  entferne(b: Blase): void {
    b.weg = true;
    const i = this.blasen.indexOf(b);
    if (i >= 0) this.blasen.splice(i, 1);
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
      if (!g.gefangen && b.hatPlatz && trifft(b, g.x, g.y - g.hoehe / 2, g.halb)) this.nimmAuf(b, g);
    }
    if (b.leer) this.welt.zuZweit.versucheWickeln(b);
  }

  private nimmAuf(b: Blase, g: Lurch): void {
    g.gefangen = true;
    g.gereizt = 0;
    b.inhalt.push(g);
    b.seitFang = 0;
    this.welt.melde({ art: 'faengt', x: b.x, y: b.y, anzahl: b.inhalt.length });
  }

  /** Zu lange gewartet: Die Lurche brechen aus und sind beleidigt. */
  private lassAus(b: Blase): void {
    this.entferne(b);
    b.inhalt.forEach((g, i) => g.brichAus(b.x + (i ? 6 : 0), b.y));
    this.welt.melde({ art: 'platzt', x: b.x, y: b.y, r: b.r, glied: 0, gegner: 0, punkte: 0 });
    this.welt.melde({ art: 'befreit', x: b.x, y: b.y });
  }
}
