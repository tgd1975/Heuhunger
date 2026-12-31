import { describe, expect, it } from 'vitest';
import HINWEISE from '../daten/hinweise.json';
import type { Wer } from '../src/welt/typen';
import { Testspieler } from './Testspieler';

/** Was nach dem Neuladen gleich sein muss: alles, was nicht zappelt */
function bild(s: Testspieler) {
  const w = s.welt;
  const fest = w.dinge().filter((d) => /^(stab-|haken-|scheibe|eiszapfen|flocken|luke|brett)/.test(d.name));
  return {
    raum: w.raum.id,
    tonzahl: w.tonzahl,
    dinge: fest.map((d) => `${d.name}:${d.zustand}`),
    ziele: w
      .alleZiele()
      .map((z) => z.id)
      .sort(),
    raetsel: w.hinweise.aktuell()?.id,
  };
}

function ladenAendertNichts(s: Testspieler, wann: string): void {
  s.warte(0.2);
  const vorher = bild(s);
  s.neuLaden();
  expect(bild(s), wann).toEqual(vorher);
}

/** Das offene Rätsel und seine zwei Sätze */
function raetsel(s: Testspieler, id: string): void {
  s.warte(0.1);
  expect(s.welt.hinweise.aktuell()?.id).toBe(id);
  const eintrag = (HINWEISE as unknown as Record<string, Partial<Record<Wer, unknown[]>> & { loesung?: string }>)[id];
  expect(eintrag?.[s.wer], `${id} für ${s.wer}`).toHaveLength(2);
  const loesung = s.welt.hinweise.loesung();
  expect(loesung, id).toBeTruthy();
  expect(loesung).not.toContain('{');
}

/** Beide Sätze kommen wirklich, wenn man lange genug hängt. */
function hinweiseKommen(s: Testspieler): void {
  const vorher = s.gesagt.length;
  s.warte(200);
  expect(s.gesagt.length - vorher, s.welt.hinweise.aktuell()?.id).toBeGreaterThanOrEqual(2);
}

describe('Kapitel 1: Brownie im Garten', () => {
  it('holt das G und trifft Muffin bei der Uhr, mit Neuladen nach jedem Rätsel', () => {
    const s = new Testspieler('brownie');
    s.bisZumHeft();
    s.brownieBisZumGarten();
    expect(s.welt.raum.id).toBe('garten');
    expect(s.gesagt).toContain('DER SCHNEE STEHT!');
    s.brownieZumVogelhaus();
    expect(s.gesagt).toContain('WIR VERSTECKEN ES GUT.');
    raetsel(s, 'kraehen-finster');
    s.brownieMachtPlatz();
    expect(s.welt.geloest('platz')).toBe(true);
    expect(s.gesagt).toContain('JETZT IST PLATZ! ABER HOCH IST ES.');
    ladenAendertNichts(s, 'Platz');
    raetsel(s, 'leicht-selbst');
    s.brownieErsterFlug();
    expect(s.gesagt).toContain('DIE IST JA GANZ LEICHT.');
    expect(s.welt.gemerkt('hinausgeworfen')).toBe(true);
    ladenAendertNichts(s, 'hinausgeworfen');
    raetsel(s, 'schwer-selbst');
    s.brownieZiehtDieKraehen();
    expect(s.welt.geloest('kraehen-im-schnee')).toBe(true);
    expect(s.gesagt).toContain('PSST! ÜBER EINE KRÄHE LACHT MAN NICHT.');
    ladenAendertNichts(s, 'Krähen im Schnee');
    raetsel(s, 'spatzen-hell');
    s.brownieLachen();
    expect(s.welt.geloest('g-geholt')).toBe(true);
    expect(s.gesagt).toContain('SEIT GERADE.');
    ladenAendertNichts(s, 'G geholt');
    raetsel(s, 'g-in-die-uhr');
    s.brownieMitDemG();
    expect(s.gesagt).toContain('AU! KALT! AU!');
    expect(s.gesagt).toContain('ICH HAB DAS F. UND AUFGERÄUMT.');
    expect(s.gesagt).toContain('FORMULARE.');
    for (const id of ['stab-g', 'g-in-die-uhr', 'treffen-1']) expect(s.welt.geloest(id), id).toBe(true);
    expect(s.welt.tonzahl).toBe(5);
    expect(s.welt.figuren.muffin.da).toBe(false);
    ladenAendertNichts(s, 'erstes Treffen');
    // In den Garten geht es jetzt nicht, die Stiege kommt zuletzt.
    s.stupse('spalt');
    expect(s.gesagt).toContain('DA IST JETZT MUFFIN. MIT HIMMEL!');
    expect(s.welt.raum.id).toBe('vorzimmer');
    raetsel(s, 'hinunter-brownie');
  });

  it('geht mit jeder Saat', () => {
    for (let saat = 2; saat < 30; saat++) {
      const s = new Testspieler('brownie', saat);
      s.brownieKapitel1();
      expect(s.welt.geloest('treffen-1'), `Saat ${saat}`).toBe(true);
    }
  }, 60_000);

  it('bekommt an jedem Rätsel zwei Hinweise', () => {
    const s = new Testspieler('brownie');
    s.bisZumHeft();
    s.brownieBisZumGarten();
    s.brownieZumVogelhaus();
    hinweiseKommen(s);
    s.brownieMachtPlatz();
    hinweiseKommen(s);
    s.brownieErsterFlug();
    hinweiseKommen(s);
    s.brownieZiehtDieKraehen();
    hinweiseKommen(s);
    s.brownieLachen();
    hinweiseKommen(s);
  });

  it('macht auch mit FINSTER auf sich selbst beim Vogelhaus Platz', () => {
    const s = new Testspieler('brownie');
    s.bisZumHeft();
    s.brownieBisZumGarten();
    s.brownieZumVogelhaus();
    s.waehle('selbst');
    s.pfeife('finster');
    expect(s.welt.geloest('platz')).toBe(true);
  });
});

