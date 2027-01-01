import { describe, expect, it } from 'vitest';
import HINWEISE from '../daten/hinweise.json';
import KELLER from '../daten/texte/keller.json';
import STIEGE from '../daten/texte/stiege.json';
import VORZIMMER from '../daten/texte/vorzimmer.json';
import WERTE from '../daten/werte.json';
import { gespraech } from '../src/welt/szene';
import type { Wer } from '../src/welt/typen';
import { Testspieler } from './Testspieler';

const ANFANG = ['vorspiel', 'holHut', 'insVorzimmer', 'holKlangstaebe', 'holHeft'] as const;
/** Die Geschichte in Schritten. Nach jedem kann jemand hängen. */
const WEGE = {
  muffin: [...ANFANG, 'muffinKellertuer', 'lerneHell', 'muffinInDenKeller', 'muffinBerg', 'muffinLade', 'muffinZurUhr', 'muffinInDenGarten', 'muffinFlocken', 'muffinHinauf', 'muffinEisWeich', 'muffinHoltH', 'muffinMitDemH', 'aufDieStiege', 'stiege', 'aufDenDachboden', 'muffinDachboden', 'zurUhr'],
  brownie: [...ANFANG, 'brownieKaeferAuf', 'brownieKaeferZu', 'brownieNachDemKaefer', 'brownieZumVogelhaus', 'brownieMachtPlatz', 'brownieErsterFlug', 'brownieZiehtDieKraehen', 'brownieLachen', 'brownieMitDemG', 'brownieInDenKeller', 'brownieKeller', 'brownieMitDemA', 'aufDieStiege', 'stiege', 'aufDenDachboden', 'brownieDachboden', 'zurUhr'],
} as const;
/** Woran man sieht, dass die Figur in einem Raum schon war */
const WAR_DORT: Record<string, string[]> = {
  kueche: [],
  vorzimmer: ['vorzimmer-begruesst'],
  keller: ['keller-begruesst', 'amt-begruesst'],
  garten: ['im-garten', 'muffin-im-garten'],
  stiege: ['stiege-gestaunt'],
  dachboden: ['bilch-begruesst'],
};

