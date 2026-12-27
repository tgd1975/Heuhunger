import { expect, test } from 'vitest';
import { mitteX } from '../src/welt/geometrie';
import { geschafft, Paar, Person, type Weg } from './Paar';

test('2-1 zu zweit: Muffin wartet im Häuschen, dann geht es gemeinsam weiter', () => {
  const p = new Paar('2-1');
  const [m, b] = [new Person(p, 'muffin'), new Person(p, 'brownie')];
  const start = p.spalte('muffin');
  function* muffin(): Weg {
    // Weglaufen geht noch nicht, pfeifen und ducken schon.
    yield* m.halte(['rechts'], 0.5);
    expect(p.spalte('muffin')).toBe(start);
    yield* m.pfeif();
    yield* m.halte(['runter'], 0.3);
    expect(p.figur('muffin').haltung).toBe('kriechen');
    yield* m.bis(() => !p.welt.getrennt);
    yield* m.geh(34, { mit: ['runter'] });
    yield* m.bis(() => Math.abs(p.spalte('brownie') - 38.8) < 0.3 && p.figur('brownie').aufBoden);
    yield* m.geh(38.5);
    yield* m.spring();
    yield* m.spring('rechts');
    yield* m.geh(41);
    yield* m.geh(49.5, { springt: true });
    yield* m.halte(['rechts', 'runter'], 2);
    yield* m.geh(49.5, { mit: ['runter'] });
    yield* m.geh(61, { springt: true });
  }
  function* brownie(): Weg {
    yield* b.geh(12, { springt: true });
    yield* b.geh(14, { springt: true });
    yield* b.geh(20.5);
    yield* b.bis(() => p.an('r'));
    yield* b.geh(38.8);
    yield* b.bis(() => p.spalte('muffin') > 40.5);
    yield* b.geh(41, { springt: true });
    yield* b.geh(44, { springt: true });
    yield* b.geh(42);
    yield* b.geh(50, { springt: true });
    yield* b.geh(56, { springt: true });
    yield* b.geh(61);
  }
  p.spiele({ muffin: muffin(), brownie: brownie() });
  geschafft(p);
  expect(p.gemeldet).toContain('pfiff:muffin');
  expect(p.gemeldet).toContain('treffen:muffin');
  expect(p.gemeldet.some((e) => e.startsWith('wechsel'))).toBe(false);
});

test('2-2 zu zweit: beide lösen die Platten gleichzeitig', () => {
  const p = new Paar('2-2');
  const [m, b] = [new Person(p, 'muffin'), new Person(p, 'brownie')];
  const [erster, zweiter] = p.welt.brocken;
  function* brownie(): Weg {
    yield* b.geh(8.5);
    yield* b.spring();
    yield* b.geh(8.2);
    yield* b.spring('links');
    yield* b.geh(6.5);
    yield* b.geh(4);
    yield* b.geh(11.4);
    yield* b.halte(['hoch'], 0.3);
    yield* b.bis(() => erster.aufBoden);
    yield* b.links('kohlrabi');
    yield* b.friss();
    yield* b.bis(() => p.an('a'), ['rechts']);
    yield* b.spring('rechts');
    yield* b.geh(23.4);
    yield* b.geh(31.5, { springt: true });
    yield* b.geh(36);
    yield* b.bis(() => p.an('b') && p.welt.gatter[1].offen === 1);
    yield* b.geh(49.5);
    yield* b.spring();
    yield* b.geh(49);
    yield* b.spring('links');
    yield* b.geh(46.5);
    yield* b.geh(42.5);
    yield* b.geh(44.4);
    yield* b.halte(['hoch'], 0.3);
    yield* b.bis(() => zweiter.aufBoden);
    yield* b.links('kohlrabi', 1);
    yield* b.bis(() => p.an('c'), ['rechts']);
    yield* b.bis(() => p.welt.gatter[2].offen === 1);
    yield* b.spring('rechts');
    yield* b.geh(68, { springt: true });
  }
  function* muffin(): Weg {
    // Schaut im Häuschen nach, während Brownie schon klettert.
    yield* m.geh(2.2);
    yield* m.halte(['sinn'], 0.6);
    expect(p.welt.sondiert).toBeGreaterThan(0);
    yield* m.bis(() => p.an('a') && p.spalte('brownie') > 20);
    yield* m.bis(() => p.an('b') && mitteX(p.figur('muffin')) > 31 * 16, ['runter', 'rechts']);
    yield* m.spring('rechts');
    yield* m.geh(39, { springt: true });
    yield* m.bis(() => p.an('c') && p.spalte('brownie') > 54);
    yield* m.links('kohlrabi', 1);
    yield* m.spring('rechts');
    yield* m.geh(57, { springt: true });
    yield* m.halte(['rechts', 'runter'], 2.5);
    yield* m.geh(57, { mit: ['runter'] });
    yield* m.geh(68, { springt: true });
  }
  p.spiele({ muffin: muffin(), brownie: brownie() });
  geschafft(p);
});

