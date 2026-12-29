import { describe, expect, test } from 'vitest';
import { LEVEL } from '../src/leveldaten';
import { plane, type Tropfen } from '../src/welt/Regen';
import type { Seite } from '../src/welt/Seite';
import { Sauger } from '../src/welt/stoerer/Sauger';
import type { Eingabe, Ereignis, Spielart, Stoerplan, Wer } from '../src/welt/typen';
import { Welt } from '../src/welt/Welt';
import { DINGE, WERTE } from '../src/welt/werte';
import { beide, halte, inhalt, laufe, lege, mitte, packe, stille, tipp } from './hilfen';
import { Testspieler } from './Testspieler';

const { einzelsocke: S, besetzt: B, zimmer, korb, fall, figur, kippen } = WERTE;
const BEIDE: Wer[] = ['muffin', 'brownie'];
const ARTEN: [Spielart, Wer[]][] = [
  ['allein', ['muffin']],
  ['miteinander', ['muffin', 'brownie']],
  ['gegeneinander', ['muffin', 'brownie']],
];
const tag = (id: string) => LEVEL.find((l) => l.id === id)!;
const nur = <A extends Ereignis['art']>(e: Ereignis[], art: A): Extract<Ereignis, { art: A }>[] => e.filter((k) => k.art === art) as Extract<Ereignis, { art: A }>[];
const zahl = (seite: Seite, was: string): number => seite.dinge.filter((d) => d.was === was).length + seite.figuren.flatMap((f) => inhalt(f)).filter((w) => w === was).length;

/** Vom Bett herunter wie im Spiel, damit sie die Wände ihrer Seite kennt. `ort` wie beim Regen. */
function wirfAb(seite: Seite, ort: number): void {
  Object.assign(seite, { regen: [{ was: 'einzelsocke', ab: 1, ort, seite: 1 }, { was: 'socke', ab: 1e9, ort: 0.5, seite: 1 }] });
}

/** Eine Socke, deren Uhr schon fast abgelaufen ist */
const socke = (uhr: number = S.bleibt, doppelt = false) => ({ was: 'einzelsocke', doppelt, uhr });

test('Luftballon und Einzelsocke gibt es erst ab Samstag', () => {
  const mit = (was: string): string[] => LEVEL.filter((l) => was in l.dinge).map((l) => l.id);
  expect(mit('ballon')).toEqual(['samstag', 'samstagabend', 'sonntagmittag']);
  expect(mit('einzelsocke')).toEqual(['samstagabend', 'sonntagmittag']);
});

