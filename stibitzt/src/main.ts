import hilfe from '../daten/hilfe.json';
import { richteEckeEin } from '../../gemeinsam/rahmen/ecke';
import { baueSpiel } from '../../gemeinsam/rahmen/spiel';
import { Ergebnistafel } from './szenen/Ergebnistafel';
import { hatMaus, KeineMaus } from './szenen/KeineMaus';
import { Menue } from './szenen/Menue';
import { Rundenszene } from './szenen/Rundenszene';
import { Vorspann } from './szenen/Vorspann';
import './seite.css';

const start = [Vorspann, KeineMaus];
const spiel = baueSpiel([...(hatMaus() ? start : start.reverse()), Menue, Rundenszene, Ergebnistafel]);
richteEckeEin(spiel, hilfe);

if (import.meta.env.DEV) void import('./dev/pruefhilfen').then((m) => m.richtePruefungEin(spiel));
