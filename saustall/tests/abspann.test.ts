import { describe, expect, test } from 'vitest';
import schrift from '../../gemeinsam/daten/schrift.json';
import { lesezeitMs } from '../../gemeinsam/schrift/lesezeit';
import { schriftform, textbreite } from '../../gemeinsam/schrift/schrift';
import plan from '../daten/abspann.json';
import ansicht from '../daten/ansicht.json';
import bilder from '../daten/bilder.json';
import texte from '../daten/texte.json';
import { kommtAbspann, listenseiten, musikFuer } from '../src/ablauf';
import { augenblick, naechsterHalt, SCHLUSS } from '../src/drehbuch';
import { LEVEL } from '../src/leveldaten';
import { mit } from '../src/texte';

const LETZTER = LEVEL.length - 1;

describe('Wann der Schluss kommt', () => {
  test('nach dem Sonntagmittag ab NA GUT, allein und miteinander', () => {
    expect(LEVEL[LETZTER].id).toBe('sonntagmittag');
    for (const runde of ['muffin', 'brownie', 'miteinander'] as const) {
      expect([kommtAbspann(runde, LETZTER, 'nagut'), kommtAbspann(runde, LETZTER, 'blitzblank')]).toEqual([true, true]);
      expect(kommtAbspann(runde, LETZTER, 'saustall')).toBe(false);
      for (let nr = 0; nr < LETZTER; nr++) expect(kommtAbspann(runde, nr, 'blitzblank')).toBe(false);
    }
  });

  test('gegeneinander nie', () => expect(kommtAbspann('duell', LETZTER, 'blitzblank')).toBe(false));

  test('die Musik wird nur im Endspurt hektisch, in der Pause und danach wieder nicht', () => {
    expect([musikFuer('regnet', false), musikFuer('rest', false), musikFuer('rest', true), musikFuer('tuer', false)]).toEqual(['kinderzimmer', 'finale', 'kinderzimmer', 'kinderzimmer']);
  });
});

describe('Der Schluss', () => {
  const zeiten = Array.from({ length: SCHLUSS + 1 }, (_, i) => i);

  test('erst geht die Tür auf, dann kommt die Oma von draußen', () => {
    const da = zeiten.find((z) => augenblick(z).oma)!;
    const tuer = zeiten.find((z) => augenblick(z).tuer)!;
    expect(tuer).toBeLessThan(da);
    expect(augenblick(da).oma!.x - bilder.oma.breite / 2).toBeGreaterThanOrEqual(320);
  });

  test('sie geht, schaut, bückt sich und schiebt, in dieser Reihenfolge, und jedes Bild gibt es', () => {
    const bildfolge = zeiten.flatMap((z) => augenblick(z).oma?.bild ?? []).map((b) => b.replace(/[12]$/, ''));
    const folge = bildfolge.filter((b, i) => b !== bildfolge[i - 1] && b !== 'guckt' && bildfolge[i - 1] !== 'guckt');
    expect(folge).toEqual(['geh', 'schau', 'geh', 'buecken', 'unten', 'schieb', 'buecken', 'geh', 'schau']);
    for (const z of zeiten) expect(bilder.oma.folge).toContain(augenblick(z).oma?.bild ?? 'schau');
  });

  test('unters Bett sieht man erst, wenn sie hineinschaut, und das Papier kommt erst danach', () => {
    for (const z of zeiten) {
      const a = augenblick(z);
      if (a.licht && !augenblick(z - 1).licht) expect(a.oma!.bild).toBe('unten');
      if (a.papier && !augenblick(z - 1).papier) expect([a.licht, a.oma!.bild]).toEqual([true, 'schieb']);
    }
  });

  test('am Schluss liegt das Papier unterm Bett, und die Oma steht nicht davor', () => {
    const a = augenblick(SCHLUSS);
    expect([a.schluss, a.zeile, a.oma!.bild, a.stimmung]).toEqual([true, undefined, 'schau', 'freude']);
    expect(a.papier).toEqual({ x: plan.papier.ziel[0], y: plan.papier.ziel[1] });
    expect(a.oma!.x - bilder.oma.breite / 2).toBeGreaterThan(a.papier!.x + bilder.papier.breite / 2);
    expect(augenblick(SCHLUSS + 5000)).toEqual(a);
  });

  test('mit jedem Druck kommt die nächste Zeile, dann das Papier, dann der Schluss', () => {
    const halte = [0];
    while (halte.at(-1)! < SCHLUSS && halte.length < 20) halte.push(naechsterHalt(halte.at(-1)!));
    expect(halte.map((z) => augenblick(z).zeile)).toEqual([0, 1, 2, 3, 4, undefined, undefined]);
    expect(halte.map((z) => !!augenblick(z).papier)).toEqual([false, false, false, false, false, true, true]);
    expect(halte.at(-1)).toBe(SCHLUSS);
    // Mitten in einer Zeile geht es zur nächsten, nicht an ihren Anfang.
    for (const z of zeiten.slice(0, -1)) expect(naechsterHalt(z)).toBeGreaterThan(z);
  });

  test('jede Zeile bleibt lang genug stehen', () => {
    expect(plan.zeilen).toHaveLength(texte.abspann.zeilen.length);
    texte.abspann.zeilen.forEach((text, i) => {
      const dauer = zeiten.filter((z) => augenblick(z).zeile === i).length / 60;
      expect(dauer, text).toBeGreaterThanOrEqual(lesezeitMs(text) / 1000);
    });
  });
});