describe('Luftballon', () => {
  test('sinkt ganz langsam und bleibt liegen, ohne zu hupfen', () => {
    const welt = stille();
    const [s] = welt.seiten;
    welt.figuren[0].x = 40;
    const b = lege(s, 'ballon', 200, 'faellt', zimmer.kante);
    const schritte = Math.ceil((zimmer.boden - zimmer.kante) / fall.schwebt.tempo);
    laufe(welt, schritte - 1);
    expect([b.lage, b.x]).toEqual(['faellt', 200]);
    const e = laufe(welt, 1);
    expect([b.lage, b.y]).toEqual(['liegt', zimmer.boden]);
    expect(nur(e, 'liegt')).toHaveLength(1);
  });

  test.each(BEIDE)('%s fängt ihn und räumt ihn in die Spielzeugkiste', (wer) => {
    const welt = stille([wer]);
    const [s] = welt.seiten;
    const [f] = welt.figuren;
    lege(s, 'ballon', f.x, 'faellt', 100);
    laufe(welt, 200);
    expect(inhalt(f)).toEqual(['ballon']);
    f.x = mitte(s, 'kiste');
    expect(nur(laufe(welt, 1, tipp('tun')), 'raeumtEin')).toHaveLength(1);
  });

  const mitBallon = LEVEL.filter((l) => 'ballon' in l.dinge).map((l) => [l.tag, l] as const);

  test.each(mitBallon)('%s: auch der letzte ist lang vor der Kontrolle unten', (_, level) => {
    for (const [art, wer] of ARTEN) {
      const welt = new Welt(level, wer, art);
      let zuletzt = 0;
      while (welt.phase !== 'tuer') {
        welt.schritt({});
        welt.nimmEreignisse();
        if (welt.seiten.some((s) => s.dinge.some((d) => d.was === 'ballon' && d.lage !== 'liegt'))) zuletzt = welt.zeit;
      }
      expect(zuletzt, art).toBeGreaterThan(0);
      // Zeit genug, ihn noch zu holen und einzuräumen
      expect(welt.zeit - zuletzt, art).toBeGreaterThan(240);
    }
  });

  test.each(mitBallon)('%s: unter den letzten Dingen ist keiner', (_, level) => {
    for (const [breite, mehr] of [[288, 1], [288, WERTE.miteinander.mehr], [128, 1]]) {
      expect(plane(level, breite, mehr).slice(-WERTE.regen.ohneSchwebendAmSchluss).map((t) => t.was)).not.toContain('ballon');
    }
    expect(WERTE.regen.ohneSchwebendAmSchluss).toBe(4);
  });

  test.each(mitBallon)('%s: was kurz hintereinander unten ankommt, liegt nah genug, um beides zu holen', (_, level) => {
    const ankunft = (t: Tropfen): number => t.ab + fall.wackelt + (zimmer.boden - korb.hoehe - zimmer.kante) / fall[DINGE[t.was].fall].tempo;
    for (const [breite, mehr] of [[288, 1], [288, WERTE.miteinander.mehr], [128, 1]]) {
      const liste = plane(level, breite, mehr);
      const ballons = liste.filter((t) => t.was === 'ballon');
      expect(ballons.length).toBeGreaterThan(2);
      for (const b of ballons) {
        for (const t of liste.filter((t) => t !== b)) {
          const weit = Math.abs(t.ort - b.ort) * breite;
          expect(weit, `${b.ab}: ${t.was} ${t.ab}`).toBeLessThanOrEqual(figur.tempo * Math.abs(ankunft(t) - ankunft(b)) + 2 * korb.halb + 0.001);
        }
      }
    }
  });
});

