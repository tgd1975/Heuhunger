import { afterEach, describe, expect, it, vi } from 'vitest';
import { Spieleingabe } from '../src/eingabe/Spieleingabe';

/** Ein Gamepad, auf dem man die Knöpfe selber drückt */
const pad = { connected: true, buttons: Array.from({ length: 17 }, () => ({ pressed: false })), axes: [0, 0] };
const druecke = (...knoepfe: number[]): void => pad.buttons.forEach((k, i) => (k.pressed = knoepfe.includes(i)));
const horcher = new Map<string, (e: object) => void>();

function starte(): Spieleingabe {
  vi.stubGlobal('window', { matchMedia: () => ({ matches: false }), addEventListener: (art: string, tue: (e: object) => void) => horcher.set(art, tue) });
  vi.stubGlobal('navigator', { getGamepads: () => [pad] });
  return new Spieleingabe();
}

const taste = (code: string, key = ''): void => horcher.get('keydown')!({ code, key, preventDefault: () => {} });

afterEach(() => {
  druecke();
  vi.unstubAllGlobals();
});

describe('Spieleingabe', () => {
  it('zählt das A aus dem Menü nicht noch einmal, nach dem Loslassen aber schon', () => {
    druecke(0);
    const e = starte();
    e.lies();
    expect(e.naechste()).toEqual({});
    druecke();
    e.lies();
    druecke(0);
    e.lies();
    expect(e.naechste()).toEqual({ stupsen: true });
  });

  it('gibt jeden Tastendruck genau einmal weiter', () => {
    const e = starte();
    for (const [code, key] of [['KeyC', 'c'], ['Digit8', '8'], ['KeyK', 'k'], ['ArrowDown', ''], ['Space', ' '], ['Backspace', ''], ['Enter', '']]) {
      taste(code, key);
    }
    expect([...Array(7)].map(() => e.naechste())).toEqual([
      { ton: 0 },
      { ton: 7 },
      { buchstabe: 'K' },
      { naechstesZiel: 1 },
      { stupsen: true },
      { zurueck: true },
      { heft: true },
    ]);
    taste('ArrowLeft');
    expect(e.naechste()).toEqual({ gehe: -1 });
    taste('Escape');
    expect(e.nimmPause()).toBe(true);
  });

  it('spielt mit gehaltener Schultertaste Töne und blättert im Heft mit dem Steuerkreuz', () => {
    const e = starte();
    druecke(4, 14);
    e.lies();
    expect(e.naechste()).toEqual({ ton: 0 });
    druecke();
    e.lies();
    e.heftOffen = true;
    druecke(15);
    e.lies();
    expect(e.naechste()).toEqual({ blaettern: 1, gehe: 1 });
  });
});
