import { expect, test } from 'vitest';
import { geschafft, Spieler } from './Spieler';

test('2-1 Das weiße Häuschen', () => {
  const s = new Spieler('2-1');
  expect(() => s.als('muffin')).toThrow();
  s.geh(12, { springt: true }).geh(14, { springt: true }).geh(20.5);
  s.bis((w) => !w.getrennt);
  expect(s.gemeldet).toContain('treffen:muffin');
  s.als('muffin').geh(34, { mit: ['runter'] });
  s.als('brownie').geh(38.8).als('muffin').geh(38.5).spring().spring('rechts').geh(41);
  s.als('brownie').geh(41, { springt: true }).geh(44, { springt: true }).geh(42).geh(50, { springt: true }).geh(56, { springt: true }).geh(61);
  s.als('muffin').geh(49.5, { springt: true }).geh(54, { mit: ['runter'], egal: true, hoechstens: 5 }).geh(49.5, { mit: ['runter'] }).geh(61, { springt: true });
  geschafft(s);
});

test('2-2 Zwei Platten, ein Kohlrabi', () => {
  const s = new Spieler('2-2');
  s.als('brownie').geh(8.5).spring().geh(8.2).spring('links').geh(6.5).geh(4).geh(11.4).maennchen();
  s.bis((w) => w.brocken[0].aufBoden).links('kohlrabi').friss(1);
  s.bis(() => s.an('a'), ['rechts']).spring('rechts').geh(23.4).geh(31.5, { springt: true }).geh(34);
  s.als('muffin');
  s.bis((w) => s.an('b') && w.figur.x > 31 * 16, ['runter', 'rechts'], 25).spring('rechts').geh(38, { springt: true });
  s.als('brownie').geh(48.5).spring().geh(48).spring('links').geh(45.5).geh(41.5).geh(43.4).maennchen();
  s.bis((w) => w.brocken[1].aufBoden).links('kohlrabi', 1).bis(() => s.an('c'), ['rechts']);
  s.bis((w) => w.gatter[2].offen === 1).spring('rechts').geh(67, { springt: true });
  s.als('muffin').links('kohlrabi', 1).spring('rechts').geh(56, { springt: true }).geh(61, { mit: ['runter'], egal: true, hoechstens: 5 }).geh(56, { mit: ['runter'] }).geh(67, { springt: true });
  geschafft(s);
});

test('2-3 Gurkenrennen', () => {
  const s = new Spieler('2-3');
  s.als('brownie').geh(7.6).friss(1).geh(9);
  s.bis((w) => w.schalter.find((x) => x.art === 'ziel')!.an);
  s.geh(20, { springt: true }).geh(22.5, { springt: true }).geh(24.5).geh(33);
  s.als('muffin').geh(32, { mit: ['runter'] }).sinn();
  s.als('brownie').geh(36.6).spring('rechts').geh(40.5).spring('rechts').geh(45.5).spring('rechts').geh(50.5).spring('rechts').geh(56).maennchen();
  s.geh(53).spring('links').geh(43, { springt: true }).spring().geh(55);
  s.als('muffin').geh(35, { springt: true }).geh(55, { springt: true }).geh(75, { mit: ['runter'], hoechstens: 25 });
  s.als('brownie').geh(75, { springt: true });
  geschafft(s);
});
