import { describe, expect, test } from 'vitest';
import { unten } from '../src/welt/geometrie';
import { geschafft, Paar, Person, type Weg } from './Paar';
import { geschafft as alleinGeschafft } from './Spieler';
import { alleinWeiter, ladeZuZweit } from './zuzweit-level';

/** Welt 1 zu zweit: Muffin geht unten, Brownie oben. Beide Personen drücken gleichzeitig. */

function spiele(id: string, wege: (p: Paar, m: Person, b: Person) => { muffin(): Weg; brownie(): Weg }): Paar {
  const p = new Paar(ladeZuZweit(id));
  const weg = wege(p, new Person(p, 'muffin'), new Person(p, 'brownie'));
  p.spiele({ muffin: weg.muffin(), brownie: weg.brownie() });
  geschafft(p);
  return p;
}

const kohlrabi = (p: { welt: Paar['welt'] }) => p.welt.brocken.find((b) => b.art === 'kohlrabi' && !b.weg)!;

describe('gleichzeitig', () => {
  test('z1-1: Riegel für die eine, Hebel für den anderen', () => {
    spiele('z1-1', (p, m, b) => ({
      *muffin() {
        yield* m.geh(17, { springt: true });
        yield* m.geh(27, { mit: ['runter'] });
        yield* m.geh(32);
        yield* m.spring('rechts');
        yield* m.geh(35);
        yield* m.geh(39.5);
        yield* m.bis(() => p.an('h'));
        yield* m.geh(43);
        yield* m.geh(51, { mit: ['runter'] });
        yield* m.geh(55);
      },
      *brownie() {
        yield* b.geh(25.5, { springt: true });
        yield* b.spring();
        yield* b.geh(26);
        yield* b.geh(29);
        yield* b.bis(() => p.an('r'));
        yield* b.geh(38);
        yield* b.halte(['hoch'], 0.3);
        yield* b.geh(55, { springt: true });
      },
    }));
  });

  test('z1-2: Muffin sitzt, Brownie holt, Muffin schiebt', () => {
    spiele('z1-2', (p, m, b) => ({
      *muffin() {
        yield* m.geh(12);
        yield* m.bis(() => p.spalte('brownie') > 16.5);
        yield* m.geh(19, { springt: true });
        yield* m.bis(() => kohlrabi(p).aufBoden && unten(kohlrabi(p)) > 150);
        yield* m.links('kohlrabi');
        yield* m.bis(() => p.an('b'), ['rechts']);
        yield* m.spring('rechts');
        yield* m.geh(39.6);
        yield* m.geh(46, { springt: true });
        yield* m.bis(() => p.an('h'));
        yield* m.geh(53.4);
        yield* m.geh(59, { mit: ['runter'] });
        yield* m.geh(61);
      },
      *brownie() {
        yield* b.geh(13.5);
        yield* b.bis(() => p.an('a'));
        yield* b.geh(23);
        yield* b.halte(['hoch'], 0.3);
        yield* b.geh(32.5);
        yield* b.geh(35.5, { springt: true });
        yield* b.geh(45.5, { springt: true });
        yield* b.bis(() => p.an('c'));
        yield* b.geh(51);
        yield* b.halte(['hoch'], 0.3);
        yield* b.geh(61);
      },
    }));
  });

  test('z1-3: Muffin schaut, Brownie hüpft', () => {
    const p = spiele('z1-3', (p, m, b) => ({
      *muffin() {
        yield* m.geh(8);
        yield* m.geh(16, { mit: ['runter'] });
        yield* m.bis(() => p.spalte('brownie') > 17);
        yield* m.halte(['sinn'], 0.6);
        yield* m.geh(36.5);
        yield* m.bis(() => p.an('h'));
        yield* m.geh(44.7);
        yield* m.spring('rechts');
        yield* m.geh(49);
        yield* m.spring();
        yield* m.geh(49.4);
        yield* m.spring('rechts');
        yield* m.geh(58);
        yield* m.bis(() => p.spalte('brownie') > 52.5);
        yield* m.halte(['sinn'], 0.6);
        yield* m.geh(71.5);
        yield* m.bis(() => p.an('i'));
        yield* m.geh(78);
      },
      *brownie() {
        yield* b.bis(() => p.welt.sondiert > 0, ['rechts']);
        expect(p.spalte('brownie')).toBeLessThan(19);
        yield* b.geh(19.9);
        yield* b.spring('rechts');
        yield* b.geh(24.8);
        yield* b.spring('rechts');
        yield* b.geh(29.8);
        yield* b.spring('rechts');
        yield* b.geh(37);
        yield* b.halte(['hoch'], 0.3);
        // In die Grube um das Leckerli und wieder heraus.
        yield* b.geh(41.5);
        yield* b.spring();
        yield* b.spring('rechts');
        yield* b.geh(45.5);
        yield* b.bis(() => p.an('r'));
        yield* b.geh(53);
        yield* b.bis(() => p.welt.sondiert > 0);
        yield* b.geh(54.8);
        yield* b.spring('rechts');
        yield* b.geh(59.8);
        yield* b.spring('rechts');
        yield* b.geh(66.8);
        yield* b.spring('rechts');
        yield* b.geh(73);
        yield* b.halte(['hoch'], 0.3);
        yield* b.geh(75.5);
        yield* b.spring();
        yield* b.geh(76);
        yield* b.geh(78);
      },
    }));
    expect(p.gemeldet).toContain('blick_noetig');
  });

  test('z1-4: Brownie riecht, Muffin frisst sich durch', () => {
    const p = spiele('z1-4', (p, m, b) => ({
      *muffin() {
        yield* m.geh(9);
        yield* m.bis(() => p.welt.geschnuppert > 0);
        yield* m.geh(12.4);
        // Zuerst das Leckerli hinter dem falschen Loch, das hat er sich verdient.
        yield* m.friss(3);
        yield* m.geh(18, { mit: ['runter'] });
        yield* m.geh(12, { mit: ['runter'] });
        yield* m.spring();
        yield* m.geh(12.4);
        yield* m.friss(3);
        yield* m.geh(28.5, { mit: ['runter'] });
        yield* m.geh(30);
        yield* m.bis(() => kohlrabi(p).aufBoden && unten(kohlrabi(p)) > 150);
        yield* m.links('kohlrabi');
        yield* m.bis(() => p.an('a'), ['rechts']);
        yield* m.spring('rechts');
        yield* m.geh(51.5);
        yield* m.bis(() => p.spalte('brownie') > 51 && p.welt.geschnuppert > 0);
        yield* m.geh(53.4);
        yield* m.friss(3);
        yield* m.geh(61, { mit: ['runter'] });
        yield* m.geh(61.4);
        yield* m.friss(3);
        yield* m.geh(65.4, { mit: ['runter'] });
        yield* m.geh(60.7, { mit: ['runter'] });
        yield* m.spring();
        yield* m.geh(61.4);
        yield* m.friss(3);
        yield* m.geh(69, { mit: ['runter'] });
        yield* m.geh(74.5);
        yield* m.bis(() => p.an('h'));
        yield* m.geh(81);
      },
      *brownie() {
        yield* b.geh(12);
        yield* b.halte(['sinn'], 0.6);
        yield* b.geh(24.5, { springt: true });
        yield* b.spring();
        yield* b.geh(25);
        yield* b.geh(30);
        yield* b.bis(() => p.an('r'));
        yield* b.geh(37);
        yield* b.halte(['hoch'], 0.3);
        yield* b.geh(45.5);
        yield* b.bis(() => p.an('a'));
        yield* b.geh(53);
        yield* b.halte(['sinn'], 0.6);
        yield* b.geh(69.5, { springt: true });
        yield* b.bis(() => p.an('s'));
        yield* b.geh(75);
        yield* b.halte(['hoch'], 0.3);
        yield* b.geh(81);
      },
    }));
    expect(p.gemeldet).toContain('geschnuppert:brownie');
  });
});

