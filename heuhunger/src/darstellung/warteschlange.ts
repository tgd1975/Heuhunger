import daten from '../../daten/gespraech.json';
import type { Wer } from '../welt/typen';

/** Ein Satz, der noch gesagt werden will. */
export interface Satz {
  wer: Wer;
  text: string;
  /** Seit wann er wartet */
  seit: number;
  /** Spalte im Level, zu der er gehört. Fehlt bei Sprüchen und bei allem, was auf ein Ereignis antwortet. */
  spalte?: number;
}

/**
 * Nimmt den nächsten Satz aus der Schlange. Wer schnell läuft, soll nicht hören, was längst vorbei ist: Ein Satz zu einer
 * Stelle verfällt, wenn er zu lange gewartet hat und schon einer zu einer späteren Stelle da ist. Die Antwort auf das eben Gesagte bleibt.
 */
export function naechsterSatz(schlange: Satz[], uhr: number, eben?: Satz): Satz | undefined {
  for (;;) {
    const satz = schlange.shift();
    if (!satz || satz.spalte === undefined || satz.spalte === eben?.spalte) return satz;
    const ueberholt = schlange.some((s) => s.spalte !== undefined && s.spalte !== satz.spalte);
    if (!ueberholt || uhr - satz.seit <= daten.verfaelltNachSekunden) return satz;
  }
}