test('3-2 zu zweit: Süßkartoffel gemeinsam schieben, dann Räuberleiter', () => {
  const p = new Paar('3-2');
  const [m, b] = [new Person(p, 'muffin'), new Person(p, 'brownie')];
  const kartoffel = p.welt.brocken.find((x) => x.art === 'suesskartoffel')!;
  const oben = (wer: 'muffin' | 'brownie'): boolean => p.figur(wer).aufBoden && p.spalte(wer) > 26;
  function* brownie(): Weg {
    yield* b.geh(15, { springt: true });
    yield* b.geh(12.5, { springt: true });
    yield* b.geh(8);
    yield* b.bis(() => p.spalte('muffin') > 8.8);
    // Nur danebenstehen hilft nicht.
    const vorher = kartoffel.x;
    yield* b.halte([], 1);
    expect(kartoffel.x).toBe(vorher);
    yield* b.bis(() => mitteX(kartoffel) > 25 * 16, ['rechts']);
    yield* b.geh(24.2, { springt: true });
    // Erst aufsteigen lassen, dann Männchen machen und oben halten.
    yield* b.bis(() => p.figur('muffin').traeger === p.figur('brownie'));
    yield* b.bis(() => oben('muffin'), ['hoch']);
    yield* b.bis(() => p.welt.brocken.some((x) => x.steckt));
    yield* b.geh(24);
    yield* b.spring('rechts');
    yield* b.geh(24.6);
    yield* b.spring('rechts');
    yield* b.geh(47);
    yield* b.bis(() => p.an('r'));
    yield* b.geh(67, { springt: true });
  }
  function* muffin(): Weg {
    // Erst holt Brownie das Leckerli oben, sonst schieben die beiden die Stufe weg.
    yield* m.geh(6);
    yield* m.bis(() => p.welt.zaehle('leckerli').da === 1);
    yield* m.geh(9);
    yield* m.bis(() => mitteX(kartoffel) > 25 * 16, ['rechts']);
    yield* m.geh(21);
    yield* m.bis(() => p.spalte('brownie') > 24 && p.figur('brownie').aufBoden);
    yield* m.geh(24.2, { springt: true });
    yield* m.bis(() => p.figur('brownie').haltung === 'maennchen' && p.figur('muffin').aufBoden);
    yield* m.spring();
    yield* m.spring('rechts');
    yield* m.geh(26.8);
    yield* m.spring('rechts');
    yield* m.geh(36.4);
    yield* m.bis(() => p.welt.brocken.some((x) => x.steckt), ['links']);
    yield* m.geh(47);
    yield* m.geh(54, { mit: ['runter'] });
    yield* m.geh(56);
    yield* m.halte(['rechts', 'runter'], 2.5);
    yield* m.geh(56, { mit: ['runter'] });
    yield* m.geh(67, { springt: true });
  }
  p.spiele({ muffin: muffin(), brownie: brownie() });
  geschafft(p);
});
