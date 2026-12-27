import * as Phaser from 'phaser';
import groessen from '../daten/bilder.json';
import figuren from '../daten/figuren.json';
import { GRAFIK } from './pfad';

/**
 * Laden und Nachschlagen der Grafiken. Fehlt eine, gibt es einen farbigen Platzhalter
 * in der richtigen Größe, damit das Level trotzdem spielbar bleibt.
 */
const GROESSE = groessen as unknown as Record<string, [number, number]>;
const ATLAS = 'dinge';
const HINTERGRUND = { b: 480, h: 220 };
export const KACHELSORTEN = 16;

export function ladeGrundbilder(szene: Phaser.Scene): void {
  const { breite, hoehe } = figuren.bild;
  for (const wer of ['muffin', 'brownie']) {
    if (!szene.textures.exists(wer)) szene.load.spritesheet(wer, `${GRAFIK}${wer}.png`, { frameWidth: breite, frameHeight: hoehe });
  }
  if (!szene.textures.exists(ATLAS)) szene.load.image(ATLAS, `${GRAFIK}dinge.png`);
  if (!szene.cache.text.exists(ATLAS)) szene.load.text(ATLAS, `${GRAFIK}dinge.json`);
}

export function ladeWelt(szene: Phaser.Scene, welt: string): void {
  for (const art of ['kacheln', 'hintergrund']) {
    const name = `${art}-${welt}`;
    if (!szene.textures.exists(name)) szene.load.image(name, `${GRAFIK}${name}.png`);
  }
}

interface Atlasbild {
  frame: { x: number; y: number; w: number; h: number };
}

/** Nach dem Laden einmal je Szene aufrufen. */
export function richteBilderEin(szene: Phaser.Scene): void {
  if (!szene.textures.exists(ATLAS)) return;
  const textur = szene.textures.get(ATLAS);
  if (textur.has('salat')) return;
  try {
    const { frames } = JSON.parse(szene.cache.text.get(ATLAS)) as { frames: Record<string, Atlasbild> };
    for (const [name, { frame: f }] of Object.entries(frames)) textur.add(name, 0, f.x, f.y, f.w, f.h);
  } catch {
    // Kein lesbarer Atlas: Dann zeichnen wir eben Platzhalter.
  }
}

function farbe(name: string): number {
  let summe = 7;
  for (const z of name.replace(/_.*/, '')) summe = (summe * 31 + z.charCodeAt(0)) % 360;
  return Phaser.Display.Color.HSLToColor(summe / 360, 0.5, 0.6).color;
}

function platzhalter(szene: Phaser.Scene, name: string, b: number, h: number, male?: (s: CanvasRenderingContext2D) => void): void {
  if (szene.textures.exists(name)) return;
  const textur = szene.textures.createCanvas(name, b, h);
  if (!textur) return;
  if (male) male(textur.context);
  else {
    const css = `#${farbe(name).toString(16).padStart(6, '0')}`;
    textur.context.fillStyle = '#2e2832';
    textur.context.fillRect(0, 0, b, h);
    textur.context.fillStyle = css;
    textur.context.fillRect(1, 1, Math.max(1, b - 2), Math.max(1, h - 2));
  }
  textur.refresh();
}

/** Textur und Bildname zu einem Ding, oder zu einer einzelnen Kachel (`kachel:<welt>:<nr>`). */
export function bild(szene: Phaser.Scene, name: string): { textur: string; teil?: string } {
  if (name.startsWith('kachel:')) {
    const [, welt, nr] = name.split(':');
    const textur = kacheltextur(szene, welt);
    const kacheln = szene.textures.get(textur);
    if (!kacheln.has(nr)) kacheln.add(nr, 0, Number(nr) * 16, 0, 16, 16);
    // Phaser nähme sonst dieses Stück als ganze Textur, und das nächste Level fände seine Kacheln nicht.
    kacheln.firstFrame = '__BASE';
    return { textur, teil: nr };
  }
  if (szene.textures.exists(ATLAS) && szene.textures.get(ATLAS).has(name)) return { textur: ATLAS, teil: name };
  const [b, h] = GROESSE[name] ?? [10, 10];
  const ersatz = `ersatz-${name}`;
  platzhalter(szene, ersatz, b, h);
  return { textur: ersatz };
}

export function neuesBild(szene: Phaser.Scene, x: number, y: number, name: string): Phaser.GameObjects.Image {
  const { textur, teil } = bild(szene, name);
  return szene.add.image(x, y, textur, teil);
}

export function kacheltextur(szene: Phaser.Scene, welt: string): string {
  const name = `kacheln-${welt}`;
  platzhalter(szene, name, KACHELSORTEN * 16, 16, maleErsatzkacheln);
  return name;
}

export function hintergrundtextur(szene: Phaser.Scene, welt: string): string {
  const name = `hintergrund-${welt}`;
  platzhalter(szene, name, HINTERGRUND.b, HINTERGRUND.h, (s) => {
    const garten = welt === 'garten';
    s.fillStyle = garten ? '#a8d0e0' : '#c8ae8c';
    s.fillRect(0, 0, HINTERGRUND.b, HINTERGRUND.h);
    s.fillStyle = garten ? '#98c4d8' : '#c0a480';
    for (let x = 0; x < HINTERGRUND.b; x += 48) s.fillRect(x, 0, 2, HINTERGRUND.h);
  });
  return name;
}

function maleErsatzkacheln(s: CanvasRenderingContext2D): void {
  const flaeche = (nr: number, f: string, x = 0, y = 0, b = 16, h = 16): void => {
    s.fillStyle = f;
    s.fillRect(nr * 16 + x, y, b, h);
  };
  const boden = '#9e7042';
  for (const nr of [0, 1, 9, 10]) flaeche(nr, boden);
  for (const nr of [0, 9, 10]) flaeche(nr, '#96c060', 0, 0, 16, 4);
  flaeche(9, '#7a5030', 7, 6, 2, 1);
  for (const [x, y] of [[3, 4], [6, 8], [10, 5], [8, 11]]) flaeche(10, '#2e2832', x, y, 2, 4);
  for (const nr of [2, 3]) flaeche(nr, '#785436');
  for (const nr of [2, 3]) flaeche(nr, '#8c6440', 1, 1, 14, 14);
  flaeche(3, '#e0b47a', 0, 0, 16, 3);
  flaeche(4, '#785436', 0, 0, 16, 8);
  for (const nr of [5, 6, 7, 8]) flaeche(nr, '#e0b47a', 0, 0, 16, 4);
  flaeche(11, '#78b4e0', 0, 4, 16, 12);
  flaeche(12, '#88c0e8', 0, 4, 16, 12);
  flaeche(13, '#6098c8');
  flaeche(14, '#c89850', 0, 0, 16, 4);
  flaeche(15, '#2e2832', 2, 9, 12, 7);
}
