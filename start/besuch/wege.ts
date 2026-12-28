import daten from '../besuch.json';

/** Etwas, worauf man stehen kann, in Pixeln der Seite. Alles hat eine Oberkante, geklettert wird an den Seiten. */
export interface Kasten {
  id: string;
  links: number;
  rechts: number;
  oben: number;
  unten: number;
}

export interface Gelaende {
  breite: number;
  kaesten: Kasten[];
}

/** 1 ist rechts, -1 ist links. */
export type Seite = 1 | -1;

/** Ein Weg von einem Kasten auf einen anderen. `ab` und `an` sind die Stellen auf den beiden Oberkanten. */
export interface Weg {
  art: 'sprung' | 'hinauf' | 'hinunter';
  nach: Kasten;
  seite: Seite;
  ab: number;
  an: number;
}

const { rand, sprung, wand } = daten;
const SEITEN: Seite[] = [-1, 1];

export function begrenze(k: Kasten, x: number): number {
  return Math.min(Math.max(x, k.links + rand), k.rechts - rand);
}

export function kante(k: Kasten, seite: Seite): number {
  return seite === 1 ? k.rechts : k.links;
}

/** Kurz hinauf oder hinunter, wo beide übereinander liegen, etwa vom Titel auf eine Kachel. */
function senkrecht(von: Kasten, nach: Kasten): Weg[] {
  const links = Math.max(von.links, nach.links) + rand;
  const rechts = Math.min(von.rechts, nach.rechts) - rand;
  if (links > rechts || von.oben === nach.oben || Math.abs(von.oben - nach.oben) > sprung.hoch) return [];
  return [links, rechts].map((x) => ({ art: 'sprung', nach, seite: 1, ab: x, an: x }));
}

/** Über die Kante hinaus zum Nachbarn oder hinunter auf den Boden. */
function seitwaerts(von: Kasten, nach: Kasten, seite: Seite): Weg[] {
  const hinauf = von.oben - nach.oben;
  if (hinauf > sprung.hoch || -hinauf > sprung.tief) return [];
  const ab = begrenze(von, kante(von, seite));
  const an = begrenze(nach, kante(von, seite) + seite * wand.abstand);
  const drueben = seite * (an - kante(von, seite)) >= rand;
  return drueben && Math.abs(an - ab) <= sprung.weit ? [{ art: 'sprung', nach, seite, ab, an }] : [];
}

/** Die Stelle auf `unten`, von der aus man die Seitenwand von `oben` erreicht. */
function wandfuss(unten: Kasten, oben: Kasten, seite: Seite, breite: number): number | undefined {
  const x = kante(oben, seite);
  const luft = unten.oben - oben.unten;
  const hoch = oben.unten - oben.oben;
  const aussen = x + seite * wand.platz;
  if (luft < 0 || luft > wand.greifen || hoch < 2 * wand.halbeLaenge || aussen < 0 || aussen > breite) return undefined;
  const fuss = begrenze(unten, x + seite * wand.halbeLaenge);
  return Math.abs(fuss - x) <= wand.abstand ? fuss : undefined;
}

function direkt({ breite, kaesten }: Gelaende, von: Kasten): Weg[] {
  return kaesten.filter((k) => k !== von).flatMap((nach) => [
    ...senkrecht(von, nach),
    ...SEITEN.flatMap((seite): Weg[] => {
      const hinauf = wandfuss(von, nach, seite, breite);
      const hinunter = wandfuss(nach, von, seite, breite);
      return [
        ...seitwaerts(von, nach, seite),
        ...(hinauf === undefined ? [] : [{ art: 'hinauf' as const, nach, seite, ab: hinauf, an: begrenze(nach, kante(nach, seite)) }]),
        ...(hinunter === undefined ? [] : [{ art: 'hinunter' as const, nach, seite, ab: begrenze(von, kante(von, seite)), an: hinunter }]),
      ];
    }),
  ]);
}

function kommtHin(g: Gelaende, von: Kasten, ziel: Kasten): boolean {
  const gesehen = new Set([von]);
  for (const k of gesehen) for (const w of direkt(g, k)) gesehen.add(w.nach);
  return gesehen.has(ziel);
}

/** Alle Wege von hier, außer es gäbe von dort keinen zurück. */
export function wege(g: Gelaende, von: Kasten): Weg[] {
  return direkt(g, von).filter((w) => kommtHin(g, w.nach, von));
}
