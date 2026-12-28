import { expect, test } from 'vitest';
import type { Leveldaten } from '../src/welt/typen';
import { mitteX } from '../src/welt/geometrie';
import { ladeLevel, Spieler } from './Spieler';

/** Wer erwischt wird, muss das Level danach immer noch schaffen können. */

test('1-3 Fällt Muffin mit dem Salatblatt ins Wasser, liegt es wieder am alten Platz', () => {
  const s = new Spieler('1-3');
  const platz = s.welt.funde.find((f) => f.art === 'blatt')!.x;
  s.duldet = 1;
  // Schauen, dann trotzdem blind hineinlaufen.
  s.geh(26).sinn();
  s.bis((w) => w.erwischt === 1, ['rechts']);
  s.bis((w) => w.figur.gefangen === 0);
  const blaetter = s.welt.funde.filter((f) => f.art === 'blatt' && !f.weg);
  expect(blaetter.map((f) => f.x)).toEqual([platz]);
  s.geh(26).sinn().geh(31).spring('rechts').geh(36).spring('rechts').geh(41).spring('rechts').geh(46);
});

test('1-3 Auch ein unterwegs abgeworfenes Blatt kommt zurück', () => {
  const s = new Spieler('1-3');
  s.duldet = 1;
  s.geh(26).sinn().spring();
  s.bis((w) => w.erwischt === 1, ['rechts']);
  s.bis((w) => w.figur.gefangen === 0).geh(26);
});

test('3-3 Hat der Saugroboter den Köder gefressen, gibt es neuen', () => {
  const s = new Spieler('3-3');
  s.als('brownie').geh(11.2);
  s.bis((w) => w.roboter[0].saugt > 0, [], 30).warte(9);
  const heu = s.welt.brocken.filter((b) => b.art === 'altheu' && !b.weg);
  expect(heu).toHaveLength(1);
  expect(mitteX(heu[0]) / 16).toBeCloseTo(9.5, 0);
});

test('4-1 Ein leeres Boot treibt ans Ufer zurück', () => {
  const s = new Spieler('4-1');
  s.duldet = 1;
  s.als('brownie').geh(8.4).maennchen();
  const boot = s.welt.brocken.find((b) => b.art === 'paprika')!;
  s.bis(() => boot.aufBoden).links('paprika').friss(1).bis(() => boot.schwimmt, ['rechts']).geh(12);
  const ufer = boot.x;
  s.geh(20, { springt: true, hoechstens: 20 }).spring('links');
  s.bis((w) => w.erwischt === 1, ['links']);
  s.bis(() => Math.abs(boot.x - ufer) < 2, [], 20);
});

test('4-1 Muffin kann allein übersetzen', () => {
  const s = new Spieler('4-1');
  s.als('brownie').geh(8.4).maennchen();
  const boot = s.welt.brocken.find((b) => b.art === 'paprika')!;
  s.bis(() => boot.aufBoden).links('paprika').friss(1).bis(() => boot.schwimmt, ['rechts']).geh(8);
  s.als('muffin').geh(35, { springt: true, hoechstens: 30 });
});

test('Eine an die Wand gerollte Gurke prallt zurück', () => {
  const karte = ['#..............#', '#....G.B.......#', '################'];
  const s = new Spieler({ id: 'probe', welt: 'auslauf', figuren: ['brownie'], mut: 20, karte } as Leveldaten);
  const gurke = s.welt.brocken[0];
  s.halte(['links'], 0.4).warte(3);
  expect(gurke.x).toBeGreaterThan(60);
});

/** Futter ist nie endgültig weg: Wer es auffrisst, bekommt neues. */

const heil = (s: Spieler, art: string) => s.welt.brocken.filter((b) => b.art === art && !b.weg && b.stufe === 0);

test('1-2 Aufgefressener Kohlrabi kommt am Boden wieder, ohne zu hängen', () => {
  const s = new Spieler('1-2');
  s.geh(13, { springt: true }).geh(27, { springt: true }).maennchen().geh(36.6).maennchen();
  s.bis((w) => w.brocken[0].aufBoden).links('kohlrabi').friss(2);
  expect(heil(s, 'kohlrabi')).toHaveLength(0);
  s.bis(() => heil(s, 'kohlrabi').some((b) => b.aufBoden), [], 4);
  s.links('kohlrabi').bis(() => s.an('a'), ['rechts']).spring('rechts').geh(48);
});