/** Eine Person geht: Die andere wechselt zwischen den beiden und schafft es trotzdem. */
describe('allein weiter', () => {
  test('z1-1', () => {
    const p = new Paar(ladeZuZweit('z1-1'));
    p.halte(['rechts'], ['rechts'], 1);
    const s = alleinWeiter(p);
    s.als('muffin').geh(17, { springt: true }).geh(27, { mit: ['runter'] }).geh(32).spring('rechts').geh(35).geh(39.5);
    s.als('brownie').geh(25.5, { springt: true }).spring().geh(26).geh(38).maennchen().geh(55, { springt: true });
    s.als('muffin').geh(43).geh(51, { mit: ['runter'] }).geh(55);
    alleinGeschafft(s);
  });

  test('z1-2: Muffin bleibt auf der Platte sitzen, wenn man zu Brownie wechselt', () => {
    const p = new Paar(ladeZuZweit('z1-2'));
    p.halte(['rechts'], ['rechts'], 1);
    const s = alleinWeiter(p);
    s.als('muffin').geh(12).als('brownie').geh(23).maennchen().geh(32.5).geh(35.5, { springt: true }).geh(45.5, { springt: true });
    s.als('muffin').geh(19, { springt: true }).links('kohlrabi').bis(() => s.an('b'), ['rechts']).spring('rechts').geh(39.6).geh(46, { springt: true });
    s.als('brownie').geh(51).maennchen().geh(61);
    s.als('muffin').geh(53.4).geh(59, { mit: ['runter'] }).geh(61);
    alleinGeschafft(s);
  });

  test('z1-3: Was Muffin sieht, leuchtet nach dem Wechseln weiter', () => {
    const p = new Paar(ladeZuZweit('z1-3'));
    p.halte(['rechts'], ['rechts'], 1);
    const s = alleinWeiter(p);
    s.als('brownie').geh(18).als('muffin').geh(8).geh(16, { mit: ['runter'] }).sinn();
    s.als('brownie').geh(19.9).spring('rechts').geh(24.8).spring('rechts').geh(29.8).spring('rechts').geh(37).maennchen();
    s.geh(41.5).spring().spring('rechts').geh(45.5);
    s.als('muffin').geh(44.7).spring('rechts').geh(49).spring().geh(49.4).spring('rechts').geh(58);
    s.als('brownie').geh(53).als('muffin').sinn();
    s.als('brownie').geh(54.8).spring('rechts').geh(59.8).spring('rechts').geh(66.8).spring('rechts').geh(73).maennchen();
    s.geh(75.5).spring().geh(76).geh(78);
    s.als('muffin').geh(78);
    alleinGeschafft(s);
  });

  test('z1-4', () => {
    const p = new Paar(ladeZuZweit('z1-4'));
    p.halte(['rechts'], ['rechts'], 1);
    const s = alleinWeiter(p);
    s.als('brownie').geh(12).sinn();
    s.als('muffin').geh(12.4).friss(3).geh(18, { mit: ['runter'] }).geh(12, { mit: ['runter'] }).spring().geh(12.4).friss(3).geh(28.5, { mit: ['runter'] }).geh(30);
    s.als('brownie').geh(24.5, { springt: true }).spring().geh(25).geh(37).maennchen();
    s.als('muffin').links('kohlrabi').bis(() => s.an('a'), ['rechts']).spring('rechts').geh(51.5);
    s.als('brownie').geh(53).sinn().geh(69.5, { springt: true });
    s.als('muffin').geh(53.4).friss(3).geh(61, { mit: ['runter'] }).geh(61.4).friss(3).geh(65.4, { mit: ['runter'] }).geh(60.7, { mit: ['runter'] });
    s.spring().geh(61.4).friss(3).geh(69, { mit: ['runter'] }).geh(74.5);
    s.als('brownie').geh(75).maennchen().geh(81);
    s.als('muffin').geh(81);
    alleinGeschafft(s);
  });
});
