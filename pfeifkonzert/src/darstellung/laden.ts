import type * as Phaser from 'phaser';
import { GRAFIK } from '../../../gemeinsam/grafik/pfad';
import { maleText } from '../../../gemeinsam/schrift/textbild';
import type { Pose, Wer } from '../welt/typen';

/** Die Größen der Bildbögen pflegt die Grafik in daten/bilder.json. Solange sie fehlt, gilt das hier. */
const BILDER = Object.values(import.meta.glob<{ figuren?: { posen?: string[] }; finster?: Record<string, number[]> }>('../../daten/bilder.json', { eager: true, import: 'default' }))[0];

export const POSEN = BILDER?.figuren?.posen ?? [
  'stehen', 'gehen1', 'gehen2', 'gehen3', 'pfeifen1', 'pfeifen2', 'stumm', 'staunen', 'ducken', 'hupfen', 'sitzen', 'schlafen', 'fressen',
  'lachen', 'finster', 'stupsen', 'tragen', 'ohne-stehen', 'ohne-gehen1', 'ohne-gehen2', 'ohne-gehen3', 'ohne-pfeifen1', 'ohne-pfeifen2',
  'ohne-stumm', 'ohne-staunen',
];
export const FIGUR = 44;

export const ATLAS = 'pk-dinge';
export const bogen = (wer: Wer): string => `pk-${wer}`;

/** In dunklen Räumen sind Dinge und Figuren nur Schatten in dieser Farbe. */
export function schattenfarbe(raum: string): number {
  const [r, g, b] = BILDER?.finster?.[raum] ?? [60, 56, 92];
  return (r << 16) | (g << 8) | b;
}

/** Hintergründe, die es geben kann */
const KULISSEN = ['kueche', 'vorzimmer', 'vorzimmer-mai', 'keller-finster', 'keller-hell', 'garten', 'stiege', 'dachboden-finster', 'dachboden-hell'];

/** Fehlende Bilder sind kein Fehler: Dann stehen Platzhalter mit Namen da. */
export function ladeBilder(szene: Phaser.Scene): void {
  for (const wer of ['muffin', 'brownie'] as const) {
    szene.load.spritesheet(bogen(wer), `${GRAFIK}pfeifkonzert-${wer}.png`, { frameWidth: FIGUR, frameHeight: FIGUR });
  }
  szene.load.atlas(ATLAS, `${GRAFIK}pfeifkonzert-dinge.png`, `${GRAFIK}pfeifkonzert-dinge.json`);
  for (const k of [...KULISSEN, 'titel', 'leiste']) szene.load.image(`pk-${k}`, `${GRAFIK}pfeifkonzert-${k}.png`);
}

/** Ungefähre Größen für die Platzhalter */
const GROESSE: Record<string, [number, number]> = {
  'tuer-vorzimmer': [28, 70], 'tuer-kueche': [36, 78], kellertuer: [34, 76], fenster: [44, 36], 'fenster-vorzimmer': [34, 40], sessel: [26, 40],
  kuehlschrank: [40, 92], spueler: [32, 34], lampenschein: [52, 46], lampe: [20, 16], wasserhahn: [14, 12], tropfen: [6, 8], oma: [32, 62],
  gehege: [76, 28], haeusl: [26, 20], tuerl: [12, 18], tisch: [96, 46], kranz: [34, 16], nuesse: [14, 8], papier: [30, 14], spalt: [18, 10],
  spiegel: [30, 44], maentel: [52, 48], uhr: [58, 120], bild: [28, 22], stiege: [100, 90], stiegenlicht: [30, 20], spuren: [50, 6],
  zeiger: [18, 18], scheibe: [28, 14], pendel: [12, 24], haken: [6, 16], heft: [14, 12], 'uhr-kasten': [52, 48], kaefer: [12, 8], stab: [20, 8],
  kellerstiege: [40, 90], wand: [200, 76], lade: [22, 12], asselreihe: [190, 16], beamte: [190, 30], schild: [56, 14], schalter1: [34, 40],
  schalter2: [34, 40], schalter3: [34, 40], oberassel: [34, 48], birne: [12, 36], berg: [52, 64], zettel: [30, 6], gelb: [8, 8], assel: [28, 22],
  formular: [120, 60], blatt: [10, 8], ecke: [8, 8],
};

const zahl = (name: string): number => [...name].reduce((n, z) => (n * 31 + z.charCodeAt(0)) % 360, 7);

/** Legt einmal ein Ersatzbild an: ein Kasten mit dem Namen darauf. */
export function ersatz(szene: Phaser.Scene, name: string, b: number, h: number, text = name): string {
  const schluessel = `ersatz-${name}`;
  if (szene.textures.exists(schluessel)) return schluessel;
  const textur = szene.textures.createCanvas(schluessel, b, h)!;
  const s = textur.context;
  s.fillStyle = `hsl(${zahl(name.split('-')[0])} 35% 30%)`;
  s.fillRect(0, 0, b, h);
  s.fillStyle = `hsl(${zahl(name.split('-')[0])} 45% 55%)`;
  s.fillRect(1, 1, b - 2, h - 2);
  const schrift = document.createElement('canvas');
  maleText(schrift, text, '#fffadc');
  if (schrift.width <= b + 8 && h >= 9) s.drawImage(schrift, Math.round((b - schrift.width) / 2), Math.round((h - 7) / 2));
  textur.refresh();
  return schluessel;
}

export interface Teil {
  textur: string;
  rahmen?: string;
}

/** Ein Bild aus dem Atlas, sonst ein Platzhalter. `bild` ist der Name ohne Zustand. */
export function teil(szene: Phaser.Scene, bild: string, zustand?: string): Teil {
  const name = zustand === undefined ? bild : `${bild}-${zustand}`;
  if (szene.textures.exists(ATLAS) && szene.textures.get(ATLAS).has(name)) return { textur: ATLAS, rahmen: name };
  const [b, h] = GROESSE[bild] ?? [20, 14];
  return { textur: ersatz(szene, name, b, h, bild) };
}

export const gibtEs = (szene: Phaser.Scene, name: string): boolean => szene.textures.exists(ATLAS) && szene.textures.get(ATLAS).has(name);

/** Der Rahmen einer Figur, als Textur und Nummer */
export function figurbild(szene: Phaser.Scene, wer: Wer, pose: Pose | string): Teil & { nr?: number } {
  if (szene.textures.exists(bogen(wer))) return { textur: bogen(wer), nr: Math.max(0, POSEN.indexOf(pose)) };
  const liegt = /ducken|schlafen|sitzen/.test(pose);
  return { textur: ersatz(szene, `${wer}-${pose}`, liegt ? 30 : 24, liegt ? 14 : 24, wer === 'muffin' ? 'M' : 'B') };
}