describe('Hinweise', () => {
  it('kommen auch, wenn ein angefangener Ton im Kasterl liegen bleibt', () => {
    const s = new Testspieler('muffin');
    s.bisZumHeft();
    s.tu({ ton: 0 });
    expect(s.welt.kasterl.toene).toEqual([0]);
    s.warte(WERTE.hinweise.sekunden + 15);
    expect(s.gesagt).toContain(HINWEISE.kellertuer.muffin[0]);
    // Der Ton bleibt trotzdem stehen.
    expect(s.welt.kasterl.toene).toEqual([0]);
  });

  // Rückmeldung vom Probespielen: mit dem Hut beim Kühlschrank gestanden und nicht gewusst, wohin
  it.each(['muffin', 'brownie'] as const)('%s hängt mit dem Papier am Kopf nicht beim Kühlschrank fest', (wer) => {
    const s = new Testspieler(wer);
    s.vorspiel();
    // Gleich zum Papier, ohne vorher nach links gegangen zu sein
    s.holHut();
    s.stupse('kuehlschrank');
    expect(s.gesagt.join(' ')).toContain('18:00');
    s.warte(WERTE.hinweise.sekunden * 2 + 20);
    for (const satz of HINWEISE['ins-vorzimmer'][wer]) expect(s.gesagt).toContain(satz);
    s.insVorzimmer();
    expect(s.welt.raum.id).toBe('vorzimmer');
    const bisher = s.gesagt.length;
    s.warte(WERTE.hinweise.sekunden + 10);
    expect(s.gesagt.slice(bisher)).not.toContain(HINWEISE['ins-vorzimmer'][wer][0]);
  });

  it('nach dem Papier läuft die andere Figur zur Tür', () => {
    const s = new Testspieler('muffin');
    s.vorspiel();
    s.waehle('papier');
    s.welt.schritt({ stupsen: true });
    let links = 999;
    for (let i = 0; i < 60 * 60; i++) {
      s.welt.schritt(s.welt.wartetAufWeiter ? { weiter: true } : {});
      links = Math.min(links, s.welt.figuren.brownie.x);
    }
    expect(links).toBeLessThan(40);
  });

  it.each(['muffin', 'brownie'] as const)('%s hört nach jedem Schritt in jedem Raum einen Wink', (wer: Wer) => {
    const s = new Testspieler(wer);
    const stumm: string[] = [];
    for (const schritt of WEGE[wer]) {
      s[schritt]();
      const stand = s.gespeichert!;
      for (const [raum, merker] of Object.entries(WAR_DORT)) {
        if (raum !== stand.raum && merker.length && !merker.some((m) => stand.merker.includes(m))) continue;
        const t = new Testspieler(wer, 1, { ...structuredClone(stand), raum, von: '' });
        t.fertig();
        const raetsel = t.welt.hinweise.aktuell()!.id;
        const bisher = t.gesagt.length;
        t.warte(WERTE.hinweise.sekunden + 15);
        if (t.gesagt.length === bisher) stumm.push(`${schritt}: ${raetsel} in ${raum}`);
      }
    }
    expect(stumm).toEqual([]);
  }, 60000);

  it('wer nach beiden Sätzen noch hängt, wird einmal aufs Heft gestoßen', () => {
    const s = new Testspieler('muffin');
    s.bisZumHeft();
    s.warte(WERTE.hinweise.sekunden * 5);
    expect(s.gesagt.filter((g) => g === HINWEISE.heftwink.muffin)).toHaveLength(1);
    expect(s.gesagt.indexOf(HINWEISE.heftwink.muffin)).toBeGreaterThan(s.gesagt.indexOf(HINWEISE.kellertuer.muffin[1]));
    expect(s.welt.hinweise.loesung()).toBeTruthy();
  });

  it('im falschen Raum heißt es zuerst, wo es weitergeht, und dort kommen dann beide Sätze', () => {
    const s = new Testspieler('muffin');
    s.bisZumHeft();
    s.muffinKellertuer();
    s.lerneHell();
    s.muffinInDenKeller();
    const t = new Testspieler('muffin', 1, { ...structuredClone(s.gespeichert!), raum: 'vorzimmer', von: '' });
    t.fertig();
    t.warte(WERTE.hinweise.sekunden + 8);
    expect(t.gesagt).toContain(HINWEISE.woanders.keller.muffin);
    expect(t.gesagt).not.toContain(HINWEISE.licht.muffin[0]);
  });
});

describe('Ziele', () => {
  it('am Dachboden meint Muffin von selbst, was den Bilch noch stört', () => {
    const s = new Testspieler('muffin');
    for (const schritt of WEGE.muffin.slice(0, WEGE.muffin.indexOf('muffinDachboden'))) s[schritt]();
    for (const id of ['laterne', 'luke', 'nest']) {
      s.welt.figur.x = s.welt.alleZiele().find((z) => z.id === id)!.x;
      expect(s.welt.ziel?.id).toBe(id);
    }
  });
});