describe('Kapitel 2: Muffin im Garten', () => {
  it('holt das H und trifft Brownie bei der Uhr, mit Neuladen nach jedem Rätsel', () => {
    const s = new Testspieler('muffin');
    s.bisZumHeft();
    s.muffinKapitel1();
    expect(s.welt.geloest('treffen-1')).toBe(true);
    expect(s.gesagt).toContain('ICH HAB DAS G! UND KÖRNDLN!');
    expect(s.welt.tonzahl).toBe(5);
    ladenAendertNichts(s, 'erstes Treffen');
    s.stupse('kellertuer');
    expect(s.gesagt).toContain('DA IST JETZT BROWNIE. ARMES AMT.');
    raetsel(s, 'hinaus-garten');
    s.stupse('spalt');
    expect(s.gesagt).toContain('ICH HAB JA EINEN HUT.');
    expect(s.welt.raum.id).toBe('garten');
    raetsel(s, 'flocken-hart');
    s.muffinFlocken();
    expect(s.gesagt).toContain('DANN GRATIS.');
    expect(s.welt.geloest('flocken-hart')).toBe(true);
    expect(s.gesagt).toContain('NEIN.');
    ladenAendertNichts(s, 'Flocken hart');
    // Nach dem Neuladen steht er beim Spalt, am Boden: einmal hinüber zum Fuß der Flocken.
    s.geh(150);
    s.geh(150);
    raetsel(s, 'hinauf-flocken');
    s.muffinHinauf();
    expect(s.welt.fuss('muffin')).toBeLessThan(80);
    expect(s.gesagt).toContain('DACH.');
    raetsel(s, 'eis-weich');
    s.muffinEisWeich();
    expect(s.welt.geloest('eis-weich')).toBe(true);
    expect(s.gesagt).toContain('ENTSCHULDIGUNG.');
    expect(s.gesagt).toContain('BITTE.');
    raetsel(s, 'h-holen');
    // Oben auf den Flocken ist er woanders als nach dem Neuladen, darum erst hinunter.
    s.geh(150);
    ladenAendertNichts(s, 'Eis weich');
    s.muffinHoltH();
    expect(s.welt.geloest('h-geholt')).toBe(true);
    expect(s.gesagt).toContain('ES WAR OBEN.');
    ladenAendertNichts(s, 'H geholt');
    raetsel(s, 'h-in-die-uhr');
    s.muffinMitDemH();
    for (const id of ['stab-h', 'h-in-die-uhr', 'treffen-2']) expect(s.welt.geloest(id), id).toBe(true);
    expect(s.welt.tonzahl).toBe(7);
    ladenAendertNichts(s, 'zweites Treffen');
    raetsel(s, 'hinauf');
    // Nach dem zweiten Treffen ist außerhalb der Stiege alles erledigt.
    for (const ziel of ['spalt', 'kellertuer']) {
      s.stupse(ziel);
      expect(s.welt.raum.id).toBe('vorzimmer');
      expect(s.gesagt.at(-1)).toBe('DORT IST ALLES ERLEDIGT.');
    }
    s.stupse('begleiter');
    expect(s.gesagt.at(-1)).toBe('HMPF!');
  });

  it('geht mit jeder Saat', () => {
    for (let saat = 2; saat < 30; saat++) {
      const s = new Testspieler('muffin', saat);
      s.bisZumHeft();
    s.muffinKapitel1();
      s.muffinGarten();
      expect(s.welt.geloest('treffen-2'), `Saat ${saat}`).toBe(true);
    }
  }, 60_000);

  it('bekommt an jedem Rätsel zwei Hinweise', () => {
    const s = new Testspieler('muffin');
    s.bisZumHeft();
    s.muffinKapitel1();
    s.stupse('spalt');
    hinweiseKommen(s);
    s.muffinFlocken();
    hinweiseKommen(s);
    s.muffinHinauf();
    hinweiseKommen(s);
    s.muffinEisWeich();
    hinweiseKommen(s);
  });
});

describe('Zweites Treffen: Brownie', () => {
  it('holt das A im Keller, Muffin bringt das H, und dann geht es zur Stiege', () => {
    const s = new Testspieler('brownie');
    s.brownieKapitel1();
    s.brownieInDenKeller();
    expect(s.welt.raum.id).toBe('keller');
    s.brownieKeller();
    expect(s.welt.geloest('a-geholt')).toBe(true);
    expect(s.welt.hatTon(5)).toBe(false);
    ladenAendertNichts(s, 'A geholt');
    raetsel(s, 'a-in-die-uhr');
    s.brownieMitDemA();
    expect(s.welt.geloest('treffen-2')).toBe(true);
    expect(s.welt.hatTon(5)).toBe(true);
    expect(s.welt.tonzahl).toBe(7);
    expect(s.gesagt).toContain('ICH HAB DAS H.');
    expect(s.gesagt).toContain('DANN ICH! HINAUF!');
    ladenAendertNichts(s, 'zweites Treffen');
    raetsel(s, 'hinauf');
    s.stupse('begleiter');
    expect(s.gesagt.at(-1)).toBe('ICH ZÄHL MIT. NULL.');
    s.aufDieStiege();
    expect(s.welt.raum.id).toBe('stiege');
  });
});
