import hilfe from '../daten/hilfe.json';
import { richteEckeEin } from '../../gemeinsam/rahmen/ecke';
import { baueSpiel } from '../../gemeinsam/rahmen/spiel';
import { Ergebnistafel } from './szenen/Ergebnistafel';
import { Menue } from './szenen/Menue';
import { Rundenszene } from './szenen/Rundenszene';

const spiel = baueSpiel([Menue, Rundenszene, Ergebnistafel]);
richteEckeEin(spiel, hilfe);

if (import.meta.env.DEV) void import('./dev/pruefhilfen').then((m) => m.richtePruefungEin(spiel));
