import * as Phaser from 'phaser';
import { BREITE, HOEHE, richteAnzeigeEin, vergroesserung } from './anzeige';
import { richteHilfeknopfEin } from './oberflaeche/Hilfeknopf';
import { richteMenueknopfEin } from './oberflaeche/Menueknopf';
import { richteSpieleknopfEin } from './oberflaeche/Spieleknopf';
import { richteTonknopfEin } from './oberflaeche/Tonknopf';
import { richteVollbildknopfEin } from './oberflaeche/Vollbildknopf';
import { Abspann } from './szenen/Abspann';
import { Beitritt } from './szenen/Beitritt';
import { Gartenwahl } from './szenen/Gartenwahl';
import { Geschichte } from './szenen/Geschichte';
import { Karte } from './szenen/Karte';
import { Levelszene } from './szenen/Levelszene';
import { Rekord } from './szenen/Rekord';
import { Startbildschirm } from './szenen/Startbildschirm';
import { richteDrehschildEin } from '../../gemeinsam/rahmen/drehen';
import { sperreZoom } from '../../gemeinsam/rahmen/zoom';
import { weckeTon } from '../../gemeinsam/ton';

sperreZoom();

const spiel = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'spiel',
  width: BREITE,
  height: HOEHE,
  backgroundColor: '#2e2832',
  pixelArt: true,
  roundPixels: true,
  scale: { mode: Phaser.Scale.NONE, zoom: vergroesserung() },
  scene: [Startbildschirm, Karte, Levelszene, Rekord, Abspann, Geschichte, Beitritt, Gartenwahl],
});

richteAnzeigeEin(spiel);
richteTonknopfEin();
richteMenueknopfEin();
richteSpieleknopfEin();
richteVollbildknopfEin();
richteHilfeknopfEin(spiel);
richteDrehschildEin(spiel);
// Ton darf erst nach einer Eingabe beginnen, egal in welcher Szene sie kommt.
for (const art of ['pointerdown', 'keydown']) window.addEventListener(art, weckeTon, { once: true });

if (import.meta.env.DEV) void import('./dev/pruefhilfen').then((m) => m.richtePruefungEin(spiel));
