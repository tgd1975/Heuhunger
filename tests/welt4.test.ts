import { test } from 'vitest';
import { mitteX } from '../src/welt/geometrie';
import { geschafft, Spieler } from './Spieler';

const ruhig = (s: Spieler): Spieler => s.bis((w) => w.gefahren.phase === 'aktiv').bis((w) => w.gefahren.phase === 'ruhe');

/** Paprika holen, anbeißen, ins Wasser schieben und beide einsteigen lassen. */
function legeAb(s: Spieler, haengt: number, ufer: number): void {
  s.als('brownie').geh(haengt + 0.4).maennchen();
  const boot = s.welt.brocken.find((b) => b.art === 'paprika')!;
  s.bis(() => boot.aufBoden).links('paprika').friss(1);
  s.bis(() => boot.schwimmt, ['rechts']).geh(ufer - 1);
  s.als('muffin').geh(mitteX(boot) / 16 - 0.5);
  s.als('brownie').geh(mitteX(boot) / 16 - 0.5, { springt: true });
}

test('4-1 Die Überschwemmung', () => {
  const s = new Spieler('4-1');
  legeAb(s, 8, 13);
  s.geh(23).maennchen().geh(28).spring().geh(35, { springt: true }).geh(41);
  s.als('muffin').geh(35, { springt: true }).geh(41);
  s.als('brownie').links('gurke').friss(1);
  s.bis(() => s.an('t'), ['rechts']).geh(52, { springt: true }).geh(66.6);
  s.als('muffin').geh(66.6, { mit: ['runter'], hoechstens: 20 }).spring().spring('rechts').geh(69);
  s.als('brownie').geh(69, { springt: true }).geh(71.5, { springt: true }).spring().geh(74, { springt: true }).geh(91, { springt: true });
  s.als('muffin').geh(74, { springt: true }).geh(79.5).geh(84, { mit: ['runter'], egal: true, hoechstens: 5 }).geh(79.5, { mit: ['runter'] }).geh(91, { springt: true });
  geschafft(s);
});

test('4-2 Der Kistenturm', () => {
  const s = new Spieler('4-2');
  s.als('brownie').geh(8.7).als('muffin').geh(8.7).spring().spring('rechts').geh(12);
  s.als('brownie').geh(10, { springt: true }).geh(14).geh(25, { springt: true }).geh(14).geh(11, { springt: true }).geh(10.4).spring('links').geh(7.1).spring('rechts').geh(10).geh(14.4);
  const lang = s.welt.brocken.find((b) => b.art === 'zucchini')!;
  s.bis(() => lang.x > 317.5, ['rechts'], 6).geh(23, { springt: true }).geh(25, { springt: true });
  s.als('muffin').geh(12.4).spring('rechts').geh(23, { springt: true }).geh(24.6, { springt: true });
  s.als('brownie').geh(25.2).als('muffin').geh(25).spring().spring('rechts').geh(28);
  s.als('brownie').geh(25).spring('rechts').geh(27).spring('links').geh(24);
  s.als('muffin').geh(27).spring('links').geh(24).als('brownie').halte(['hoch'], 0.3);
  s.tick(['hoch'], ['wechsel']);
  s.spring().spring('links').geh(21.6);
  s.bis((w) => w.brocken.some((b) => b.steckt), ['links'], 6).geh(21);
  s.als('brownie').geh(17).spring('links').geh(16.5).spring('rechts').geh(19).geh(17.5, { springt: true }).geh(20);
  s.geh(28, { springt: true }).als('muffin').geh(28, { springt: true });
  geschafft(s);
});

test('4-3 Drei Gänge', () => {
  const s = new Spieler('4-3');
  s.als('brownie').geh(7.6).friss(2).geh(14).sinn();
  s.als('muffin').geh(14.5, { springt: true }).spring().geh(17, { mit: ['runter'] }).geh(22.5, { mit: ['runter'] });
  s.spring().geh(28, { mit: ['runter'] }).geh(29.5, { mit: ['runter'] }).geh(38, { mit: ['runter'] });
  s.als('brownie').geh(15).spring().spring().geh(15).geh(12.5, { springt: true }).geh(38, { springt: true });
  s.geh(43).als('muffin').geh(41).sinn();
  s.als('brownie').geh(45.4).spring('rechts');
  for (const x of [49.6, 53.6, 58.0, 61.6]) s.geh(x).spring('rechts');
  s.geh(68).maennchen().geh(66.5);
  s.als('muffin').geh(44, { springt: true }).geh(66.5, { springt: true });
  s.als('brownie').geh(74.6).als('muffin').geh(74.6).spring().spring('rechts').geh(77);
  s.geh(89, { springt: true }).geh(84, { mit: ['runter'], egal: true, hoechstens: 6 }).geh(90);
  s.als('brownie').geh(76, { springt: true }).geh(79.5, { springt: true }).spring().geh(82, { springt: true }).geh(90, { springt: true });
  geschafft(s);
});

test('4-4 Der Heusack', () => {
  const s = new Spieler('4-4');
  s.als('brownie').geh(9.4).maennchen();
  const kohlrabi = s.welt.brocken.find((b) => b.art === 'kohlrabi')!;
  s.bis(() => kohlrabi.aufBoden).links('kohlrabi').friss(1).geh(24, { springt: true });
  s.als('muffin');
  s.bis((w) => s.an('a') && w.figur.x > 20 * 16, ['runter', 'rechts'], 25).spring('rechts').geh(31, { springt: true }).als('brownie').geh(29.5);
  s.als('muffin').pfeif().warte(0.3);
  const erdapfel = s.welt.brocken.find((b) => b.art === 'suesskartoffel')!;
  s.bis(() => mitteX(erdapfel) > 40.9 * 16, ['rechts'], 25);
  s.als('brownie').geh(40.2, { springt: true }).als('muffin').geh(40.2, { springt: true }).als('brownie').halte(['hoch'], 0.3);
  s.tick(['hoch'], ['wechsel']);
  s.spring().spring('rechts').geh(42.8).spring('rechts').geh(47.5).dreh('links');
  s.bis((w) => w.brocken.some((b) => b.steckt), ['links'], 6).geh(48.5);
  s.als('brownie').geh(40).spring('rechts').geh(41).spring('rechts').geh(54);
  s.als('muffin').geh(54);
  legeAb(s, 57, 61);
  s.geh(70).maennchen().geh(75).spring().geh(80, { springt: true }).geh(85);
  s.als('muffin').geh(80, { springt: true }).geh(84.8);
  ruhig(s).geh(90);
  s.geh(112);
  s.als('brownie');
  ruhig(s).geh(95);
  ruhig(s).spring().geh(96).spring('rechts').geh(98).geh(105);
  ruhig(s).geh(112);
  geschafft(s);
});
