import { describe, expect, test } from 'vitest';
import knacken from '../daten/arten/knacken.json';
import beute from '../daten/beute.json';
import bilder from '../daten/bilder.json';
import regeln from '../daten/regeln.json';
import sprueche from '../daten/sprueche.json';
import texte from '../daten/texte.json';
import dinge from '../../gemeinsam/daten/bilder.json';
import { tasteVon } from '../src/eingabe/maus';
import { werteAus } from '../src/regeln/auswertung';
import type { Behaelter, Behaelterart, Knacken } from '../src/regeln/Knacken';
import { abstand } from '../src/regeln/rechnen';
import { Runde } from '../src/regeln/Runde';
import { lobart } from '../src/regeln/spruch';
import type { Ereignis, Ort } from '../src/regeln/typen';
import { ANFAENGER, GEUEBT, Testhand, wuerfel } from './Testhand';

const [bleibtLang, bleibtKurz] = knacken.bleibtMs;
const [taktWeit, taktEng] = knacken.taktMs;
const DANEBEN = { x: 5, y: 175 };
/** So weit reicht die Leiste oben am Bild, wie in darstellung/Leiste.ts */
const LEISTE_UNTEN = 19;

function warte(runde: Runde, ms: number): void {
  for (let t = 0; t < ms; t += 10) runde.schritt(10);
}

const arten = (runde: Runde): Ereignis['art'][] => runde.nimmEreignisse().map((e) => e.art);

/** Eine Runde, in der gerade eine Dose oder eine Lade am Tisch steht. */
function mit(art: Behaelterart, schwierigkeit = 0): { runde: Runde; griff: Knacken; z: Behaelter; ort: Ort } {
  for (let saat = 1; saat < 100; saat++) {
    const runde = new Runde('knacken', wuerfel(saat));
    runde.schwierigkeit = schwierigkeit;
    const griff = runde.griff as Knacken;
    warte(runde, knacken.ersterMs);
    const z = griff.behaelter!;
    if (z.art !== art) continue;
    runde.nimmEreignisse();
    return { runde, griff, z, ort: { x: z.x, y: z.y } };
  }
  throw new Error(`Keine Saat fängt mit ${art} an`);
}

describe('die Dose', () => {
  test('geht mit zwei Klicks im Takt auf, mit einem allein nicht', () => {
    const { runde, griff, ort } = mit('dose');
    runde.druecke(ort);
    expect(griff.behaelter).toBeDefined();
    expect(arten(runde)).toEqual(['los']);
    warte(runde, taktWeit);
    runde.druecke(ort);
    expect(griff.behaelter).toBeUndefined();
    expect(arten(runde)).toEqual(['gelungen']);
    expect(runde).toMatchObject({ stuecke: 1, geklirrt: 0, laerm: 0 });
  });

  test('ein zu langsamer zweiter Klick ist kein Lärm, gibt ein Wort dazu und zählt wieder als erster', () => {
    const { runde, griff, ort } = mit('dose');
    runde.druecke(ort);
    warte(runde, taktWeit + 20);
    const hinweis = runde.nimmEreignisse().filter((e) => e.art === 'hinweis');
    expect(hinweis).toHaveLength(1);
    expect(hinweis[0]).toMatchObject({ text: 'schneller' });
    expect(texte.schneller).toBe('SCHNELLER: KLICK-KLICK!');
    runde.druecke(ort);
    expect(griff.behaelter).toBeDefined();
    warte(runde, 100);
    runde.druecke(ort);
    expect(griff.behaelter).toBeUndefined();
    expect(runde).toMatchObject({ stuecke: 1, laerm: 0, geklirrt: 0 });
  });

  test('ein einzelner Klick ohne zweiten ist kein Lärm, die Dose entwischt ganz normal', () => {
    const { runde, ort } = mit('dose');
    runde.druecke(ort);
    warte(runde, bleibtLang);
    expect(arten(runde).filter((a) => a !== 'neu')).toEqual(['los', 'hinweis', 'verpasst']);
    expect(runde).toMatchObject({ laerm: 0, geklirrt: 0, entwischt: 1 });
  });

  test('je kniffliger, desto enger der Takt', () => {
    const { runde, griff, ort } = mit('dose', 1);
    runde.druecke(ort);
    warte(runde, taktEng + 20);
    runde.druecke(ort);
    expect(griff.behaelter).toBeDefined();
    warte(runde, taktEng - 20);
    runde.druecke(ort);
    expect(griff.behaelter).toBeUndefined();
  });

  test('der zweite Klick muss auch auf der Dose sein, sonst klirrt es und es geht von vorn los', () => {
    const { runde, griff, ort } = mit('dose');
    runde.druecke(ort);
    runde.druecke(DANEBEN);
    expect(arten(runde)).toEqual(['los', 'klirr']);
    runde.druecke(ort);
    expect(griff.behaelter).toBeDefined();
    expect(runde.stuecke).toBe(0);
    runde.druecke(ort);
    expect(runde.stuecke).toBe(1);
  });

  test('die rechte Taste ist die falsche und bricht den Doppelklick ab', () => {
    const { runde, griff, ort } = mit('dose');
    runde.drueckeRechts(ort);
    expect(arten(runde)).toEqual(['klirr']);
    runde.druecke(ort);
    runde.drueckeRechts(ort);
    runde.druecke(ort);
    expect(griff.behaelter).toBeDefined();
    expect(runde).toMatchObject({ stuecke: 0, geklirrt: 2 });
  });

  test('ist rund: In der Ecke daneben klirrt es', () => {
    const { runde, z } = mit('dose');
    runde.druecke({ x: z.x + z.b / 2, y: z.y + z.h / 2 });
    expect(arten(runde)).toEqual(['klirr']);
  });

  test('wer kurz vor Schluss anfängt, darf den Doppelklick fertig machen', () => {
    const { runde, ort } = mit('dose');
    warte(runde, bleibtLang - 50);
    runde.druecke(ort);
    warte(runde, 200);
    runde.druecke(ort);
    expect(runde).toMatchObject({ stuecke: 1, entwischt: 0 });
    // Wer nicht nachklickt, verliert sie gleich nach dem Takt.
    const zweite = mit('dose');
    warte(zweite.runde, bleibtLang - 50);
    zweite.runde.druecke(zweite.ort);
    warte(zweite.runde, taktWeit + 20);
    expect(zweite.runde.entwischt).toBe(1);
  });
});

