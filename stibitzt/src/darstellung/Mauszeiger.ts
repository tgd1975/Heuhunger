import type * as Phaser from 'phaser';
import bilder from '../../daten/bilder.json';

const M = bilder.maus;
/** Größere Zeigerbilder als 128 Pixel zeigt kein Browser. */
const GROESSTE_VERGROESSERUNG = Math.floor(128 / M.breite);

/** So viele Bildschirmpixel ist ein Pixel der Maus groß. */
function vergroesserung(szene: Phaser.Scene): number {
  return Math.min(szene.scale.zoom, GROESSTE_VERGROESSERUNG);
}

/** Wo der Schwanz an der Maus hängt, vom Zeiger aus in Spielpixeln. */
export function schwanzansatz(szene: Phaser.Scene): { x: number; y: number } {
  const q = vergroesserung(szene) / szene.scale.zoom;
  return { x: M.schwanz.x * q, y: M.schwanz.y * q };
}

/** Das Bild als Zeiger für den Browser. Der zeichnet ihn selbst, so hinkt er der Hand nie nach. */
function alsZeiger(szene: Phaser.Scene, nr: number): string {
  const dichte = window.devicePixelRatio || 1;
  const mal = Math.max(1, Math.round(vergroesserung(szene) * dichte));
  const leinwand = document.createElement('canvas');
  leinwand.width = M.breite * mal;
  leinwand.height = M.hoehe * mal;
  const stift = leinwand.getContext('2d');
  if (!stift) return 'default';
  stift.imageSmoothingEnabled = false;
  const { cutX, cutY, source } = szene.textures.getFrame('stibitzt-maus', nr);
  stift.drawImage(source.image as CanvasImageSource, cutX, cutY, M.breite, M.hoehe, 0, 0, leinwand.width, leinwand.height);
  const bild = `url("${leinwand.toDataURL()}")`;
  return `${dichte === 1 ? bild : `image-set(${bild} ${dichte}x)`} ${M.nase.x} ${M.nase.y}, default`;
}

let eingerichtet = false;

/** Einmal nach dem Laden der Bilder. Gilt dann für alle Szenen. */
export function richteMauszeigerEin(szene: Phaser.Scene): void {
  if (eingerichtet) return;
  eingerichtet = true;
  const { input, scale } = szene.game;
  let zeiger: string[] = [];
  let nr = 0;
  const zeige = (neu: number): void => {
    nr = neu;
    input.setDefaultCursor(zeiger[nr]);
  };
  const male = (): void => {
    zeiger = M.bilder.map((_, i) => alsZeiger(szene, i));
    zeige(nr);
  };
  male();
  scale.on('resize', male);
  window.addEventListener('pointerdown', () => zeige(1));
  for (const art of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(art, () => zeige(0));
}
