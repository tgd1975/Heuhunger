import type * as Phaser from 'phaser';
import { ANSICHT, EBENE, OBEN } from '../ansicht';
import { gegnerbild, koenigsbild, oberbild, type Gegnerpose, type Koenigspose, type Oberpose } from '../grafik';
import type { Blase } from '../welt/blasen/Blase';
import type { Fliegender } from '../welt/Futter';
import { Einzelsocke } from '../welt/gegner/Einzelsocke';
import type { Gegner } from '../welt/gegner/Gegner';
import { Kluppe } from '../welt/gegner/Kluppe';
import { Oberlurch } from '../welt/gegner/Oberlurch';
import { Sockenkoenig } from '../welt/gegner/Sockenkoenig';
import type { Ort } from '../welt/Karte';
import type { Gegnerart } from '../welt/typen';

type Bild = Phaser.GameObjects.Sprite;

export function neuerGegner(szene: Phaser.Scene, art: Gegnerart): Bild {
  return szene.add.sprite(0, 0, art === 'oberlurch' ? 'hatschi-oberlurch-0' : `hatschi-${art}`).setOrigin(0.5, 1);
}

/** Läuft frei herum. */
export function zeichneFreien(bild: Bild, g: Gegner, zeit: number): void {
  bild.setOrigin(0.5, 1).setAngle(0).setDepth(EBENE.gegner);
  if (g instanceof Sockenkoenig) return zeichneKoenig(bild, g, zeit);
  if (g instanceof Oberlurch) return zeichneOberlurch(bild, g, zeit);
  const zwei = Math.floor((zeit + g.nr * 5) / (g.gereizt ? 4 : 8)) % 2 === 1;
  // Vor dem Angriff zittert es, das ist die Ankündigung.
  const zittert = warnt(g) && zeit % 4 < 2 ? 1 : 0;
  bild.setFrame(gegnerbild(g.gereizt ? (zwei ? 'gereizt2' : 'gereizt') : pose(g, zwei)));
  bild.setFlipX(g.richtung < 0).setScale(1);
  bild.setPosition(Math.round(g.x) + zittert, Math.round(g.y) + OBEN + (g instanceof Kluppe ? 3 : 0));
}

const warnt = (g: Gegner): boolean => (g instanceof Einzelsocke || g instanceof Kluppe) && g.lage === 'warnt';

function pose(g: Gegner, zwei: boolean): Gegnerpose {
  if (warnt(g)) return 'warnt';
  if (g instanceof Einzelsocke && g.lage === 'schlaeft') return 'schlaeft';
  if (g instanceof Kluppe) return g.lage === 'faellt' ? 'warnt' : zwei && g.lage === 'liegt' ? 'laufen2' : 'laufen';
  return !g.amBoden && g.art !== 'flankerl' ? 'sprung' : zwei ? 'laufen2' : 'laufen';
}

function zeichneKoenig(bild: Bild, k: Sockenkoenig, zeit: number): void {
  const zwei = Math.floor(zeit / 14) % 2 === 1;
  const posen: Record<typeof k.lage, Koenigspose> = { geht: zwei ? 'geht2' : 'geht', freut: zwei ? 'freut2' : 'freut', duckt: 'duckt', springt: 'springt', landet: 'landet', holt: 'holt', wirft: 'wirft' };
  bild.setFrame(koenigsbild(k.benommen > 0 ? 'benommen' : posen[k.lage]));
  const zittert = (k.lage === 'duckt' || k.lage === 'holt') && zeit % 4 < 2 ? 1 : 0;
  bild.setFlipX(k.richtung < 0).setAngle(k.benommen > 0 ? Math.round(Math.sin(zeit * 0.2) * 2) * 2 : 0);
  bild.setPosition(Math.round(k.x) + zittert, Math.round(k.y) + OBEN + 1);
}

function zeichneOberlurch(bild: Bild, o: Oberlurch, zeit: number): void {
  const zwei = Math.floor(zeit / 13) % 2 === 1;
  const pose: Oberpose = o.lage === 'geht' ? (zwei ? 'geht2' : 'geht') : o.lage === 'freut' ? (zwei ? 'freut2' : 'freut') : o.lage;
  bild.setTexture(`hatschi-oberlurch-${o.stufe}`, oberbild(o.benommen > 0 ? 'benommen' : pose));
  const zittert = (o.lage === 'duckt' || o.lage === 'plustert') && zeit % 4 < 2 ? 1 : 0;
  const rollt = o.lage === 'rollt' && !o.benommen;
  // Beim Rollen dreht er sich um seine Mitte, in Achteln.
  bild.setOrigin(0.5, rollt ? 1 - o.hoehe / 2 / bild.height : 1).setAngle(rollt ? Math.floor(zeit / 4) * 45 * o.richtung : 0);
  bild.setPosition(Math.round(o.x) + zittert, Math.round(o.y - (rollt ? o.hoehe / 2 : 0)) + OBEN + 1);
}

/** Zappelt in der Blase, gegen Ende immer wilder. */
export function zeichneGefangenen(bild: Bild, b: Blase, platz: number, zeit: number): void {
  const wild = 1 + b.unruhe * 2;
  bild.setFrame(gegnerbild(Math.floor((zeit * wild) / 10) % 2 ? 'gefangen2' : 'gefangen'));
  const dreh = Math.round(Math.sin(zeit * ANSICHT.blase.zappeln * wild + platz * 2) * 1.6) * 9;
  const seite = b.inhalt.length > 1 ? (platz ? 4 : -4) : 0;
  bild.setOrigin(0.5, 0.64).setAngle(dreh).setDepth(EBENE.blasen - 1);
  bild.setPosition(Math.round(b.x) + seite, Math.round(b.y) + OBEN + (platz ? 1 : 0));
}

/** Kugelt im Wasser oder im Wind mit. */
export function zeichneGetragenen(bild: Bild, ort: Ort, zeit: number, nr: number): void {
  bild.setFrame(gegnerbild(zeit % 12 < 6 ? 'gefangen' : 'gefangen2')).setOrigin(0.5, 0.64).setDepth(EBENE.fliegende);
  bild.setAngle(Math.floor((zeit + nr * 3) / 4) * 90).setPosition(Math.round(ort.x), Math.round(ort.y) - 6 + OBEN);
}

/** Sauber und im hohen Bogen, dreht sich in Vierteln, damit die Pixel scharf bleiben. */
export function zeichneFliegenden(bild: Bild, f: Fliegender): void {
  bild.setFrame(gegnerbild('sauber')).setOrigin(0.5, 0.64).setDepth(EBENE.fliegende);
  bild.setAngle(Math.floor(f.alter / 5) * 90 * Math.sign(f.vx || 1));
  bild.setPosition(Math.round(f.x), Math.round(f.y) - 5 + OBEN);
}
