const TEMPO = 9;
const SCHWELLE = 0.35;
/** A, B und Start schließen die Hilfe. */
const ZU = [0, 1, 9];

/**
 * Bedient die Hilfe mit dem Gamepad: Stick oder Steuerkreuz blättert, A, B oder Start schließt.
 * Geschlossen wird erst beim Loslassen, sonst gilt derselbe Druck auch noch im Spiel. Gibt zurück, womit das Lauschen endet.
 */
export function lausche(schliesse: () => void, blaettere: (weit: number) => void): () => void {
  let laeuft = true;
  // Der Knopf, der die Hilfe geöffnet hat, ist vielleicht noch unten.
  let frei = false;
  let gedrueckt = false;
  const schaue = (): void => {
    if (!laeuft) return;
    const pads = [...navigator.getGamepads()].filter((p) => p !== null);
    const unten = pads.some((p) => ZU.some((k) => p.buttons[k]?.pressed));
    if (!unten && gedrueckt) return schliesse();
    if (!unten) frei = true;
    else if (frei) gedrueckt = true;
    for (const p of pads) {
      const stick = Math.abs(p.axes[1] ?? 0) > SCHWELLE ? p.axes[1] : 0;
      const weit = stick + Number(p.buttons[13]?.pressed ?? false) - Number(p.buttons[12]?.pressed ?? false);
      if (weit) blaettere(weit * TEMPO);
    }
    requestAnimationFrame(schaue);
  };
  requestAnimationFrame(schaue);
  return () => (laeuft = false);
}
