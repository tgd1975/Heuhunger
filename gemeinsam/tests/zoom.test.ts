import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { fenstermasse, sperreZoom } from '../rahmen/zoom';

type Hoerer = (e: object) => void;
const klassen = new Set<string>();
const sicht = { scale: 1, hoerer: undefined as Hoerer | undefined, addEventListener: (_: string, h: Hoerer) => (sicht.hoerer = h) };
let hoerer: Record<string, Hoerer>;
let gemeldet: string[];

beforeEach(() => {
  klassen.clear();
  hoerer = {};
  gemeldet = [];
  sicht.scale = 1;
  vi.stubGlobal('navigator', { maxTouchPoints: 5 });
  vi.stubGlobal('document', {
    documentElement: {
      clientWidth: 390,
      clientHeight: 664,
      classList: { contains: (k: string) => klassen.has(k), toggle: (k: string, an: boolean) => (an ? klassen.add(k) : klassen.delete(k)) },
    },
  });
  vi.stubGlobal('window', {
    visualViewport: sicht,
    // Safari misst hier den Ausschnitt.
    get innerWidth() {
      return 390 / sicht.scale;
    },
    get innerHeight() {
      return 664 / sicht.scale;
    },
    addEventListener: (art: string, h: Hoerer) => (hoerer[art] = h),
    dispatchEvent: (e: Event) => gemeldet.push(e.type),
  });
  sperreZoom();
});
afterEach(() => vi.unstubAllGlobals());

/** `art`: worauf der Finger trifft, etwa 'button' */
function finger(timeStamp: number, art = 'div', click = vi.fn()) {
  const closest = (auswahl: string): object | null => (auswahl.split(', ').includes(art) ? { click } : null);
  return { timeStamp, cancelable: true, target: { closest }, preventDefault: vi.fn() };
}

function zoome(scale: number): void {
  sicht.scale = scale;
  sicht.hoerer!({});
}

test('gezoomt zählt das ganze Fenster, nicht der Ausschnitt', () => {
  expect(fenstermasse()).toEqual({ breit: 390, hoch: 664 });
  zoome(1.6);
  expect(fenstermasse()).toEqual({ breit: 390, hoch: 664 });
});

test('Spielknöpfe und leere Flächen lösen keine Geste aus', () => {
  const e = finger(0);
  hoerer.touchstart(e);
  expect(e.preventDefault).toHaveBeenCalled();
  const zwei = { preventDefault: vi.fn() };
  hoerer.gesturestart(zwei);
  expect(zwei.preventDefault).toHaveBeenCalled();
});

test('Berührungen im Bild bleiben für Phaser unangetastet, sonst übergeht es sie', () => {
  const e = finger(0, '#spiel canvas');
  hoerer.touchstart(e);
  hoerer.touchend(e);
  expect(e.preventDefault).not.toHaveBeenCalled();
});

test('schnell zweimal auf einen Eckknopf sind zwei Klicks und kein Zoom', () => {
  const click = vi.fn();
  const [erster, zweiter, spaeter] = [1000, 1200, 2000].map((zeit) => finger(zeit, 'button', click));
  hoerer.touchstart(erster);
  hoerer.touchend(erster);
  // Den ersten Klick macht der Browser selbst.
  expect(erster.preventDefault).not.toHaveBeenCalled();
  expect(click).not.toHaveBeenCalled();
  hoerer.touchend(zweiter);
  expect(zweiter.preventDefault).toHaveBeenCalled();
  expect(click).toHaveBeenCalledTimes(1);
  hoerer.touchend(spaeter);
  expect(spaeter.preventDefault).not.toHaveBeenCalled();
});

test('aus dem Zoom kommt man heraus, auch über dem Bild von Phaser', () => {
  zoome(1.6);
  expect(klassen).toContain('gezoomt');
  for (const art of ['touchstart', 'touchmove']) {
    const e = finger(0);
    const verhindert = e.preventDefault;
    hoerer[art](e);
    // Das ruft danach Phaser auf.
    e.preventDefault();
    expect(verhindert).not.toHaveBeenCalled();
  }
  const zwei = { preventDefault: vi.fn() };
  hoerer.gesturestart(zwei);
  expect(zwei.preventDefault).not.toHaveBeenCalled();
  zoome(1);
  expect(klassen).not.toContain('gezoomt');
  // Beim Hinein- und beim Herauszoomen ordnet sich das Bild neu.
  expect(gemeldet).toEqual(['resize', 'resize']);
});
