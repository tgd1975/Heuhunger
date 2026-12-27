import { expect, test } from 'vitest';
import { geschafft, Spieler } from './Spieler';

test('1-1 Unter der Brücke', () => {
  const s = new Spieler('1-1');
  s.geh(20, { springt: true }).geh(27, { mit: ['runter'] });
  s.geh(28, {}).spring().geh(29).spring('rechts');
  s.geh(32).geh(29.5).geh(42, { mit: ['runter'] });
  s.geh(46, { springt: true }).geh(47).spring('rechts').spring('links');
  s.geh(45).geh(47.5).geh(55);
  geschafft(s);
});

test('1-2 Über die Rampe', () => {
  const s = new Spieler('1-2');
  s.geh(13, { springt: true }).geh(22, { springt: true }).spring();
  s.geh(27).maennchen().geh(36.6).maennchen();
  s.bis((w) => w.brocken[0].aufBoden).bis(() => s.an('a'), ['rechts']).spring('rechts').geh(48);
  s.geh(55, { springt: true });
  s.spring();
  s.geh(58, { springt: true }).geh(62, { springt: true }).geh(67, { springt: true }).geh(70);
  geschafft(s);
});

test('1-3 Im Heutunnel', () => {
  const s = new Spieler('1-3');
  s.geh(26).sinn();
  expect(s.welt.sondiert).toBeGreaterThan(9);
  s.geh(31).spring('rechts').geh(36).spring('rechts').geh(41).spring('rechts').geh(46);
  s.geh(50, { springt: true }).geh(51.5).warte(0.5).spring('rechts').geh(56.5);
  s.geh(66, { mit: ['runter'] }).geh(67).spring().spring().geh(67).spring('links').geh(64.5).geh(71);
  geschafft(s);
});

test('1-3 ohne Salatblatt traut sich Muffin nicht weiter', () => {
  const s = new Spieler('1-3');
  s.geh(8).spring('rechts');
  expect(() => s.geh(20)).toThrow(/nicht erreicht/);
  expect(s.gemeldet).toContain('mutlos:muffin');
});

test('1-4 Immer der Nase nach', () => {
  const s = new Spieler('1-4');
  s.geh(17).sinn();
  expect(s.gemeldet).toContain('geschnuppert:brownie');
  s.geh(17).spring().geh(15).spring().geh(18.6, { springt: true }).friss(3).geh(24.6);
  s.geh(16).geh(18.6).friss(3).geh(38);
  s.geh(48, { springt: true }).geh(51, { springt: true }).geh(50).spring('links').geh(47).geh(58.5, { springt: true }).geh(57.5);
  s.dreh('links').friss(3).geh(52).geh(61).maennchen().geh(66);
  geschafft(s);
});

test('1-3 Muffin geht erst auf den hohlen Boden, wenn er geschaut hat', () => {
  const s = new Spieler('1-3');
  s.geh(26);
  expect(() => s.geh(33, { springt: true })).toThrow(/nicht erreicht/);
  expect(s.spalte('muffin')).toBeLessThan(30);
  expect(s.gemeldet).toContain('erst_schauen:muffin');
  // Zurück unters Brett, schauen, dann geht es.
  s.geh(26).sinn().geh(31);
  expect(s.welt.geschaut).toBe(true);
});