describe('die Lade', () => {
  test('geht mit der rechten Taste auf', () => {
    const { runde, griff, ort } = mit('lade');
    runde.drueckeRechts(ort);
    expect(griff.behaelter).toBeUndefined();
    expect(arten(runde)).toEqual(['gelungen']);
    expect(runde).toMatchObject({ stuecke: 1, geklirrt: 0 });
  });

  test('am Mac tut es auch Ctrl und Klick', () => {
    const { runde, ort } = mit('lade');
    expect(tasteVon(0, true, true)).toBe('rechts');
    runde.drueckeRechts(ort);
    expect(runde.stuecke).toBe(1);
  });

  test('die linke Taste klirrt, ein Doppelklick aber nur einmal', () => {
    const { runde, griff, ort } = mit('lade');
    runde.druecke(ort);
    runde.lasse(ort);
    warte(runde, 120);
    runde.druecke({ x: ort.x + 2, y: ort.y });
    expect(griff.behaelter).toBeDefined();
    expect(runde).toMatchObject({ stuecke: 0, geklirrt: 1 });
    runde.druecke(ort);
    expect(runde.geklirrt).toBe(2);
    warte(runde, taktWeit);
    runde.druecke(ort);
    expect(runde.geklirrt).toBe(3);
  });

  test('zwei Fehlklicks an verschiedenen Orten sind zwei', () => {
    const { runde } = mit('lade');
    runde.druecke(DANEBEN);
    runde.druecke({ x: DANEBEN.x + knacken.doppelPixel + 1, y: DANEBEN.y });
    expect(runde.geklirrt).toBe(2);
  });

  test('ist eckig, daneben klirrt es auch rechts', () => {
    const { runde, z } = mit('lade');
    runde.drueckeRechts(DANEBEN);
    expect(arten(runde)).toEqual(['klirr']);
    runde.drueckeRechts({ x: z.x + z.b / 2, y: z.y + z.h / 2 });
    expect(runde.stuecke).toBe(1);
  });
});

