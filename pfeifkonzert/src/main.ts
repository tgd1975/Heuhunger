import hilfe from '../daten/hilfe.json';
import { richteEckeEin } from '../../gemeinsam/rahmen/ecke';
import { baueSpiel } from '../../gemeinsam/rahmen/spiel';
import { Abspann } from './szenen/Abspann';
import { Laden } from './szenen/Laden';
import { Spiel } from './szenen/Spiel';
import { Titel } from './szenen/Titel';
import { Wahl } from './szenen/Wahl';

// In der Entwicklung darf die Adresse vorgeben, wo es losgeht, siehe dev/pruefhilfen.ts.
const pruefung = import.meta.env.DEV ? await import('./dev/pruefhilfen') : undefined;

const spiel = baueSpiel([Laden, Titel, Wahl, Spiel, Abspann]);
spiel.registry.set('wunsch', pruefung?.wunschAusAdresse());
pruefung?.richtePruefungEin(spiel);
richteEckeEin(spiel, hilfe);
