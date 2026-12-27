const PULSBREITE: Record<string, number> = { puls25: 0.25, puls12: 0.125 };
const OBERTOENE = 24;

const rauschen = new WeakMap<BaseAudioContext, AudioBuffer>();
const wellen = new WeakMap<BaseAudioContext, Map<string, PeriodicWave>>();

/** Zwei Sekunden weißes Rauschen, einmal pro Kontext erzeugt. */
export function rauschpuffer(kontext: BaseAudioContext): AudioBuffer {
  let puffer = rauschen.get(kontext);
  if (!puffer) {
    puffer = kontext.createBuffer(1, kontext.sampleRate * 2, kontext.sampleRate);
    const werte = puffer.getChannelData(0);
    for (let i = 0; i < werte.length; i++) werte[i] = Math.random() * 2 - 1;
    rauschen.set(kontext, puffer);
  }
  return puffer;
}

/** Schmale Rechteckwelle, wie sie alte Spielkonsolen erzeugt haben. */
function pulswelle(kontext: BaseAudioContext, form: string): PeriodicWave {
  const vorhanden = wellen.get(kontext) ?? new Map<string, PeriodicWave>();
  wellen.set(kontext, vorhanden);
  let welle = vorhanden.get(form);
  if (!welle) {
    const kosinus = new Float32Array(OBERTOENE + 1);
    const sinus = new Float32Array(OBERTOENE + 1);
    for (let n = 1; n <= OBERTOENE; n++) kosinus[n] = Math.sin(n * Math.PI * PULSBREITE[form]) / n;
    welle = kontext.createPeriodicWave(kosinus, sinus);
    vorhanden.set(form, welle);
  }
  return welle;
}

export function setzeForm(oszillator: OscillatorNode, form: string): void {
  if (form in PULSBREITE) oszillator.setPeriodicWave(pulswelle(oszillator.context, form));
  else oszillator.type = form as OscillatorType;
}
