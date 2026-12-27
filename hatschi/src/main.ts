import { richteEckeEin } from '../../gemeinsam/rahmen/ecke';
import { baueSpiel } from '../../gemeinsam/rahmen/spiel';
import { TOUCH } from './eingabe';
import { richteKnopfgroesseEin } from './eingabe/knopfgroesse';
import { Laden } from './szenen/Laden';
import { Menue } from './szenen/Menue';
import { Schluss } from './szenen/Schluss';
import { Spielszene } from './szenen/Spielszene';
import { Vorhang } from './szenen/Vorhang';
import { Vorspann } from './szenen/Vorspann';

// In der Entwicklung darf die Adresse eine Szene vorgeben, siehe dev/pruefhilfen.ts.
const pruefung = import.meta.env.DEV ? await import('./dev/pruefhilfen') : undefined;

document.documentElement.classList.toggle('touch', TOUCH);
const spiel = baueSpiel([Laden, Vorspann, Menue, Spielszene, Schluss, Vorhang]);
spiel.registry.set('wunsch', pruefung?.wunschAusAdresse());
pruefung?.richtePruefungEin(spiel);
richteEckeEin();
richteKnopfgroesseEin();
