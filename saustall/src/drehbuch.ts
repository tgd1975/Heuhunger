import plan from '../daten/abspann.json';

export type Omabild = 'geh1' | 'geh2' | 'schau' | 'guckt' | 'buecken' | 'unten' | 'schieb';
export type Stimmung = 'ruhig' | 'schreck' | 'duckt' | 'freude';

export interface Augenblick {
  /** Noch nicht da, solange sie fehlt */
  oma?: { x: number; bild: Omabild };
  /** Welche Zeile gerade dasteht, ab 0 */
  zeile?: number;
  tuer: boolean;
  /** Es wird hell unterm Bett: Jetzt sieht man alles. */
  licht: boolean;
  papier?: { x: number; y: number };
  /** Wie Muffin und Brownie dreinschauen */
  stimmung: Stimmung;
  schluss: boolean;
}

export const SCHLUSS = plan.schluss;

/** Wohin ein Druck führt: zur nächsten Zeile, nach der letzten zum Papier, dann zum Schluss */
export function naechsterHalt(zeit: number): number {
  return [...plan.zeilen, plan.stumm].find((ab) => ab > zeit) ?? SCHLUSS;
}

/** Das letzte Stück, das zu dieser Zeit schon begonnen hat */
const letztes = <T extends { ab: number }>(liste: T[], zeit: number): number => liste.filter((e) => e.ab <= zeit).length - 1;

function oma(zeit: number): Augenblick['oma'] {
  const nr = letztes(plan.oma, zeit);
  if (nr < 0) return undefined;
  const { ab, x, pose } = plan.oma[nr];
  if (pose === 'geh') {
    const ziel = plan.oma[nr + 1];
    const weit = (zeit - ab) / (ziel.ab - ab);
    return { x: Math.round(x + (ziel.x - x) * weit), bild: Math.floor((zeit - ab) / plan.schritt) % 2 ? 'geh2' : 'geh1' };
  }
  const [schaut, guckt] = plan.guckt;
  // Zwischendurch rückt sie die Brille zurecht.
  if (pose === 'schau' && (zeit - ab) % (schaut + guckt) >= schaut) return { x, bild: 'guckt' };
  return { x, bild: pose as Omabild };
}

function papier(zeit: number): Augenblick['papier'] {
  const { ab, rutscht, dauer, hand, ziel } = plan.papier;
  if (zeit < ab) return undefined;
  const q = Math.min(1, Math.max(0, (zeit - rutscht) / dauer));
  // Es bremst sich ein, wie etwas, das man schiebt.
  const weit = 1 - (1 - q) ** 2;
  return { x: Math.round(hand[0] + (ziel[0] - hand[0]) * weit), y: Math.round(hand[1] + (ziel[1] - hand[1]) * weit) };
}

/** Was zu einer Zeit zu sehen ist. Nach dem Schluss bleibt alles stehen. */
export function augenblick(zeit: number): Augenblick {
  const t = Math.min(zeit, plan.schluss);
  const schluss = t >= plan.schluss;
  const zeile = t < plan.stumm ? plan.zeilen.filter((ab) => ab <= t).length - 1 : -1;
  return {
    oma: oma(t),
    zeile: zeile < 0 ? undefined : zeile,
    tuer: t >= plan.tuer,
    licht: t >= plan.licht,
    papier: papier(t),
    stimmung: plan.stimmung[letztes(plan.stimmung, t)].ist as Stimmung,
    schluss,
  };
}