describe('Die Einzelsocke', () => {
  test('zählt als Wäsche', () => {
    const welt = stille();
    const [s] = welt.seiten;
    const [f] = welt.figuren;
    packe(f, 'socke');
    f.korb.push(socke());
    f.x = mitte(s, 'kasten');
    expect(nur(laufe(welt, 1, tipp('tun')), 'raeumtEin').map((e) => e.was)).toEqual(['einzelsocke', 'socke']);
  });

  test('beim Fangen und beim Aufheben beginnt die Uhr von vorn', () => {
    const welt = stille();
    const [s] = welt.seiten;
    const [f] = welt.figuren;
    lege(s, 'einzelsocke', f.x, 'faellt', 100);
    laufe(welt, 80);
    const beimFangen = f.korb[0].uhr!;
    expect(beimFangen).toBeGreaterThan(S.bleibt - 80);
    f.korb.length = 0;
    lege(s, 'einzelsocke', f.x + 4, 'liegt');
    laufe(welt, 1, tipp('runter'));
    expect(f.korb[0].uhr).toBeGreaterThanOrEqual(S.bleibt - 1);
  });

  test('erst zappelt sie, dann hupft sie auch aus der Mitte, und der Rest rutscht nach', () => {
    const welt = stille();
    const [s] = welt.seiten;
    const [f] = welt.figuren;
    packe(f, 'socke');
    f.korb.push(socke());
    packe(f, 'stift');
    const vorher = laufe(welt, S.bleibt - S.zappelt);
    expect(nur(vorher, 'zappelt')).toHaveLength(1);
    const e = laufe(welt, S.zappelt - 1);
    expect([nur(e, 'hupft').length, f.korb.length]).toEqual([0, 3]);
    expect(nur(laufe(welt, 1), 'hupft')).toHaveLength(1);
    expect(inhalt(f)).toEqual(['socke', 'stift']);
    expect(s.dinge.map((d) => d.was)).toEqual(['einzelsocke']);
    expect(s.rest).toBe(3);
    // Sie landet nicht gleich wieder im selben Korb.
    laufe(welt, 120);
    expect(inhalt(f)).toEqual(['socke', 'stift']);
    expect(s.dinge[0].lage).toBe('liegt');
  });

  test.each([[60, 1], [260, -1]])('bei x = %s hupft sie dorthin, wo mehr Platz ist', (x, seite) => {
    const welt = stille();
    const [f] = welt.figuren;
    f.x = x;
    f.korb.push(socke(1));
    laufe(welt, 60);
    expect(Math.sign(welt.seiten[0].dinge[0].x - x)).toBe(seite);
  });

  test('gegeneinander hupft sie auch genau in der Mitte gespiegelt', () => {
    const welt = stille(BEIDE);
    for (const f of welt.figuren) {
      f.x = (f.von + f.bis) / 2;
      f.korb.push(socke(1));
    }
    laufe(welt, 30);
    const [a, b] = welt.seiten.map((s) => s.dinge[0].x);
    expect(zimmer.breite - b).toBeCloseTo(a);
  });

  test('wer ihr gleich nachläuft, hat sie nicht im selben Augenblick wieder', () => {
    const welt = stille();
    const [f] = welt.figuren;
    f.x = 60;
    f.korb.push(socke(20));
    const e = laufe(welt, 20 + S.sperre - 1, halte('rechts'));
    expect([nur(e, 'hupft').length, nur(e, 'faengt').length]).toEqual([1, 0]);
  });

  test('wer im letzten Moment einräumt, erwischt sie noch', () => {
    const welt = stille();
    const [s] = welt.seiten;
    const [f] = welt.figuren;
    f.korb.push(socke(1));
    f.x = mitte(s, 'kasten');
    const e = laufe(welt, 1, tipp('tun'));
    expect([nur(e, 'raeumtEin').length, nur(e, 'hupft').length, f.korb.length, s.dinge.length]).toEqual([1, 0, 0, 0]);
  });

  test('aus dem vollen Korb wird Platz, und zwei auf einmal gehen auch', () => {
    const welt = stille();
    const [f] = welt.figuren;
    f.korb.push(socke(1));
    packe(f, 'stift', 'ball', 'kleber');
    f.korb.push(socke(1));
    const e = laufe(welt, 1);
    expect(nur(e, 'hupft')).toHaveLength(2);
    expect(inhalt(f)).toEqual(['stift', 'ball', 'kleber']);
    expect(welt.seiten[0].rest).toBe(5);
  });

  test.each(BEIDE)('am Boden läuft sie vor %s davon, bleibt im Zimmer und lässt sich doch aufheben', (wer) => {
    const welt = stille([wer]);
    const [s] = welt.seiten;
    const [f] = welt.figuren;
    f.x = 40;
    wirfAb(s, 0.6);
    laufe(welt, 300);
    const [d] = s.dinge;
    expect(d.lage).toBe('liegt');
    f.x = d.x - 20;
    const los = d.x;
    laufe(welt, 30);
    expect(d.x).toBeCloseTo(los + 30 * S.tempo, 1);
    expect(d.laeuft).toBe(1);
    // Weit genug weg, gibt sie Ruhe.
    laufe(welt, 200);
    expect(d.x - f.x).toBeGreaterThanOrEqual(S.scheu);
    expect(d.x - f.x).toBeLessThan(S.scheu + S.tempo);
    expect(d.laeuft).toBe(0);
    // Hinterher bis in die Ecke: Dort ist Schluss, und aufgehoben wird sie.
    let e: Ereignis[] = [];
    for (let i = 0; i < 600 && !nur(e, 'hebtAuf').length; i++) {
      e = laufe(welt, 1, halte(...(d.x - f.x > 12 ? (['rechts'] as const) : (['runter'] as const))));
      expect(d.x).toBeLessThanOrEqual(zimmer.breite - zimmer.rand + 4);
    }
    expect(inhalt(f)).toEqual(['einzelsocke']);
  });

  test('gegeneinander bleibt sie auf ihrer Seite', () => {
    const welt = stille(BEIDE, 'gegeneinander');
    const [m, b] = welt.figuren;
    [m.x, b.x] = [30, 290];
    // Nah am Klebeband, gespiegelt für beide
    for (const s of welt.seiten) Object.assign(s, { regen: [{ was: 'einzelsocke', ab: 1, ort: 0.9, seite: 1 }, { was: 'socke', ab: 1e9, ort: 0.5, seite: 1 }] });
    laufe(welt, 300);
    const [l, r] = welt.seiten.map((s) => s.dinge[0]);
    expect([l.lage, r.lage]).toEqual(['liegt', 'liegt']);
    for (let i = 0; i < 400; i++) {
      beide(welt, 1, { muffin: halte('rechts'), brownie: halte('links') });
      expect(l.x).toBeLessThan(zimmer.breite / 2);
      expect(r.x).toBeGreaterThan(zimmer.breite / 2);
    }
  });

  test('zugeworfen bleibt sie doppelt, auch wenn sie heraushupft und wieder aufgehoben wird', () => {
    const welt = stille(BEIDE, 'miteinander');
    const [s] = welt.seiten;
    const [m, b] = welt.figuren;
    [m.x, m.blick, b.x, b.blick] = [256, -1, 118, 1];
    m.korb.push(socke());
    const e = laufe(welt, 100, tipp('tun'), 'muffin');
    expect(nur(e, 'doppelt')).toHaveLength(1);
    expect(b.korb).toEqual([expect.objectContaining({ was: 'einzelsocke', doppelt: true })]);
    b.korb[0].uhr = 1;
    laufe(welt, 100);
    const [d] = s.dinge;
    expect([d.was, d.doppelt, d.lage]).toEqual(['einzelsocke', true, 'liegt']);
    b.x = d.x;
    laufe(welt, 1, tipp('runter'), 'brownie');
    expect(b.korb).toEqual([expect.objectContaining({ doppelt: true })]);
  });

  test('kippt der Korb, liegt sie mit allem anderen am Boden, genau einmal', () => {
    const welt = stille(['muffin'], undefined, [{ art: 'sauger', ab: 1, von: 'rechts' }]);
    const [s] = welt.seiten;
    const [f] = welt.figuren;
    f.x = 160;
    f.korb.push(socke(S.bleibt));
    packe(f, 'stift', 'ball');
    let e: Ereignis[] = [];
    while (!nur(e, 'kippt').length) e = laufe(welt, 1);
    expect(f.korb).toHaveLength(0);
    laufe(welt, kippen.schreck * 2);
    expect([zahl(s, 'einzelsocke'), zahl(s, 'stift'), zahl(s, 'ball')]).toEqual([1, 1, 1]);
  });

  test('der Saugroboter schluckt sie wie alles, was liegt', () => {
    const welt = stille(['muffin'], undefined, [{ art: 'sauger', ab: 1, von: 'rechts' }]);
    const [s] = welt.seiten;
    welt.figuren[0].x = 40;
    lege(s, 'einzelsocke', 250, 'liegt');
    const e = laufe(welt, WERTE.sauger.vorwarnung + 90);
    expect(s.stoerer[0]).toBeInstanceOf(Sauger);
    expect(nur(e, 'schluckt').map((k) => k.was)).toEqual(['einzelsocke']);
    expect([s.bilanz.geschluckt, s.dinge.length]).toEqual([1, 0]);
  });

  test('am Ende zählt sie wie jedes andere Ding, im Korb oder am Boden', () => {
    for (const imKorb of [true, false]) {
      const welt = stille();
      const [s] = welt.seiten;
      const [f] = welt.figuren;
      f.x = 40;
      if (imKorb) f.korb.push(socke(1e9));
      else lege(s, 'einzelsocke', 250, 'liegt');
      s.punkte = 500;
      Object.assign(s, { regen: [] });
      while (welt.phase !== 'tuer') welt.schritt({});
      expect([s.rest, s.punkte]).toEqual([1, 500 - WERTE.punkte.rest]);
    }
  });
});