test('2-2 Ist eine Figur schon hinter dem letzten Gatter, kommt die andere allein nach', () => {
  for (const [drueben, allein] of [['brownie', 'muffin'], ['muffin', 'brownie']] as const) {
    const s = new Spieler('2-2');
    // Beide hinter Gatter 2, danach ist der ganze Kohlrabi verspielt.
    s.welt.hole(drueben)!.x = 915;
    s.welt.hole(allein)!.x = 40 * 16;
    const k = s.welt.brocken.filter((b) => b.art === 'kohlrabi')[1];
    k.haengt = false;
    k.x = 897;
    k.y = 130;
    s.als(drueben).dreh('links').friss(2).als(allein);
    s.bis(() => heil(s, 'kohlrabi').some((b) => b.x > 40 * 16 && b.aufBoden), [], 5);
    s.links('kohlrabi', 1).bis(() => s.an('c'), ['rechts']).bis((w) => w.gatter[2].offen === 1).spring('rechts').geh(56.5);
  }
});

test('2-2 Sind beide durch ein Gatter, geht es nicht mehr zu, auch wenn Brownie umkehrt und alles auffrisst', () => {
  const s = new Spieler('2-2');
  s.als('brownie').geh(11.4).maennchen();
  s.bis((w) => w.brocken[0].aufBoden).links('kohlrabi').friss(1).bis(() => s.an('a'), ['rechts']).spring('rechts').geh(23.4).geh(31.5, { springt: true }).geh(34);
  s.als('muffin').bis((w) => s.an('b') && w.figur.x > 31 * 16, ['runter', 'rechts'], 25).spring('rechts').geh(39, { springt: true });
  s.als('brownie').geh(44.4).maennchen();
  s.bis((w) => w.brocken[1].aufBoden).links('kohlrabi', 1).bis(() => s.an('c'), ['rechts']);
  s.als('muffin').bis((w) => w.gatter[2].offen === 1).geh(57, { springt: true });
  // Muffin ist hinter Gatter 3. Brownie frisst den Kohlrabi von der Platte, geht zurück und frisst auch den anderen.
  s.als('brownie').links('kohlrabi', 1).friss(2).warte(2).geh(39, { springt: true }).geh(36, { springt: true }).geh(34).dreh('links').friss(1).warte(2);
  expect(s.an('c')).toBe(false);
  expect(s.spalte('brownie')).toBeLessThan(37);
  s.geh(31, { springt: true });
  expect(s.an('b')).toBe(false);
  s.geh(39.4, { springt: true });
  expect(s.spalte('muffin')).toBeGreaterThan(55);
  s.bis(() => heil(s, 'kohlrabi').some((b) => b.x > 37 * 16), [], 4);
});

test('4-4 Sind beide durch Gatter 1, sperrt sich Brownie links davon nicht mehr aus', () => {
  const s = new Spieler('4-4');
  s.als('brownie').geh(9.4).maennchen();
  s.bis((w) => w.brocken.find((b) => b.art === 'kohlrabi')!.aufBoden).links('kohlrabi').friss(1).geh(24, { springt: true });
  s.als('muffin').bis((w) => s.an('a') && w.figur.x > 20 * 16, ['runter', 'rechts'], 25).spring('rechts').geh(31, { springt: true });
  s.als('brownie').geh(29.5).geh(24).geh(20, { springt: true }).links('kohlrabi').friss(1).warte(2);
  // Wäre Muffin schon über dem Klotz, könnte er ihr nicht mehr helfen: Vom Häuschen dahinter traut er sich nicht so weit zurück.
  s.geh(24).warte(1);
  expect(s.an('a')).toBe(false);
  s.geh(29.5);
});

test('2-2 Der halbe Kohlrabi in der Ecke lässt sich ersetzen', () => {
  const s = new Spieler('2-2');
  s.als('brownie').geh(11.4).maennchen();
  s.bis((w) => w.brocken[0].aufBoden).links('kohlrabi').friss(1).bis(() => s.an('a'), ['rechts']);
  // Zu weit geschoben: Er liegt jetzt hinter dem Gatter, dort kommt nur Muffin hin.
  s.halte(['rechts'], 6);
  s.als('muffin').geh(20, { springt: true }).geh(s.welt.brocken[0].x / 16 - 1.6, { mit: ['runter'] }).halte(['runter', 'rechts'], 0.1);
  s.tick(['runter', 'fressen'], ['fressen']);
  s.bis(() => heil(s, 'kohlrabi').some((b) => b.x < 20 * 16 && b.aufBoden), [], 5);
});

