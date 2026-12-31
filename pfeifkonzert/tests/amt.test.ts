import { describe, expect, it } from 'vitest';
import { wuerfle } from '../src/welt/melodien';
import { vorDemAmt } from './staende';
import { Testspieler } from './Testspieler';

const neu = (saat = 1): Testspieler => {
  const s = new Testspieler('brownie', saat, vorDemAmt(saat));
  s.fertig();
  return s;
};

/** Was zu sehen ist. Die Blätter und Flocken, die sich bewegen, gibt es in diesem Keller nicht. */
const bild = (s: Testspieler): string[] => s.welt.dinge().map((d) => `${d.name} ${d.zustand} ${d.x} ${d.y}`);

describe('Kapitel 2: Brownie im Amt', () => {
  it('geht vom Hineinkommen bis zum A', () => {
    const s = neu();
    expect(s.welt.raum.id).toBe('keller');
    expect(s.welt.musik()).toBe('keller-brownie');
    expect(s.gesagt).toContain('ICH WILL ZUM CHEF!');
    s.brownieKeller();
    expect(s.welt.geloest('asseln')).toBe(true);
    expect(s.welt.geloest('a-geholt')).toBe(true);
    // Sie trägt den Stab noch im Maul: Klingen tut das A erst in der Uhr.
    expect(s.welt.hatTon(5)).toBe(false);
    expect(s.gesagt).toContain('WIE SPÄT IST ES?');
    expect(s.gesagt).toContain('... BEWILLIGT.');
    expect(s.gesagt).toContain('DANKE, CHEF!');
    expect(s.welt.ding('oberassel')?.zustand).toBe('ohne');
    // Danach ist es sehr still, und man kommt hinaus.
    expect(s.welt.musik()).toBeNull();
    s.stupse('oberassel');
    expect(s.welt.blase?.text).toBe('SCHÖNEN ABEND. SOBALD EINER IST.');
    s.stupse('kellerstiege');
    expect(s.welt.raum.id).toBe('vorzimmer');
  });

  it('geht mit jeder Saat', () => {
    for (let saat = 2; saat < 40; saat++) {
      const s = neu(saat);
      s.brownieKeller();
      expect(s.welt.geloest('a-geholt'), `Saat ${saat}`).toBe(true);
    }
  });

  it('schickt im Kreis, und beim zweiten Mal kommt der zweite Satz', () => {
    const s = neu();
    for (let runde = 0; runde < 2; runde++) for (const n of [1, 2, 3]) s.stupse(`schalter${n}`);
    for (const satz of [
      'DA BRAUCHEN SIE DEN ANTRAG A 38. SCHALTER 2.',
      'A 38. DAS IST DER GELBE. SCHALTER 3.',
      'DEN GELBEN GIBT ES NUR MIT STEMPEL.',
      'WAREN SIE SCHON BEI SCHALTER 1?',
      'SIE SCHON WIEDER. SCHALTER 2.',
      'IMMER NOCH DER GELBE. SCHALTER 3.',
      'UND? WAREN SIE BEI SCHALTER 1?',
      'DA SCHNARCHT WER!',
    ]) {
      expect(s.gesagt).toContain(satz);
    }
  });

  it('braucht den Kreis nicht: Man kommt jederzeit zu den Schlafenden und hinaus', () => {
    // Ohne einen Schalter anzurühren
    const gleich = neu();
    gleich.waehle('asselreihe');
    gleich.pfeife('auf');
    expect(gleich.welt.geloest('asseln')).toBe(true);
    // Mitten im Kreis hinaus und wieder herein
    const mittendrin = neu();
    mittendrin.stupse('schalter1');
    mittendrin.stupse('schalter2');
    mittendrin.stupse('kellerstiege');
    expect(mittendrin.welt.raum.id).toBe('vorzimmer');
    // Von jedem Schalter aus sind die Schlafenden auszusuchen.
    for (const schalter of ['schalter1', 'schalter2', 'schalter3']) {
      const s = neu();
      s.stupse(schalter);
      s.waehle('asselreihe');
      s.pfeife('auf');
      expect(s.welt.geloest('asseln'), schalter).toBe(true);
    }
  });

  it('ist auch nach lauter falschen Versuchen keine Sackgasse', () => {
    const s = neu();
    for (const ziel of ['asseln', 'schalter1', 'birne', 'wand', 'asselreihe']) {
      s.waehle(ziel);
      for (const zauber of ['zu', 'hell', 'finster', 'leicht', 'schwer'] as const) {
        if (s.welt.kann(zauber === 'zu' ? 'auf' : zauber === 'finster' ? 'hell' : zauber === 'schwer' ? 'leicht' : zauber)) s.pfeife(zauber);
      }
      s.tippe([0, 0, 0, 0]);
    }
    s.stupse('kellerstiege');
    expect(s.welt.raum.id).toBe('vorzimmer');
    // Wieder hinein, mit genau dem, was gespeichert ist
    const wieder = new Testspieler('brownie', 1, { ...structuredClone(s.gespeichert!), raum: 'keller', von: 'vorzimmer' });
    wieder.fertig();
    wieder.brownieKeller();
    expect(wieder.welt.geloest('a-geholt')).toBe(true);
  });

  it('zeigt nach dem Neuladen dasselbe Bild', () => {
    const s = neu();
    s.waehle('asselreihe');
    s.pfeife('auf');
    const wach = bild(s);
    s.neuLaden();
    expect(bild(s)).toEqual(wach);
    s.lerne('hart');
    s.waehle('oberassel');
    s.pfeife('weich');
    s.warte(5);
    const fertig = bild(s);
    s.neuLaden();
    expect(bild(s)).toEqual(fertig);
    expect(s.welt.figuren.brownie.dauer).toBe('tragen');
  });

  it('summt die Oberassel erst, wenn sie da ist, und HART kommt ins Heft', () => {
    const s = neu();
    expect(s.welt.raum.summen!(s.welt)).toEqual([]);
    s.waehle('asselreihe');
    s.pfeife('auf');
    s.lerne('hart');
    expect(s.welt.stand.heft.gelernt).toContain('hart');
    expect(wuerfle(1).hart).toHaveLength(4);
  });
});

