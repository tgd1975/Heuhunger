/** Liefert Zahlen von 0 bis knapp unter 1. */
export type Zufall = () => number;

/** Wiederholbarer Zufall: Dieselbe Saat gibt dieselbe Folge. */
export function zufallAus(saat: number): Zufall {
  let stand = saat >>> 0;
  return () => {
    stand = (stand + 0x6d2b79f5) >>> 0;
    let t = stand;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function zwischen(zufall: Zufall, [von, bis]: number[]): number {
  return von + (bis - von) * zufall();
}
