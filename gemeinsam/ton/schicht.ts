import { rauschpuffer, setzeForm } from './quellen';
import type { Schicht } from './typen';

const ANSTIEG = 0.003;
const NACHLAUF = 0.01;
/** So leise ist ein Klang am Ende seiner Dauer, danach geht er rasch auf null. */
const REST = 0.01;

/** Führt einen Regler durch mehrere Stützpunkte. */
function verlauf(regler: AudioParam, punkte: number[], t: number, dauer: number, faktor: number): void {
  regler.setValueAtTime(punkte[0] * faktor, t);
  for (let i = 1; i < punkte.length; i++) {
    regler.exponentialRampToValueAtTime(punkte[i] * faktor, t + (dauer * i) / (punkte.length - 1));
  }
}

function huelle(regler: AudioParam, s: Schicht, t: number): void {
  const oben = t + Math.min(s.an ?? ANSTIEG, s.dauer / 2);
  const ende = t + s.dauer;
  regler.setValueAtTime(0, t);
  regler.linearRampToValueAtTime(s.laut, oben);
  regler.setValueAtTime(s.laut, Math.max(oben, t + s.dauer * (s.halten ?? 0)));
  regler.exponentialRampToValueAtTime(s.laut * REST, ende);
  regler.linearRampToValueAtTime(0, ende + NACHLAUF * 0.8);
}

function zittere(ton: OscillatorNode, z: { tempo: number; tiefe: number }, t: number, ende: number): void {
  const welle = ton.context.createOscillator();
  const tiefe = ton.context.createGain();
  welle.frequency.value = z.tempo;
  tiefe.gain.value = z.tiefe;
  welle.connect(tiefe).connect(ton.detune);
  welle.start(t);
  welle.stop(ende);
}

function quelle(kontext: BaseAudioContext, s: Schicht, t: number, ende: number, faktor: number): AudioNode {
  if (s.form === 'rauschen') {
    const rauschen = kontext.createBufferSource();
    rauschen.buffer = rauschpuffer(kontext);
    rauschen.loop = true;
    rauschen.start(t, Math.random());
    rauschen.stop(ende);
    return rauschen;
  }
  const ton = kontext.createOscillator();
  setzeForm(ton, s.form);
  verlauf(ton.frequency, s.tonhoehe ?? [440], t, s.dauer, faktor);
  if (s.zittern) zittere(ton, s.zittern, t, ende);
  ton.start(t);
  ton.stop(ende);
  return ton;
}

function einmal(kontext: BaseAudioContext, ziel: AudioNode, s: Schicht, t: number, faktor: number): void {
  let kette = quelle(kontext, s, t, t + s.dauer + NACHLAUF, faktor);
  if (s.filter) {
    const filter = kontext.createBiquadFilter();
    filter.type = s.filter.art as BiquadFilterType;
    filter.Q.value = s.filter.guete ?? 0.7;
    verlauf(filter.frequency, s.filter.hoehe, t, s.dauer, faktor);
    kette = kette.connect(filter);
  }
  const laut = kontext.createGain();
  huelle(laut.gain, s, t);
  kette.connect(laut).connect(ziel);
}

/** Spielt eine Schicht ab Zeitpunkt t. `faktor` verschiebt Tonhöhe und Filter. */
export function spieleSchicht(kontext: BaseAudioContext, ziel: AudioNode, s: Schicht, t: number, faktor = 1): void {
  const mal = s.mal ?? { anzahl: 1, abstand: 0 };
  for (let i = 0; i < mal.anzahl; i++) einmal(kontext, ziel, s, t + (s.start ?? 0) + i * mal.abstand, faktor);
}
