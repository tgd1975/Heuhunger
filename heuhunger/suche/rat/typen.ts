import type { Welt } from '../../src/welt/Welt';
import type { Teilziel } from '../Suche';

/** Ein Vorschlag ist eine Folge von Teilzielen, die zusammen etwas bringen. */
export type Vorschlag = Teilziel[];
/** Was man in dieser Lage als Nächstes versuchen würde, das Beste zuerst. */
export type Ratgeber = (w: Welt) => Vorschlag[];
