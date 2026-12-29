import { afterEach, beforeEach, expect, test, vi } from 'vitest';

type Hoerer = (e: object) => void;
const NAME = 'muffin-und-brownie-vollbild';
let speicher: Record<string, string>;
let seite: Record<string, Hoerer>;
let fenster: Record<string, Hoerer>;
let knopf: Record<string, Hoerer>;
let dokument: { fullscreenElement: object | null; visibilityState: string; fullscreenEnabled: boolean };
let passt: string[];

function wechsle(element: object | null): Promise<void> {
  dokument.fullscreenElement = element;
  seite.fullscreenchange?.({});
  return Promise.resolve();
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.resetModules();
  [speicher, seite, fenster, knopf] = [{}, {}, {}, {}];
  passt = ['(any-pointer: coarse)'];
  const element = () => ({ dataset: {}, append: vi.fn(), setAttribute: vi.fn(), contains: () => false, addEventListener: (a: string, h: Hoerer) => (knopf[a] = h) });
  dokument = {
    fullscreenElement: null,
    visibilityState: 'visible',
    fullscreenEnabled: true,
    ...{ createElement: element, addEventListener: (a: string, h: Hoerer) => (seite[a] = h) },
    ...{ documentElement: { requestFullscreen: () => wechsle({}) }, exitFullscreen: () => wechsle(null) },
  };
  vi.stubGlobal('document', dokument);
  vi.stubGlobal('window', { addEventListener: (a: string, h: Hoerer) => (fenster[a] = h) });
  vi.stubGlobal('location', { pathname: '/hatschi/' });
  vi.stubGlobal('localStorage', { getItem: (n: string) => speicher[n] ?? null, setItem: (n: string, w: string) => (speicher[n] = w) });
  vi.stubGlobal('matchMedia', (frage: string) => ({ matches: passt.includes(frage) }));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function baue(): Promise<unknown> {
  const { baueVollbildknopf } = await import('../rahmen/vollbild');
  return baueVollbildknopf(vi.fn());
}
const tippe = (vergeben = false): void => fenster.pointerup({ target: { closest: () => (vergeben ? {} : null) } });
const an = (): boolean => !!dokument.fullscreenElement;
const gemerkt = (): unknown => JSON.parse(speicher[NAME]);

test('ohne Fingerbedienung, ohne Vollbild im Browser und als App gibt es keinen Knopf', async () => {
  passt = [];
  expect(await baue()).toBeUndefined();
  passt = ['(any-pointer: coarse)', '(display-mode: fullscreen)'];
  expect(await baue()).toBeUndefined();
  passt = ['(any-pointer: coarse)'];
  dokument.fullscreenEnabled = false;
  expect(await baue()).toBeUndefined();
});

test('von selbst geht nichts los, der Knopf schaltet ein und aus', async () => {
  await baue();
  tippe();
  expect(an()).toBe(false);
  knopf.click({});
  expect(an()).toBe(true);
  expect(gemerkt()).toEqual({ an: true });
  knopf.click({});
  vi.runAllTimers();
  tippe();
  expect(an()).toBe(false);
  expect(gemerkt()).toEqual({ an: false });
});

test('auf der nächsten Seite schaltet der erste Tipp wieder ein, aber nicht auf Links und dem Knopf selbst', async () => {
  speicher[NAME] = '{"an":true}';
  await baue();
  tippe(true);
  expect(an()).toBe(false);
  tippe();
  expect(an()).toBe(true);
});

test('mit der Zurück-Geste beendet bleibt es aus, beim Wechsel der Seite oder der App nicht', async () => {
  await baue();
  knopf.click({});
  void wechsle(null);
  fenster.pagehide({});
  vi.runAllTimers();
  expect(gemerkt()).toEqual({ an: true });

  tippe();
  dokument.visibilityState = 'hidden';
  void wechsle(null);
  vi.runAllTimers();
  expect(gemerkt()).toEqual({ an: true });

  dokument.visibilityState = 'visible';
  tippe();
  void wechsle(null);
  vi.runAllTimers();
  expect(gemerkt()).toEqual({ an: false });
});