describe('Die Oma ist dran', () => {
  const ZU: Stoerplan[] = [{ art: 'zu', ab: 1, moebel: 'kasten' }];

  test('bis das Kind sitzt, geht noch alles, danach klappert es nur, und dann ist wieder offen', () => {
    const welt = stille(['muffin'], undefined, ZU);
    const [s] = welt.seiten;
    const [f] = welt.figuren;
    f.x = mitte(s, 'kasten');
    packe(f, 'socke', 'socke');
    expect(nur(laufe(welt, 1), 'telefon').map((e) => e.moebel)).toEqual(['kasten']);
    expect(s.gesperrt('kasten')).toBe(false);
    const bis = laufe(welt, B.vorwarnung);
    expect(nur(bis, 'setzt')).toHaveLength(1);
    expect(s.gesperrt('kasten')).toBe(true);
    const e = laufe(welt, 1, tipp('tun'));
    expect([nur(e, 'besetzt').length, nur(e, 'raeumtEin').length, inhalt(f).length]).toEqual([1, 0, 2]);
    laufe(welt, B.dauer);
    expect(s.gesperrt('kasten')).toBe(false);
    expect(s.stoerer).toHaveLength(0);
    expect(nur(laufe(welt, 1, tipp('tun')), 'raeumtEin')).toHaveLength(2);
  });

  test('während der Vorwarnung kann man noch einräumen', () => {
    const welt = stille(['muffin'], undefined, ZU);
    const [s] = welt.seiten;
    const [f] = welt.figuren;
    f.x = mitte(s, 'kasten');
    packe(f, 'socke');
    laufe(welt, B.vorwarnung - 1);
    expect(nur(laufe(welt, 1, tipp('tun')), 'raeumtEin')).toHaveLength(1);
  });

  test('die anderen Möbel und das Bett bleiben offen', () => {
    const welt = stille(['muffin'], undefined, ZU);
    const [s] = welt.seiten;
    const [f] = welt.figuren;
    packe(f, 'socke', 'stift');
    laufe(welt, B.vorwarnung + 1);
    f.x = mitte(s, 'laden');
    expect(nur(laufe(welt, 1, tipp('tun')), 'raeumtEin')).toHaveLength(1);
    f.x = mitte(s, 'bett');
    expect(nur(laufe(welt, 1, tipp('tun')), 'stopft')).toHaveLength(1);
  });

  test('gegeneinander auf beiden Seiten zugleich, gespiegelt, miteinander einmal für beide', () => {
    const duell = stille(BEIDE, 'gegeneinander', ZU);
    const e = beide(duell, B.vorwarnung + 1, {});
    expect(duell.seiten.map((s) => s.gesperrt('kasten'))).toEqual([true, true]);
    const [l, r] = nur(e, 'setzt').map((k) => k.x);
    expect(l + r).toBe(zimmer.breite);
    const zusammen = stille(BEIDE, 'miteinander', ZU);
    expect(nur(beide(zusammen, B.vorwarnung + 1, {}), 'setzt')).toHaveLength(1);
  });

  test.each(LEVEL.map((l) => [l.tag, l] as const))('%s: nie das Bett, und immer nur ein Möbel', (_, level) => {
    const zu = (level.stoerer ?? []).filter((s) => s.art === 'zu');
    for (const p of zu) {
      expect(p.moebel).not.toBe('bett');
      expect(level.moebel).toContain(p.moebel);
    }
    zu.slice(1).forEach((p, i) => expect(p.ab - zu[i].ab).toBeGreaterThan(B.vorwarnung + B.dauer));
  });

  test('jedes Möbel außer dem Bett ist am Sonntag einmal dran', () => {
    const dran = new Set(tag('sonntag').stoerer!.flatMap((s) => (s.art === 'zu' ? [s.moebel] : [])));
    expect([...dran].sort()).toEqual(['kasten', 'kiste', 'kuebel', 'laden']);
  });
});

