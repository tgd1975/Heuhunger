import { muster, schriftform, textbreite } from './schrift';

/** Malt ein kleines Bild aus Zeilen, in denen # ein Pixel ist. */
export function maleMuster(flaeche: HTMLCanvasElement, zeilen: string[], farbe: string): void {
  flaeche.width = zeilen[0].length;
  flaeche.height = zeilen.length;
  const stift = flaeche.getContext('2d');
  if (!stift) return;
  stift.fillStyle = farbe;
  zeilen.forEach((zeile, y) => [...zeile].forEach((p, x) => p === '#' && stift.fillRect(x, y, 1, 1)));
}

/** Malt Text in der Pixelschrift auf ein Canvas-Element, für Seiten und Knöpfe ohne Phaser. Ein Schriftpixel ist ein Bildpixel. */
export function maleText(flaeche: HTMLCanvasElement, text: string | string[], farbe: string): void {
  const zeilen = (Array.isArray(text) ? text : [text]).map(schriftform);
  flaeche.width = Math.max(1, ...zeilen.map(textbreite));
  flaeche.height = zeilen.length * 9;
  const stift = flaeche.getContext('2d');
  if (!stift) return;
  stift.fillStyle = farbe;
  zeilen.forEach((zeile, i) => {
    let x = 0;
    for (const z of zeile) {
      const bild = muster(z);
      bild.forEach((reihe, dy) => [...reihe].forEach((p, dx) => p === '#' && stift.fillRect(x + dx, i * 9 + dy, 1, 1)));
      x += bild[0].length + 1;
    }
  });
}