describe('gleich nach dem Aufgehen', () => {
  function geoeffnet(art: Behaelterart): { runde: Runde; z: Behaelter; ort: Ort } {
    const { runde, z, ort } = mit(art);
    if (art === 'dose') {
      runde.druecke(ort);
      runde.druecke(ort);
    } else runde.drueckeRechts(ort);
    runde.nimmEreignisse();
    return { runde, z, ort };
  }

  test.each(['dose', 'lade'] as const)('%s: Klicks an ihrem Ort tun kurz nichts, mit beiden Tasten', (art) => {
    const { runde, ort } = geoeffnet(art);
    for (let t = 10; t < knacken.nachklickMs; t += 10) {
      runde.druecke(ort);
      runde.drueckeRechts(ort);
      runde.schritt(10);
    }
    expect(runde).toMatchObject({ stuecke: 1, geklirrt: 0, laerm: 0 });
    expect(arten(runde).filter((a) => a !== 'neu')).toEqual([]);
  });

  test.each(['dose', 'lade'] as const)('%s: daneben klirrt es sofort, am Ort erst wieder danach', (art) => {
    const { runde, z, ort } = geoeffnet(art);
    runde.druecke({ x: z.x + z.b, y: z.y + z.h });
    expect(arten(runde)).toEqual(['klirr']);
    warte(runde, knacken.nachklickMs);
    runde.nimmEreignisse();
    // Inzwischen steht schon der nächste da, aber weg vom Zeiger.
    runde.drueckeRechts(ort);
    expect(arten(runde)).toEqual(['klirr']);
  });
});

describe('einen Augenblick zu spät', () => {
  test('ein Doppelklick auf die gerade entwischte Dose klirrt nicht, sie ist trotzdem weg', () => {
    const { runde, ort } = mit('dose');
    warte(runde, bleibtLang + 20);
    runde.druecke(ort);
    warte(runde, 100);
    runde.druecke(ort);
    expect(arten(runde)).toEqual(['verpasst']);
    expect(runde).toMatchObject({ entwischt: 1, geklirrt: 0 });
  });

  test('auch ein zu langsamer zweiter Klick nach dem Entwischen ist kein Lärm', () => {
    const { runde, griff, ort } = mit('dose');
    warte(runde, bleibtLang - 50);
    runde.druecke(ort);
    expect(griff.begonnen).toBe(true);
    warte(runde, taktWeit + 20);
    expect(griff.begonnen).toBe(false);
    runde.druecke(ort);
    expect(arten(runde)).toEqual(['los', 'hinweis', 'verpasst']);
  });
});

