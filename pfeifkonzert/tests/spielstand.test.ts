import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { neuerStand } from '../src/welt/stand';

/** IM MAI hängt daran, dass „durch“ getrennt vom laufenden Stand gemerkt wird. */
describe('Spielstand: durch bleibt durch', () => {
  const speicher = new Map<string, string>();
  let s: typeof import('../src/spielstand');

  beforeAll(async () => {
    vi.stubGlobal('location', { pathname: '/pfeifkonzert/' });
    vi.stubGlobal('localStorage', { getItem: (k: string) => speicher.get(k) ?? null, setItem: (k: string, v: string) => void speicher.set(k, v) });
    s = await import('../src/spielstand');
  });

  beforeEach(() => {
    speicher.clear();
    for (const wer of ['muffin', 'brownie'] as const) {
      s.speichere(wer, { ...neuerStand(1), raum: 'feierabend' });
      s.merkeDurch(wer);
    }
  });

  it('auch wenn eine Figur von vorn beginnt und wieder speichert', () => {
    s.loesche('muffin');
    expect(s.standVon('muffin')).toBeUndefined();
    s.speichere('muffin', neuerStand(2));
    expect(s.durch()).toEqual(['muffin', 'brownie']);
  });

  it('erst ALLES AUF ANFANG löscht es', () => {
    s.loescheAlles();
    expect(s.durch()).toEqual([]);
  });
});
