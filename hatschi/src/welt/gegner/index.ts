import type { Ort } from '../Karte';
import type { Gegnerart, Zufall } from '../typen';
import { Einzelsocke } from './Einzelsocke';
import { Flankerl } from './Flankerl';
import type { Gegner } from './Gegner';
import { Kluppe } from './Kluppe';
import { Lurch } from './Lurch';
import { Oberlurch } from './Oberlurch';
import { Sockenkoenig } from './Sockenkoenig';

export function neuerGegner(nr: number, { art, x, y }: Ort & { art: Gegnerart }, zufall: Zufall, zuZweit: boolean): Gegner {
  switch (art) {
    case 'flankerl':
      return new Flankerl(nr, x, y);
    case 'einzelsocke':
      return new Einzelsocke(nr, x, y);
    case 'kluppe':
      return new Kluppe(nr, x, y);
    case 'oberlurch':
      return new Oberlurch(nr, x, y, zufall, zuZweit);
    case 'sockenkoenig':
      return new Sockenkoenig(nr, x, y, zufall, zuZweit);
    default:
      return new Lurch(nr, art, x, y, zufall);
  }
}
