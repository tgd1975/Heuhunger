/**
 * Maus und Finger über einen Szenenwechsel hinweg. Die Bretter der Figurenwahl lösen beim Loslassen aus:
 * Wechselt man schon beim Drücken, trifft das Loslassen die nächste Tafel und startet dort etwas.
 */

export interface Zeigerquelle {
  on(art: 'pointerdown' | 'pointerup', tue: () => void): unknown;
}

/** Ein Tipp zählt nur, wenn er auch hier angefangen hat, und erst beim Loslassen. */
export function ganzerTipp(quelle: Zeigerquelle, tue: () => void): void {
  let unten = false;
  quelle.on('pointerdown', () => (unten = true));
  quelle.on('pointerup', () => {
    if (!unten) return;
    unten = false;
    tue();
  });
}

/** Wechsel, die warten, bis kein Finger mehr auf dem Bild liegt. */
export class NachDemLoslassen {
  private tue?: () => void;

  merke(tue: () => void): void {
    this.tue = tue;
  }

  /** Einmal je Bild fragen */
  pruefe(unten: boolean): void {
    if (unten || !this.tue) return;
    const tue = this.tue;
    this.tue = undefined;
    tue();
  }
}
