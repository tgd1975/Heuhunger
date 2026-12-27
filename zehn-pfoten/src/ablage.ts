import { lade, sichere } from '../../gemeinsam/speicher';
import { bereinige, neuerStand } from './uebung/stand';

const NAME = 'zehn-pfoten';

export const stand = bereinige(lade(NAME, neuerStand()));

export function speichere(): void {
  sichere(NAME, stand);
}
