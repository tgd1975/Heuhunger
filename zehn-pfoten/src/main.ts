import hilfe from '../daten/hilfe.json';
import { richteEckeEin } from '../../gemeinsam/rahmen/ecke';
import { baueSpiel } from '../../gemeinsam/rahmen/spiel';
import { Briefszene } from './szenen/Briefszene';
import { Brieftippen } from './szenen/Brieftippen';
import { Ergebnis } from './szenen/Ergebnis';
import { Finale } from './szenen/Finale';
import { Findenszene } from './szenen/Findenszene';
import { Laden } from './szenen/Laden';
import { Lektionstafel } from './szenen/Lektionstafel';
import { Lektionswahl } from './szenen/Lektionswahl';
import { Menue } from './szenen/Menue';
import { Regenszene } from './szenen/Regenszene';
import { Schnellszene } from './szenen/Schnellszene';
import { Sturmszene } from './szenen/Sturmszene';
import { Tastenszene } from './szenen/Tastenszene';
import { Vorspann } from './szenen/Vorspann';
import { Woerterszene } from './szenen/Woerterszene';

const spiel = baueSpiel([
  Laden, Vorspann, Menue, Lektionswahl, Lektionstafel, Findenszene, Woerterszene, Regenszene, Briefszene, Brieftippen, Finale,
  Ergebnis, Schnellszene, Sturmszene, Tastenszene,
]);
richteEckeEin(spiel, hilfe);

if (import.meta.env.DEV) void import('./dev/pruefhilfen').then((m) => m.richtePruefungEin(spiel));
