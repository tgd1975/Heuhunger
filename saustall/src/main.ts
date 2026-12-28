import hilfe from '../daten/hilfe.json';
import { richteKnopfgroesseEin } from '../../gemeinsam/eingabe/knopfgroesse';
import { richteEckeEin } from '../../gemeinsam/rahmen/ecke';
import { baueSpiel } from '../../gemeinsam/rahmen/spiel';
import { TOUCH } from './eingabe';
import { Abspann } from './szenen/Abspann';
import { Bestenliste } from './szenen/Bestenliste';
import { Laden } from './szenen/Laden';
import { Menue } from './szenen/Menue';
import { Spielszene } from './szenen/Spielszene';

// In der Entwicklung darf die Adresse eine Szene vorgeben, siehe dev/pruefhilfen.ts.
const pruefung = import.meta.env.DEV ? await import('./dev/pruefhilfen') : undefined;

document.documentElement.classList.toggle('touch', TOUCH);
const spiel = baueSpiel([Laden, Menue, Spielszene, Bestenliste, Abspann]);
spiel.registry.set('wunsch', pruefung?.wunschAusAdresse());
spiel.registry.set('frei', pruefung?.alleOffen());
pruefung?.richtePruefungEin(spiel);
richteEckeEin(spiel, hilfe);
// Quer dürfen die Knöpfe ein Stück über den Bettpfosten ragen.
richteKnopfgroesseEin(7);
