import buehne from '../../daten/buehne.json';
import type { Tippzeile } from '../uebung/Tippzeile';
import { klein } from '../uebung/zeichen';
import type { Farbzeichen } from './Schriftbild';

const F = buehne.farben;

/** Getipptes grün, das nächste Zeichen unterstrichen, eine geübte Folge in eigener Farbe. */
export function faerbe(zeile: Tippzeile, folge?: string, von = 0, bis = zeile.text.length): Farbzeichen[] {
  const ab = folge ? klein(zeile.text).indexOf(folge) : -1;
  return [...zeile.anzeige.slice(von, bis)].map((z, k) => {
    const i = von + k;
    if (i < zeile.stelle) return { z, farbe: F.fertig };
    const inFolge = folge !== undefined && ab >= 0 && i >= ab && i < ab + folge.length;
    return { z, farbe: inFolge ? F.folge : F.tinte, strich: i === zeile.stelle ? F.zeiger : undefined };
  });
}