describe('Was beim Probespielen hängen ließ', () => {
  const bis = (wer: Wer, schritt: string): Testspieler => {
    const s = new Testspieler(wer);
    for (const name of WEGE[wer]) {
      s[name as (typeof WEGE.muffin)[0]]();
      if (name === schritt) break;
    }
    return s;
  };

  it.each(['stupsen', 'weiter'] as const)('wer ein Gespräch schnell wegdrückt (%s), geht nicht gleich durch die Tür zurück', (womit) => {
    const s = bis('muffin', 'holKlangstaebe');
    s.waehle('tuer-kueche');
    s.welt.starte(gespraech([['muffin', 'EINS.'], ['muffin', 'ZWEI.']]));
    for (let n = 0; n < 9; n++) s.tu();
    for (let i = 0; i < 2; i++) {
      s.tu({ [womit]: true });
      for (let n = 0; n < 9; n++) s.tu();
    }
    expect(s.welt.wartetAufWeiter).toBe(false);
    s.tu({ stupsen: true });
    expect(s.welt.raum.id).toBe('vorzimmer');
    for (let n = 0; n < 30; n++) s.tu();
    s.tu({ stupsen: true });
    expect(s.welt.raum.id).toBe('kueche');
  });

  it('solange jemand mitten im Gespräch ist, klingt kein Ton, der dann nicht zählt', () => {
    const s = bis('muffin', 'holHeft');
    s.welt.starte(gespraech([['muffin', 'EINS.'], ['muffin', 'ZWEI.']]));
    s.tu();
    expect(s.welt.schritt({ ton: 0 }).some((e) => e.art === 'ton')).toBe(false);
    expect(s.welt.blase?.text).toBe('EINS.');
  });

  it('nach dem letzten Satz darf man gleich pfeifen, und es zählt ab dem ersten Ton', () => {
    const s = bis('muffin', 'holHeft');
    s.waehle('kellertuer');
    s.welt.starte(gespraech([['muffin', 'EINS.']]));
    s.tu();
    expect(s.welt.wartetAufWeiter).toBe(true);
    s.pfeife('auf');
    expect(s.welt.geloest('kellertuer')).toBe(true);
  });

  it('bei der ersten Melodie wartet das Blinken auf den nächsten Ton', () => {
    const s = new Testspieler('brownie');
    s.fertig();
    const melodie = s.welt.raum.blinkt!(s.welt)!;
    for (const ton of melodie) {
      if (s.welt.kasterl.toene.length) for (let i = 0; i < 200; i++) {
        s.tu();
        expect(s.welt.leuchtet()).toBe(ton);
      }
      s.tu({ ton });
    }
    s.fertig();
    expect(s.welt.geloest('pfiff')).toBe(true);
  });

  it('oben im Vogelhaus wirft ein Druck zu viel auf die Leertaste Brownie nicht hinaus', () => {
    const s = bis('brownie', 'brownieErsterFlug');
    s.waehle('selbst');
    s.pfeife('leicht');
    s.tu({ stupsen: true });
    s.fertig();
    s.warte(3);
    expect(s.welt.geloest('kraehen-im-schnee')).toBe(false);
    s.pfeife('schwer');
    expect(s.welt.geloest('kraehen-im-schnee')).toBe(true);
  });

  it('am Spalt schickt Brownie sich selbst zum Käfer, solange er noch schläft', () => {
    const s = bis('brownie', 'holHeft');
    s.stupse('spalt');
    expect(s.welt.raum.id).toBe('vorzimmer');
    expect(s.gesagt.at(-1)).toBe(VORZIMMER.zug);
  });

  it('ein alter Spielstand mit offener Ladenwand schickt nicht für immer in den Keller', () => {
    const s = bis('muffin', 'muffinMitDemH');
    const stand = structuredClone(s.gespeichert!);
    stand.merker.push('wand-offen');
    expect(new Testspieler('muffin', 1, stand).welt.hinweise.aktuell()?.id).toBe('hinauf');
  });

  it('beim Wunsch von Frau Masche überspringt ein Ton keinen Satz', () => {
    const s = bis('muffin', 'aufDieStiege');
    const letzter = STIEGE.wunsch.at(-1)![1];
    for (let i = 0; i < 60 * 60 && s.welt.blase?.text !== letzter; i++) s.tu(s.welt.wartetAufWeiter ? { weiter: true } : s.welt.laeuftSzene ? {} : { gehe: 1 });
    expect(s.welt.blase?.text).toBe(letzter);
    s.tu({ ton: 0 });
    expect(s.welt.blase?.text).toBe(letzter);
  });

  it('nach der Lade sieht man das F im Maul, und niemand schickt Muffin noch einmal zu den Laden', () => {
    const s = bis('muffin', 'muffinLade');
    s.warte(1);
    expect(s.welt.figur.dauer).toBe('tragen');
    s.stupse('assel');
    expect(s.gesagt.at(-1)).toBe(KELLER.stupsen.assel_fertig[0]);
    s.stupse('wand');
    s.pfeife('auf');
    expect(s.welt.gemerkt('wand-offen')).toBe(false);
  });
});
