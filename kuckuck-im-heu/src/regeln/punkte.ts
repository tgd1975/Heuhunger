import regeln from '../../daten/regeln.json';

const P = regeln.punkte;

/** Zuschlag je Treffer, wächst alle paar Treffer in Folge. */
export function serienbonus(serie: number): number {
  return Math.min(P.serieHoechstens, Math.floor(serie / P.serieJe) * P.serieBonus);
}

/** Punkte für einen Treffer: schnell ist mehr, langsam ist auch etwas. */
export function trefferpunkte(reaktionMs: number, serie: number, zuZweit = false): number {
  const q = Math.min(1, Math.max(0, (reaktionMs - P.schnellMs) / (P.langsamMs - P.schnellMs)));
  const grund = P.hoechstens - q * (P.hoechstens - P.mindestens);
  return Math.round(grund / P.rundung) * P.rundung + serienbonus(serie) + (zuZweit ? P.zuZweit : 0);
}
