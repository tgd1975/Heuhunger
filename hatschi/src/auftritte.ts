import daten from '../daten/auftritte.json';

/** Was die Vorführung zeigen kann. */
export type Nummer = keyof typeof daten.dauer;
export interface Auftrittsschritt {
  zeigt: Nummer;
  text: string[];
}

export const AUFTRITTE = daten;

/** Die Vorführung vor diesem Level, meist gibt es keine. */
export function auftrittVon(id: string): Auftrittsschritt[] | undefined {
  return (daten.level as Record<string, Auftrittsschritt[]>)[id];
}