describe('am Tisch', () => {
  test('klirrt es, solange nichts dasteht', () => {
    const runde = new Runde('knacken', wuerfel(1));
    runde.druecke(DANEBEN);
    runde.drueckeRechts(DANEBEN);
    expect(arten(runde)).toEqual(['klirr', 'klirr']);
  });

  test('der Behälter bleibt 6 Sekunden, knifflig nur 2,6, dann ist er entwischt', () => {
    for (const [schwierigkeit, bleibt] of [[0, bleibtLang], [1, bleibtKurz]]) {
      const { runde, griff } = mit('lade', schwierigkeit);
      warte(runde, bleibt - 10);
      expect(griff.behaelter).toBeDefined();
      warte(runde, 20);
      expect(griff.behaelter).toBeUndefined();
      expect(arten(runde)).toEqual(['verpasst']);
      expect(runde.entwischt).toBe(1);
      warte(runde, knacken.pauseMs);
      expect(griff.behaelter).toBeDefined();
    }
  });

  test('nie öfter als dreimal hintereinander dasselbe, beides kommt vor, weg vom Zeiger', () => {
    for (let saat = 1; saat <= 30; saat++) {
      const runde = new Runde('knacken', wuerfel(saat));
      const griff = runde.griff as Knacken;
      const folge: Behaelterart[] = [];
      let zeiger = runde.zeiger;
      for (let i = 0; i < 40; i++) {
        while (!griff.behaelter) runde.schritt(10);
        const z = griff.behaelter;
        folge.push(z.art);
        expect(abstand(z, zeiger)).toBeGreaterThanOrEqual(knacken.abstandMin);
        zeiger = { x: z.x, y: z.y };
        runde.bewege(zeiger);
        if (z.art === 'dose') {
          runde.druecke(zeiger);
          runde.druecke(zeiger);
        } else runde.drueckeRechts(zeiger);
      }
      expect(runde.stuecke).toBe(40);
      for (let i = 3; i < folge.length; i++) expect(new Set(folge.slice(i - 3, i + 1)).size, `Saat ${saat}`).toBe(2);
    }
  });

  test('knifflig wird es kleiner, und die Hilfsmaus gibt es nur am Anfang', () => {
    for (const art of ['dose', 'lade'] as const) {
      const [gross, klein] = bilder[art].groessen;
      expect(mit(art).z).toMatchObject({ ...gross, klein: false });
      expect(mit(art, 1).z).toMatchObject({ ...klein, klein: true });
    }
    const { runde, griff } = mit('dose');
    runde.schwierigkeit = knacken.hilfeBis;
    expect(griff.hilfe).toBe(true);
    runde.schwierigkeit = knacken.hilfeBis + 0.01;
    expect(griff.hilfe).toBe(false);
  });

  test('Behälter samt Hilfsmaus bleiben im Bild und unter der Leiste', () => {
    const { links, rechts, oben, unten } = knacken.raum;
    for (const art of ['dose', 'lade'] as const) {
      const [{ b, h }] = bilder[art].groessen;
      expect(oben - h / 2 - knacken.bild.mausAbstand - bilder.hilfsmaus.hoehe).toBeGreaterThanOrEqual(LEISTE_UNTEN);
      expect(unten + h / 2).toBeLessThanOrEqual(regeln.feld.unten);
      expect(links - b / 2).toBeGreaterThanOrEqual(regeln.feld.links);
      expect(rechts + b / 2).toBeLessThanOrEqual(regeln.feld.rechts);
    }
  });

  test('Licht an mitten im Doppelklick: alles abgebrochen, kostet nichts, danach von vorn', () => {
    const { runde, griff, ort } = mit('dose');
    runde.druecke(ort);
    for (let i = 0; i < regeln.laerm.grenze; i++) runde.klirre(DANEBEN);
    expect(griff.behaelter).toBeUndefined();
    runde.nimmEreignisse();
    runde.druecke(ort);
    warte(runde, regeln.laerm.lichtMs);
    expect(arten(runde)).toEqual(['licht_aus']);
    expect(runde).toMatchObject({ stuecke: 0, entwischt: 0, geklirrt: regeln.laerm.grenze });
    warte(runde, knacken.ersterMs);
    expect(arten(runde)).toEqual(['neu']);
    const z = griff.behaelter!;
    if (z.art === 'dose') {
      runde.druecke(z);
      expect(runde.stuecke).toBe(0);
    }
  });

  test('nach der Pause zählt der erste Klick nicht mehr', () => {
    const { runde, griff, ort } = mit('dose');
    runde.druecke(ort);
    griff.unterbrich();
    warte(runde, knacken.ersterMs);
    expect(arten(runde)).toEqual(['los', 'neu']);
  });
});

test('wer drehen will, macht damit keinen Lärm', () => {
  const { runde, griff } = mit('lade');
  runde.drehe(3);
  runde.drehe(-0.2);
  expect(griff.behaelter).toBeDefined();
  expect(arten(runde)).toEqual([]);
});

describe('die Testhand', () => {
  test('geübt knackt sie beides und nimmt nie die falsche Taste', () => {
    for (let saat = 1; saat <= 6; saat++) {
      const hand = new Testhand('knacken', GEUEBT, saat).spiele();
      expect(hand.runde.geklirrt).toBe(0);
      expect(hand.runde.entwischt).toBe(0);
    }
  });

  test('als Anfänger ist sie beim engen Takt manchmal zu langsam und bekommt das Wort dazu', () => {
    const hinweise = [1, 2, 3, 4, 5, 6].map((saat) => new Testhand('knacken', ANFAENGER, saat, 1).spiele().zaehle('hinweis'));
    expect(Math.max(...hinweise)).toBeGreaterThan(0);
  });
});

test('viel entwischt: Der Spruch redet von der Dose', () => {
  const ergebnis = { ...werteAus(new Runde('knacken', wuerfel(1))), stuecke: 2, entwischt: 3, quote: 0.4 };
  expect(lobart(ergebnis, false)).toBe('entwischt');
  expect(sprueche.nurBei.knacken.entwischt).toContain('DIE DOSE WAR FLOTTER. DAS WIRD SCHON.');
});

test('jedes Gemüse beim Knacken hat ein Bild', () => {
  for (const name of beute.knacken) expect(name in dinge, name).toBe(true);
});
