import hilfe from '../daten/hilfe.json';
import { richteKnopfgroesseEin } from '../../gemeinsam/eingabe/knopfgroesse';
import { richteEckeEin } from '../../gemeinsam/rahmen/ecke';
import { baueSpiel } from '../../gemeinsam/rahmen/spiel';
import { TOUCH } from './eingabe';
import { WERTE } from './welt/werte';
import { Abspann } from './szenen/Abspann';
import { Auftritt } from './szenen/Auftritt';
import { Bestenliste } from './szenen/Bestenliste';
import { Ergebnis } from './szenen/Ergebnis';
import { Laden } from './szenen/Laden';
import { Menue } from './szenen/Menue';
import { Zimmerkarte } from './szenen/Zimmerkarte';
import { Spielszene } from './szenen/Spielszene';
import { Vorhang } from './szenen/Vorhang';
import { Vorspann } from './szenen/Vorspann';

// In der Entwicklung darf die Adresse eine Szene vorgeben, siehe dev/pruefhilfen.ts.
const pruefung = import.meta.env.DEV ? await import('./dev/pruefhilfen') : undefined;

document.documentElement.classList.toggle('touch', TOUCH);
const spiel = baueSpiel([Laden, Vorspann, Menue, Zimmerkarte, Auftritt, Spielszene, Ergebnis, Abspann, Bestenliste, Vorhang]);
spiel.registry.set('wunsch', pruefung?.wunschAusAdresse());
pruefung?.richtePruefungEin(spiel);
richteEckeEin(spiel, hilfe);
// Quer dürfen die Knöpfe über die Seitenmauer ragen, dort ist nie jemand.
richteKnopfgroesseEin(WERTE.feld.groesse);
