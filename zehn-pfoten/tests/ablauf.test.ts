import { describe, expect, it } from 'vitest';
import { brieftext, lesbar, mitLuecken, neuDurch } from '../src/uebung/brief';
import { Finden } from '../src/uebung/Finden';
import { gelernt, lektion, lektionen, zaehltGross } from '../src/uebung/lektionen';
import { Regen } from '../src/uebung/Regen';
import {
  allesGeschafft, bereinige, briefFrei, geschafftBis, istFrei, istGeschafft, naechsteLektion, neuerStand, offenerTeil, schliesseAb, schnellFrei, TEILE,
  type Stand,
} from '../src/uebung/stand';
import { stufe } from '../src/uebung/tastenwerte';
import { Tippzeile } from '../src/uebung/Tippzeile';
import { Woerter } from '../src/uebung/Woerter';
import { Uhr, zufallsfolge } from './hilfen';

describe('Brieflücken', () => {
  it('am Anfang fehlt fast alles, am Schluss nichts', () => {
    const anteile = lektionen.map((l) => lesbar(gelernt(l.nr)));
    expect(lesbar([])).toBe(0);
    expect(anteile).toEqual([...anteile].sort((a, b) => a - b));
    // Die letzte Lektion bringt nur noch die Großbuchstaben.
    expect(new Set(anteile).size).toBe(10);
    expect(anteile[0]).toBeLessThan(0.1);
    expect(anteile[9]).toBe(1);
  });

  it('Lücken stehen dort, wo Buchstaben fehlen, Groß gibt es erst mit der Umschalttaste', () => {
    const zeige = (tasten: string[]): string => mitLuecken('Das Heu', tasten).map((b) => (b.art === 'luecke' ? '_' : b.z)).join('');
    expect(zeige(['d', 'e'])).toBe('d__ _e_');
    expect(zeige(gelernt(10))).toBe('das heu');
    expect(zeige(gelernt(11))).toBe('Das Heu');
  });

  it('jede neue Taste bringt etwas zum Leuchten', () => {
    for (const t of gelernt(11)) expect([...brieftext].some((z) => neuDurch(z, t)), t).toBe(true);
  });
});

describe('Alle Lektionen', () => {
  /** Tippt mit 450 ms je Anschlag und jedem zwölften daneben. */
  function mache(s: Stand, nr: number, uhr: Uhr): void {
    const zufall = zufallsfolge(nr);
    let anschlag = 0;
    const daneben = (): boolean => (anschlag += 1) % 12 === 0;

    const f = new Finden(nr, s.tasten, zufall, uhr.jetzt);
    while (!f.fertig) f.tippe(daneben() ? '0' : f.soll, uhr.nach(450));
    schliesseAb(s, nr, 'finden');

    const w = new Woerter(nr, s.tasten, s.woerter, zufall, uhr.jetzt);
    while (!w.fertig) w.tippe(daneben() ? '0' : w.zeile.soll!, uhr.nach(450));
    schliesseAb(s, nr, 'woerter');

    const r = new Regen(nr, s.tasten, zufall, s.fallzeit || undefined);
    while (!r.fertig) {
      r.aktualisiere(450);
      const blatt = r.ziel ?? r.blaetter[0];
      if (blatt) r.tippe(daneben() ? '0' : blatt.zeile.soll!, uhr.nach(450));
    }
    s.fallzeit = r.fallzeit;
    schliesseAb(s, nr, 'regen');
  }

  it('laufen der Reihe nach durch und öffnen die nächste', () => {
    const s = neuerStand();
    const uhr = new Uhr();
    for (const { nr } of lektionen) {
      expect(naechsteLektion(s)).toBe(nr);
      expect(istFrei(s, nr)).toBe(true);
      if (nr < lektionen.length) expect(istFrei(s, nr + 1)).toBe(false);
      expect(schnellFrei(s)).toBe(nr > 4);
      const beginn = uhr.jetzt;
      mache(s, nr, uhr);
      // „Etwa fünf Minuten“: Bei flottem Tippen darf es kürzer sein, aber nie endlos.
      expect(uhr.jetzt - beginn).toBeGreaterThan(45_000);
      expect(uhr.jetzt - beginn).toBeLessThan(6 * 60_000);
      expect(istGeschafft(s, nr)).toBe(false);
      expect(offenerTeil(s, nr)).toBe('brief');
      expect(schliesseAb(s, nr, 'brief')).toBe(true);
      expect(schliesseAb(s, nr, 'brief')).toBe(false);
    }
    expect(geschafftBis(s)).toBe(11);
    expect(briefFrei(s)).toBe(true);
    expect(naechsteLektion(s)).toBe(11);
    const gut = gelernt(11).filter((t) => stufe(s.tasten[t]) === 'gut');
    expect(gut.length).toBeGreaterThan(20);
  });

  it('der ganze Brief lässt sich tippen, auch mit Unterbrechung', () => {
    const uhr = new Uhr();
    const erste = new Tippzeile(brieftext, true, {}, 0);
    for (const z of brieftext.slice(0, 100)) erste.tippe(z, uhr.nach(400));
    const weiter = new Tippzeile(brieftext, true, {}, uhr.jetzt, erste.stelle);
    expect(weiter.tippe(weiter.soll!.toUpperCase() === weiter.soll ? '0' : weiter.soll!.toUpperCase(), 0)).toBe('falsch');
    let letzte = '';
    for (const z of brieftext.slice(100)) letzte = weiter.tippe(z, uhr.nach(400));
    expect(letzte).toBe('fertig');
  });
});

describe('Stand', () => {
  it('Geschafftes bleibt frei, auch mit einer Lücke davor', () => {
    const s = neuerStand();
    for (const t of TEILE) schliesseAb(s, 3, t);
    expect([1, 2, 3, 4, 5].map((nr) => istFrei(s, nr))).toEqual([true, false, true, true, false]);
    expect(geschafftBis(s)).toBe(0);
  });

  it('wer den Brief schon abgeschickt hat, darf das trotz neuer Lektion weiterhin', () => {
    const s = neuerStand();
    for (let nr = 1; nr <= 10; nr++) for (const t of TEILE) schliesseAb(s, nr, t);
    expect([briefFrei(s), allesGeschafft(s), naechsteLektion(s)]).toEqual([false, false, 11]);
    s.geliefert = true;
    expect([briefFrei(s), allesGeschafft(s)]).toEqual([true, false]);
  });

  it('es gibt keine Mindestgeschwindigkeit', () => {
    const s = neuerStand();
    const uhr = new Uhr();
    const f = new Finden(1, s.tasten, zufallsfolge(), 0);
    while (!f.fertig) f.tippe(f.soll, uhr.nach(60_000));
    for (const t of TEILE) schliesseAb(s, 1, t);
    expect(istFrei(s, 2)).toBe(true);
  });

  it('Unbrauchbares fliegt heraus, der Rest bleibt', () => {
    const kaputt = { ...neuerStand(), teile: { 1: ['finden'], 2: 7 }, tasten: { f: { n: 1, fehler: 0, ms: 500 }, j: null, d: { n: 'x' } }, briefstelle: -3 };
    const s = bereinige(kaputt as unknown as Stand);
    expect(s.teile).toEqual({ 1: ['finden'] });
    expect(Object.keys(s.tasten)).toEqual(['f']);
    expect(s.briefstelle).toBe(0);
  });

  it('nur die letzte Lektion achtet auf Groß und Klein', () => {
    expect(lektionen.filter((l) => zaehltGross(l.nr)).map((l) => l.nr)).toEqual([11]);
    expect(lektion(11).neu).toEqual(['umschalt']);
  });
});