describe('Platz für die Texte', () => {
  const nurSchrift = (text: string): void => expect([...schriftform(text)].filter((z) => !(z in schrift.zeichen))).toEqual([]);

  test('im Schluss', () => {
    const { abspann } = texte;
    for (const text of [...abspann.zeilen, abspann.schluss, mit(abspann.punkte, 9999999), mit(abspann.punkte_zwei, 9999999), `▶ ${abspann.weiter}`]) {
      nurSchrift(text);
      expect(textbreite(text), text).toBeLessThanOrEqual(312);
    }
  });

  test('auf der Tafel nach der Abrechnung', () => {
    const { listen, figuren } = texte;
    const { breite, namenBreite } = ansicht.listentafel;
    for (const tag of LEVEL) for (const wer of [figuren.muffin, figuren.brownie, listen.miteinander]) expect(textbreite(`${tag.tag}, ${wer}`), tag.tag).toBeLessThanOrEqual(breite - 8);
    for (const text of [mit(listen.platz, 5), mit(listen.platz_zwei, 5), mit(listen.punkte, 999999)]) expect(textbreite(text), text).toBeLessThanOrEqual(namenBreite - 8);
    for (const text of [listen.weiter, listen.name]) expect(textbreite(text), text).toBeLessThanOrEqual(breite - 88);
    // Der längste Name und die meisten Punkte nebeneinander
    expect(textbreite('5. WWWWWWWW') + 4 + textbreite('999999')).toBeLessThanOrEqual(breite - 34);
  });

  test('in den Bestenlisten', () => {
    const { breite, hoehe, oben, spalte, liste } = ansicht.bestenliste;
    for (const titel of [texte.listen.alle, ...LEVEL.map((l) => l.tag)]) expect(textbreite(titel), titel).toBeLessThanOrEqual(liste);
    expect(textbreite('5. WWWWWWWW') + 4 + textbreite('999999')).toBeLessThanOrEqual(liste);
    expect([liste < spalte, 2 * spalte <= breite, oben + hoehe <= 180]).toEqual([true, true, true]);
  });

  test('jeder Tag steht auf genau einer Seite, zuerst alle zusammen', () => {
    const seiten = listenseiten();
    expect(seiten[0]).toEqual(['']);
    expect(seiten.slice(1).flat()).toEqual(LEVEL.map((l) => l.id));
    expect(seiten.every((s) => s.length <= 2)).toBe(true);
  });
});