describe('Sonntagmittag', () => {
  const level = tag('sonntagmittag');

  test('bringt alles außer der Nacht', () => {
    expect([...new Set(level.stoerer!.map((s) => s.art))].sort()).toEqual(['polster', 'sauger', 'zu']);
    expect([level.zwei! > 0, 'ballon' in level.dinge, 'einzelsocke' in level.dinge, level.nacht]).toEqual([true, true, true, undefined]);
  });

  test.each(ARTEN)('%s: nie zwei Störenfriede zugleich, samt Vorwarnung', (art, wer) => {
    // Einmal tut niemand etwas, einmal wird gespielt: Ein Polster, der auf jemandem zerplatzt, ist früher weg.
    for (const gespielt of [false, true]) {
      const welt = new Welt(level, wer, art);
      const spieler = welt.seiten.flatMap((s) => s.figuren.map((f) => [f.wer, new Testspieler(s, 1, f)] as const));
      const gesehen = new Set<string>();
      while (welt.phase !== 'tuer') {
        welt.schritt(gespielt ? Object.fromEntries(spieler.map(([w, s]): [Wer, Eingabe] => [w, s.eingabe()])) : {});
        welt.nimmEreignisse();
        for (const s of welt.seiten) {
          expect(s.stoerer.length, `Schritt ${welt.zeit}`).toBeLessThanOrEqual(1);
          for (const k of s.stoerer) gesehen.add(k.art);
        }
      }
      expect(gesehen.size).toBe(3);
    }
  });
});
