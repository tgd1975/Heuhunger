/**
 * Vorlage für Proben an einer Karte, ohne im Repo etwas zu ändern. Aus dem Projektordner:
 *   mkdir -p /tmp/probe && cp .claude/skills/neues-level/probe.vorlage.ts /tmp/probe/probe.test.ts
 *   npx vitest run --root "$PWD" --dir /tmp/probe
 * Unverändert misst sie, wie hoch und wie weit die beiden springen.
 */
import { test } from 'vitest';

const { Spieler } = await import(`${process.cwd()}/tests/Spieler.ts`);
type Wer = 'muffin' | 'brownie';

const level = (wer: Wer, zeichen: (x: number, y: number) => string) => ({
  id: 'probe', welt: 'gehege', figuren: [wer], mut: 99,
  karte: Array.from({ length: 11 }, (_, y) =>
    Array.from({ length: 40 }, (_, x) => (x === 0 || x === 39 ? '#' : zeichen(x, y))).join('')),
});

/** Kommt die Figur vom Boden auf eine Stufe dieser Höhe? */
function schafftHoehe(wer: Wer, hoehe: number): boolean {
  const start = wer[0].toUpperCase();
  const s = new Spieler(level(wer, (x, y) => (y > 8 || (x > 9 && y > 8 - hoehe) ? '#' : x === 5 && y === 8 ? start : '.')));
  s.geh(8);
  for (let i = 0; i < 3; i++) s.spring('rechts').halte(['rechts'], 0.2);
  return s.zeile(wer) < 9 - hoehe + 0.1;
}

/** Kommt sie auf gleicher Höhe über eine Lücke? Probiert jeden Absprungpunkt. */
function schafftWeite(wer: Wer, luecke: number): boolean {
  const start = wer[0].toUpperCase();
  for (let abstand = 0; abstand < 30; abstand++) {
    const s = new Spieler(level(wer, (x, y) => ((x < 12 || x >= 12 + luecke) && y > 5 ? '#' : x === 5 && y === 5 ? start : y === 10 ? 'w' : '.')));
    s.duldet = Infinity;
    const f = s.welt.figur;
    while (f.x < 12 * 16 - abstand) s.tick(['rechts']);
    s.tick(['rechts', 'sprung'], ['sprung']);
    for (let i = 0; i < 150 && !s.welt.erwischt; i++) {
      s.tick(['rechts', 'sprung']);
      if (f.aufBoden && f.x > (12 + luecke) * 16 - 10) return true;
    }
  }
  return false;
}

test('Sprünge messen', () => {
  const zeilen = (['muffin', 'brownie'] as const).map((wer) => {
    const zahlen = [1, 2, 3, 4, 5, 6, 7, 8];
    return `${wer}: ${zahlen.filter((n) => schafftHoehe(wer, n)).at(-1)} hoch, ${zahlen.filter((n) => schafftWeite(wer, n)).at(-1)} weit`;
  });
  process.stdout.write(`${zeilen.join('\n')}\n`);
});
