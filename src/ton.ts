import { stand } from './spielstand';

export interface Pfiff {
  von: number;
  bis: number;
  dauer: number;
  anzahl: number;
}

let kontext: AudioContext | undefined;

/** Browser erlauben Ton erst nach der ersten Eingabe, deshalb entsteht der Kontext dort. */
export function weckeTon(): void {
  kontext ??= new AudioContext();
  void kontext.resume();
}

export function pfeife(p: Pfiff): void {
  if (!kontext || !stand.ton) return;
  for (let i = 0; i < p.anzahl; i++) {
    const t = kontext.currentTime + i * p.dauer * 1.25;
    const ton = kontext.createOscillator();
    const laut = kontext.createGain();
    ton.type = 'triangle';
    ton.frequency.setValueAtTime(p.von, t);
    ton.frequency.exponentialRampToValueAtTime(p.bis, t + p.dauer);
    laut.gain.setValueAtTime(0.0001, t);
    laut.gain.exponentialRampToValueAtTime(0.12, t + p.dauer * 0.3);
    laut.gain.exponentialRampToValueAtTime(0.0001, t + p.dauer);
    ton.connect(laut).connect(kontext.destination);
    ton.start(t);
    ton.stop(t + p.dauer);
  }
}

/** Kurzes Rauschen: ein Biss ins Heu. */
export function knabbere(): void {
  if (!kontext || !stand.ton) return;
  const laenge = Math.floor(kontext.sampleRate * 0.07);
  const puffer = kontext.createBuffer(1, laenge, kontext.sampleRate);
  const werte = puffer.getChannelData(0);
  for (let i = 0; i < laenge; i++) werte[i] = (Math.random() * 2 - 1) * (1 - i / laenge) * 0.15;
  const quelle = kontext.createBufferSource();
  quelle.buffer = puffer;
  quelle.connect(kontext.destination);
  quelle.start();
}

export function klick(): void {
  pfeife({ von: 420, bis: 520, dauer: 0.05, anzahl: 1 });
}
