import daten from '../daten/lesezeit.json';

/** So viele Millisekunden soll ein Text mindestens dastehen, damit ihn auch ein Kind in der 1. Klasse Unterstufe fertig liest. */
export function lesezeitMs(text: string | readonly string[]): number {
  const ganz = typeof text === 'string' ? text : text.join(' ');
  return daten.grundMs + ganz.length * daten.msJeZeichen;
}

/** Dasselbe in Schritten der Simulation, 60 sind eine Sekunde. */
export function lesezeitSchritte(text: string | readonly string[]): number {
  return Math.ceil((lesezeitMs(text) * 60) / 1000);
}
