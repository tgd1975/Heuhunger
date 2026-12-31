import { describe, expect, it } from 'vitest';
import HINWEISE from '../daten/hinweise.json';
import WERTE from '../daten/werte.json';
import { Testspieler } from './Testspieler';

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
});
