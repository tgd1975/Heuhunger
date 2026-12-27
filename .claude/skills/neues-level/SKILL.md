---
name: neues-level
description: Ein Level für Heuhunger bauen oder umbauen, von der Zeichenkarte bis zum Lösungstest. Nutzen, wenn eine Datei in daten/level/ entsteht oder geändert wird, wenn ein Rätsel entworfen wird oder ein Level unlösbar ist oder sich umgehen lässt.
---

# Neues Level

Legende und Felder: [docs/levelkarten.md](../../../docs/levelkarten.md). Als Vorlage ein Level derselben Welt aus `daten/level/` samt Test lesen.

## 1. Rätsel

- Ein Level hat einen Gedanken. Er lässt sich in einem Satz sagen („Der Kohlrabi muss liegen bleiben, also ein Biss, nicht zwei“).
- Neues zuerst gefahrlos zeigen, dann verlangen, dann mit Bekanntem verbinden.
- Sind beide dabei, braucht es beide: Muffin kriecht (`n`, `spalt`) und sondiert, Brownie springt höher, holt Hängendes, zieht Hebel, schnuppert.
- Nichts darf endgültig kaputtgehen. Niemand darf feststecken, „Level neu“ ist keine Lösung. Aufgefressenes und versunkenes Futter kommt am alten Platz wieder, dieser Platz muss für die zurückgebliebene Figur allein erreichbar sein. Denk an getrennte Figuren: Jede Figur, die vorausgeht, muss zurückkönnen oder nicht mehr gebraucht werden. Verdächtige Fälle gehören in `tests/sackgassen.test.ts`.
- Vor jeder Gefahr ein Häuschen `H`, es ist der Rückkehrpunkt.
- Genau 3 Leckerli `L`, jedes ein kleiner Umweg. Ein Leckerli gibt 5 Sekunden lang einen höheren Sprung: Das darf Teil der Lösung sein, aber keine Abkürzung.

## 2. Maße

Gemessen mit den Werten in `daten/bewegung.json` vom Dezember 2026. Wurde dort oder in `src/welt/` etwas geändert, neu messen (siehe unten).

| | Muffin | Brownie |
|---|---|---|
| springt hoch | 2 Kacheln | 3 |
| dasselbe nach einem Leckerli | 3 | 4 |
| springt weit, gleiche Höhe | 4 | 5 |
| dasselbe nach einem Leckerli | 5 | 6 |
| Landung 2 höher, weit | 3 | 4 |
| von einem Kohlrabi aus hoch | 3 | 4 |

Die Weiten sind das Äußerste bei bestem Absprung. Auf dem geplanten Weg eine Kachel weniger verlangen. Was unerreichbar sein soll, muss eine Kachel über dem Äußersten liegen, auch mit Leckerli und Trittstufe.

- Muffin auf Brownies Rücken kommt 3 Kacheln hoch, auf Brownie im Männchen 4. Brownie bleibt im Männchen, wenn man bei gehaltener Taste wechselt.
- Beide sind 26 Pixel breit. In einen 1 Kachel breiten Schacht fällt niemand, eine Lücke beginnt bei 2.
- Gang mit 1 Kachel Höhe: beide. Unter `n` durch: nur Muffin, kriechend. Brownie braucht fürs Männchen 2 Kacheln Höhe.
- Brownies Pfoten reichen im Männchen 2 Zeilen über die Standzeile, das gilt für Futter und Hebel.
- Deckung für Muffin: `#` in einer der 2 Zeilen über ihm, `n` oder `=` in der Zeile direkt über ihm, ein Häuschen, ein Salatblatt oder Brownie im Umkreis von 4 Kacheln. Von dort zählt `mut`.
- Schnuppern reicht 18 Kacheln, im Umkreis von 9 um Fenchel riecht man nichts.
- Eine Figur wiegt 1. Gewichte vom Futter stehen in `daten/futter.json`.

Nachmessen oder ausprobieren, ohne im Repo etwas zu ändern: [probe.vorlage.ts](probe.vorlage.ts), der Aufruf steht oben in der Datei.

## 3. Umgehungen ausschließen

Der Reihe nach versuchen, ob man das Rätsel auslassen kann:

- mit Popcorn-Sprung aus jedem erreichbaren Leckerli
- über die andere Figur, im Stehen und im Männchen
- über Futter als Stufe, auch angebissen, auch an falscher Stelle
- oben über Wände und Gatter hinweg (oben ist offen, wo in Zeile 1 kein `#` steht)
- mit einer Figur, die auf der Platte stehen bleibt: Das Ziel verlangt beide, aber eine kann nachgeholt werden
- durch das Gatter, bevor es zufällt

Was ausgeschlossen sein muss, bekommt einen eigenen Test, der scheitern soll (Vorbild: „Brownie kommt allein nicht hinauf“ in `tests/welt3.test.ts`).

## 4. Lösungstest

In `tests/welt<n>.test.ts`, mit `Spieler` aus `tests/Spieler.ts`. Er drückt nur Tasten, die auch ein Mensch hat.

```ts
test('1-1 Unter der Brücke', () => {
  const s = new Spieler('1-1');
  s.geh(20, { springt: true }).geh(27, { mit: ['runter'] });
  geschafft(s);
});
```

- `geh(spalte, { springt, mit, egal, hoechstens })`, `spring(richtung)`, `friss(male)`, `maennchen()`, `sinn()`, `pfeif()`, `als(wer)`, `bis(bedingung, tasten)`, `warte(sekunden)`
- `geschafft` verlangt das Ziel, alle Leckerli und keinmal erwischt.
- Fehlermeldungen nennen Orte, Futter, Schalter und die letzten Ereignisse.
- Nie `s.welt` im Test verändern. Lesen ist in Ordnung.

## 5. Eintragen

1. `daten/level/<id>.json`, Kennung gleich Dateiname, alle Zeilen gleich lang.
2. `daten/level/reihenfolge.json`, unter `geschichte` oder `garten`.
3. `daten/texte/level.json`: Name und Einleitung. Texte in Großbuchstaben, kurz und trocken, nur Zeichen aus `daten/schrift.json`.
4. Gartenlevel zusätzlich in `daten/garten.json` (`nach`: das Level, das es freischaltet) und in der Liste in `tests/garten.test.ts`.
5. Passt die Zahl der Level zu den Plätzen auf der Karte? Siehe `plaetze` in `daten/welten.json`. In jeder Welt zählt ihr Garten mit.
6. Level der Geschichte brauchen eine Sollzeit in `daten/punkte.json`, etwa das Vierfache des Lösungstests.

Bestehende Kennungen nicht ändern: Fortschritt und Rekorde hängen daran.

## 6. Prüfen

`npm test`. `tests/daten.test.ts` prüft Form, Texte und wildes Tastendrücken. Danach im Browser spielen (Skill `spieltest`) und den Agenten `level-pruefer` ansetzen.