test('3-2 und 4-4 Angebissene Süßkartoffel und Karotte kommen heil zurück', () => {
  for (const id of ['3-2', '4-4']) {
    const s = new Spieler(id);
    for (const art of ['suesskartoffel', 'karotte']) {
      const b = s.welt.brocken.find((x) => x.art === art)!;
      const f = s.welt.hole('brownie')!;
      f.x = b.x - f.b - 2;
      f.y = b.y + b.h - f.h;
      s.als('brownie').dreh('rechts').friss(2);
      s.bis(() => heil(s, art).some((x) => x.aufBoden), [], 5);
    }
  }
});

test('4-4 Muffin kommt von hinten allein wieder auf den Felsen', () => {
  const s = new Spieler('4-4');
  s.welt.hole('muffin')!.x = 54 * 16;
  s.als('muffin').geh(48, { springt: true });
  expect(s.zeile('muffin')).toBeLessThanOrEqual(4);
});

test('4-2 Eine angebissene Zucchini wird ersetzt', () => {
  const s = new Spieler('4-2');
  const z = s.welt.brocken.find((b) => b.art === 'zucchini')!;
  const f = s.welt.hole('brownie')!;
  f.x = 226;
  f.y = 17 * 16 - f.h;
  s.als('brownie').dreh('rechts').friss(1).links('zucchini').friss(1);
  s.bis(() => heil(s, 'zucchini').length === 1, [], 5);
  expect(z.weg).toBe(true);
});

test('1-3 Ein liegen gelassenes Salatblatt kehrt heim', () => {
  const s = new Spieler('1-3');
  const heim = s.welt.funde.find((f) => f.art === 'blatt')!.x;
  s.geh(20).spring().spring('links').geh(16).geh(11).warte(5);
  expect(s.welt.funde.filter((f) => f.art === 'blatt' && !f.weg).map((f) => f.x).concat(s.welt.figur.blatt ? [heim] : [])).toEqual([heim]);
  s.geh(9).geh(26);
});

test('Futter rastet auf der Platte ein, lässt sich aber mit Nachdruck weiterschieben', () => {
  const karte = ['#....................#', '#..B..K...a..........#', '######################'];
  const s = new Spieler({ id: 'probe', welt: 'auslauf', figuren: ['brownie'], mut: 20, karte } as Leveldaten);
  s.bis(() => s.an('a'), ['rechts']).halte(['rechts'], 0.5);
  expect(s.an('a')).toBe(true);
  s.halte(['rechts'], 1.5);
  expect(s.an('a')).toBe(false);
});

test('Klemmt Futter an der Wand, sagt das Spiel es', () => {
  const karte = ['#..............#', '#..B..K........#', '################'];
  const s = new Spieler({ id: 'probe', welt: 'auslauf', figuren: ['brownie'], mut: 20, karte } as Leveldaten);
  s.halte(['rechts'], 6);
  expect(s.gemeldet.filter((g) => g === 'klemmt:brownie')).toHaveLength(1);
  s.friss(2).bis(() => heil(s, 'kohlrabi').length === 1, [], 4);
});

test('1-3 Der hohle Boden schließt sich nicht über Muffin', () => {
  const s = new Spieler('1-3');
  s.welt.figur.x = 46 * 16;
  s.geh(50, { springt: true }).geh(51.5).warte(8).spring('rechts').geh(56);
});

test('Futter kommt nicht durch ein offenes Gatter', () => {
  const s = new Spieler('1-2');
  s.geh(13, { springt: true }).geh(27, { springt: true }).maennchen().geh(36.6).maennchen();
  s.bis((w) => w.brocken[0].aufBoden).halte(['rechts'], 8);
  expect(mitteX(s.welt.brocken[0]) / 16).toBeLessThan(46);
  s.friss(2).bis(() => heil(s, 'kohlrabi').some((b) => b.aufBoden), [], 4);
});

test('4-4 Das Boot kommt auch ans rechte Ufer zu Brownie', () => {
  const s = new Spieler('4-4');
  const boot = s.welt.brocken.find((b) => b.art === 'paprika')!;
  Object.assign(boot, { haengt: false, stufe: 1, x: 62 * 16, y: 144 });
  s.welt.hole('brownie')!.x = 79 * 16;
  s.als('brownie').bis(() => boot.x + boot.b > 78.5 * 16, [], 30);
  s.geh(55, { springt: true, hoechstens: 30 });
});

