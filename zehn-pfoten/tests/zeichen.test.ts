import { describe, expect, it } from 'vitest';
import { deute, gross, passt } from '../src/uebung/zeichen';

describe('Tastenmeldungen', () => {
  it('liefern echte Zeichen, auch Umlaute und Satzzeichen', () => {
    for (const key of ['a', 'Ä', 'ö', 'ß', ',', '.', ' ']) expect(deute({ key })).toEqual({ art: 'zeichen', zeichen: key });
  });

  it('Kürzel, Wiederholung und tote Tasten ergeben nichts', () => {
    expect(deute({ key: 'r', ctrlKey: true })).toBeUndefined();
    expect(deute({ key: 'q', altKey: true })).toBeUndefined();
    expect(deute({ key: 'q', metaKey: true })).toBeUndefined();
    expect(deute({ key: 'f', repeat: true })).toBeUndefined();
    expect(deute({ key: 'e', isComposing: true })).toBeUndefined();
    for (const key of ['Dead', 'F5', 'Tab', 'Unidentified', 'AltGraph']) expect(deute({ key })).toBeUndefined();
  });

  it('eine tote Taste davor schadet dem Buchstaben nicht', () => {
    expect(deute({ key: 'é' })).toEqual({ art: 'zeichen', zeichen: 'e' });
    expect(deute({ key: 'ü' })).toEqual({ art: 'zeichen', zeichen: 'ü' });
  });

  it('steuern die Menüs', () => {
    expect(deute({ key: 'Escape' })).toEqual({ art: 'steuer', steuer: 'zurueck' });
    expect(deute({ key: 'Enter' })).toEqual({ art: 'steuer', steuer: 'ok' });
  });
});

it('Groß und klein zählt nur, wenn es genau sein soll', () => {
  expect(passt('H', 'h', false)).toBe(true);
  expect(passt('Ö', 'ö', false)).toBe(true);
  expect(passt('H', 'h', true)).toBe(false);
  expect(passt('ß', 'ß', true)).toBe(true);
  expect(passt('s', 'ß', false)).toBe(false);
  expect(gross('ß')).toBe('ß');
});