describe('Hinweise im Amt', () => {
  const warteAufHinweis = (s: Testspieler): void => s.warte(48);

  it('führt von den Schlafenden zur Oberassel, mit Lösung fürs Heft', () => {
    const s = neu();
    expect(s.welt.hinweise.aktuell()?.id).toBe('asseln');
    warteAufHinweis(s);
    warteAufHinweis(s);
    expect(s.gesagt).toContain('DA SCHLÄFT WER IM DIENST!');
    expect(s.gesagt).toContain('AUFSTEHEN SOLLEN DIE!');
    expect(s.welt.hinweise.loesung()).toBe('STELL DICH ZU DEN SCHLAFENDEN ASSELN. PFEIF C E D E.');
    s.waehle('asselreihe');
    s.pfeife('auf');
    expect(s.welt.hinweise.aktuell()?.id).toBe('oberassel');
    warteAufHinweis(s);
    warteAufHinweis(s);
    expect(s.gesagt).toContain('DAS LIED HAT EINE RÜCKSEITE!');
    expect(s.gesagt).toContain('DIE IST SO HART! ICH PFEIF IHR DAS GEGENTEIL!');
    expect(s.welt.hinweise.loesung()).toBe('HÖR DER OBERASSEL BEIM STEMPELN ZU. PFEIF ES RÜCKWÄRTS.');
  });

  it('schickt vorher durch die Kellertür', () => {
    const stand = vorDemAmt();
    stand.raum = 'vorzimmer';
    stand.von = '';
    const s = new Testspieler('brownie', 1, stand);
    s.fertig();
    expect(s.welt.hinweise.aktuell()?.id).toBe('hinunter-brownie');
    warteAufHinweis(s);
    warteAufHinweis(s);
    expect(s.gesagt).toContain('FORMULARE! DIE KOST ICH!');
    expect(s.gesagt).toContain('DIE KELLERTÜR IST EH OFFEN!');
  });
});