test('3-2 und 4-4 Muffin kann von rechts allein zurück und Brownie die Karotte schicken', () => {
  for (const [id, start, vor] of [['3-2', 46, 32], ['4-4', 54, 47.5]] as const) {
    const s = new Spieler(id);
    s.welt.hole('muffin')!.x = start * 16;
    s.als('muffin').geh(start).geh(vor, { springt: true }).dreh('links');
    s.bis((w) => w.brocken.some((b) => b.steckt), ['links'], 8);
  }
});

test('Niemand sprintet von der Platte durchs Gatter', () => {
  for (const id of ['1-2', '2-2', '3-1', '4-4']) {
    for (const wer of ['muffin', 'brownie'] as const) {
      const muster = new Spieler(id);
      for (const platte of muster.welt.schalter.filter((x) => x.art === 'platte')) {
        const s = new Spieler(id);
        const f = s.welt.hole(wer);
        if (!f) continue;
        const gatter = s.welt.gatter.find((g) => g.ziffer === s.welt.level.verbindungen![platte.zeichen][0])!;
        for (const g of s.welt.figuren) g.x = platte.x - 80;
        s.duldet = 99;
        s.als(wer).halte(['rechts'], 3);
        expect(mitteX(f), `${id} ${wer} Platte ${platte.zeichen}`).toBeLessThan(gatter.x);
      }
    }
  }
});

test('3-2 und 4-4 Eine Karotte an der Kante versperrt Muffin nicht den Aufstieg', () => {
  // Überall, wo die Karotte auf der Kante liegen kann, von fast unten bis ganz oben.
  for (const [id, kante, oben] of [['3-2', 26, 64], ['4-4', 42, 64]] as const) {
    for (let mitte = kante * 16 - 10; mitte <= kante * 16 + 24; mitte += 2) {
      const s = new Spieler(id);
      const k = s.welt.brocken.find((b) => b.art === 'karotte')!;
      k.haengt = false;
      k.x = mitte - k.b / 2;
      k.y = oben - k.h;
      const e = s.welt.brocken.find((b) => b.art === 'suesskartoffel')!;
      e.x = kante * 16 - e.b;
      s.welt.hole('brownie')!.x = (kante - 1.8) * 16;
      s.welt.hole('brownie')!.y = e.y - 14;
      s.welt.hole('muffin')!.x = (kante - 4) * 16;
      s.warte(1);
      s.als('muffin').geh(kante - 1.8, { springt: true }).als('brownie').halte(['hoch'], 0.3);
      s.tick(['hoch'], ['wechsel']);
      s.spring().spring('rechts').geh(kante + 0.8).spring('rechts').geh(kante + 3, { springt: true });
    }
  }
});

test('gemuesebeet: Von überall kommt jede Figur allein zum Häuschen zurück', () => {
  // Spalte und Zeile: Boden, unter beiden Hochbeeten, darauf, Pergola, Brett darüber, Gartenbank, oberes Beet.
  const orte = [[33, 8], [46, 8], [77, 8], [22, 5], [60, 6], [38, 4], [47, 4], [44, 2], [69, 6], [77, 2]];
  const unterBeeten = [[17, 8], [22, 8], [27, 8], [57, 8], [62, 8]];
  // Der Kohlrabi hängt oder liegt an einer Stelle, wo er im Weg sein könnte.
  for (const kohlrabi of [undefined, 30, 40, 54]) {
    for (const wer of ['muffin', 'brownie'] as const) {
      for (const [spalte, zeile] of wer === 'muffin' ? [...orte, ...unterBeeten] : orte) {
        const s = new Spieler({ ...ladeLevel('gemuesebeet'), gefahr: undefined });
        if (kohlrabi) Object.assign(s.welt.brocken[0], { haengt: false, x: kohlrabi * 16 + 1, y: 130 });
        const f = s.als(wer).welt.figur;
        Object.assign(f, { x: spalte * 16 - 5, y: (zeile + 1) * 16 - 14 });
        s.warte(0.2);
        if (wer === 'brownie') s.geh(4, { springt: true, hoechstens: 40 });
        else {
          if (unterBeeten.some(([x]) => x === spalte)) s.geh(spalte > 50 ? 53 : 13, { mit: ['runter'], hoechstens: 40 });
          if (spalte > 29) s.geh(32, { springt: true, hoechstens: 40 });
          // Schiebt sie den Kohlrabi vor den Durchschlupf, frisst sie ihn auf. Er liegt dann wieder unter der Pergola.
          if (spalte > 29 && s.welt.brocken[0].x < 32 * 16) s.geh(31.3).bis((w) => w.brocken[0].weg, ['fressen'], 6);
          s.geh(13, { mit: ['runter'], hoechstens: 40 }).geh(4);
        }
      }
    }
  }
});
