import type { Blase } from './blasen/Blase';
import type { Kette } from './blasen/Kette';
import { trifft } from './blasen/kontakt';
import type { Spielfigur } from './Spielfigur';
import type { Eingabe } from './typen';
import type { Welt } from './Welt';
import { WERTE } from './werte';

const W = WERTE.zuZweit;

/** Was es nur zu zweit gibt: einwickeln, Doppelplatzer, einander zurückholen. */
export class ZuZweit {
  /** Letzte Kette mit Lurch je Figur */
  private readonly letzte = new Map<string, Kette>();
  private seitLeckerli = 0;

  constructor(private readonly welt: Welt) {}

  /** Eine fliegende Blase trifft die andere Figur. Gleich nach dem Auswickeln kurz nicht, sonst kommt sie nie heraus. */
  versucheWickeln(b: Blase): void {
    for (const f of this.welt.figuren) {
      if (f.wer === b.wer || f.zustand !== 'frei' || f.wickelschutz > 0 || !trifft(b, f.x, f.mitteY, f.halb)) continue;
      this.welt.bad.huelle(b, f);
      f.setze('huelle');
      f.kriecht = false;
      f.hoehe = WERTE.figur.hoehe;
      f.gestrampelt = 0;
      this.welt.melde({ art: 'wickelt', wer: f.wer, x: f.x, y: f.y });
      return;
    }
  }

  /** Eingewickelt: schweben und strampeln. */
  strample(f: Spielfigur, e: Eingabe): void {
    const b = this.welt.bad.blasen.find((x) => x.figur === f);
    if (e.neu.sprung || e.neu.niesen) f.gestrampelt++;
    if (!b || f.gestrampelt >= W.befreiungsDrucke || f.uhr >= W.huelleZeit) {
      if (b) this.welt.bad.platze(b);
      else this.wickleAus(f);
      return;
    }
    f.x = b.x;
    f.y = b.y + f.hoehe / 2;
    f.fussVorher = f.y;
  }

  wickleAus(f: Spielfigur): void {
    if (f.zustand !== 'huelle') return;
    f.setze('frei');
    f.amBoden = false;
    f.vy = -WERTE.figur.hopserBeimPlatzen;
    f.wickelschutz = W.wickelSchutz;
    this.welt.loeseAusMauer(f);
    this.welt.melde({ art: 'ausgewickelt', wer: f.wer, x: f.x, y: f.y });
  }

  /** Platzen beide fast zugleich Lurche, zählt alles davon doppelt, auch das Futter. */
  pruefeDoppelplatzer(kette: Kette): void {
    const andere = [...this.letzte.values()].find((k) => k.wer !== kette.wer);
    this.letzte.set(kette.wer, kette);
    if (!andere || andere.doppelt || this.welt.zeit - andere.zuletzt > W.doppelZeit) return;
    let mehr = 0;
    for (const k of [andere, kette]) {
      if (k.doppelt) continue;
      k.doppelt = true;
      this.welt.gutschreibe(k.wer, k.punkte * (W.doppelFaktor - 1));
      k.punkte *= W.doppelFaktor;
      mehr += k.punkte;
    }
    this.welt.melde({ art: 'doppelplatzer', x: (andere.x + kette.x) / 2, y: (andere.y + kette.y) / 2, punkte: mehr });
  }

  /** Wartet jemand, taucht ab und zu ein Leckerli auf. */
  schritt(): void {
    const { welt } = this;
    const wartet = welt.figuren.some((f) => f.zustand === 'draussen');
    if (!wartet || welt.beute.futter.some((f) => f.art === 'leckerli' && !f.bleibt)) {
      this.seitLeckerli = 0;
      return;
    }
    if (++this.seitLeckerli < W.leckerliNach) return;
    this.seitLeckerli = 0;
    const plaetze = welt.karte.gegner().filter((o) => welt.karte.traegt(Math.floor(o.x / 8), Math.round(o.y / 8)));
    if (!plaetze.length) plaetze.push({ ...welt.figuren[0].start, art: 'lurch' });
    welt.beute.lege(plaetze[Math.floor(welt.zufall() * plaetze.length)], false);
  }

  /** Ein Leckerli holt alle zurück, die draußen warten. */
  holeZurueck(): void {
    for (const f of this.welt.figuren) {
      if (f.zustand !== 'draussen') continue;
      f.herzen = WERTE.herzen.nachRueckkehr;
      f.kehreHeim();
      this.welt.melde({ art: 'zurueck', wer: f.wer, x: f.x, y: f.y });
    }
  }
}
