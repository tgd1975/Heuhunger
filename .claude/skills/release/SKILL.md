---
name: release
description: Ein Release von Heuhunger vorbereiten, also Version wählen, CHANGELOG abschließen, main nach release bringen und die Auslieferung prüfen. Nutzen, wenn eine neue Version hinausgehen soll, bei Fragen zur nächsten Versionsnummer oder wenn der Release-Workflow scheitert.
---

# Release

Der Ablauf mit Fehlerfällen steht in [docs/ablauf.md](../../../docs/ablauf.md), die Regeln in [docs/versionierung.md](../../../docs/versionierung.md). Ein Push auf `release` veröffentlicht sofort. Mergen und Pushen dorthin nur, wenn der Besitzer dieses Release verlangt hat.

## 1. Stufe wählen

1. `git fetch --tags && node werkzeuge/release/naechste-version.mjs`
2. Den Vorschlag nicht einfach übernehmen, sondern den Unterschied zum letzten Tag ansehen:
   - `git diff v<letzte>..main -- heuhunger/src/spielstand.ts`: Feld umbenannt oder andere Form? Bruch.
   - `git diff v<letzte>..main -- heuhunger/daten/level heuhunger/daten/garten.json heuhunger/daten/pflanzen.json heuhunger/daten/bewegung.json`: Gartenlevel, Punkte, Zeiten oder Tempo geändert, sodass alte Rekorde nicht mehr vergleichbar sind? Bruch. Kennungen geändert? Bruch.
   - neuer Inhalt? MINOR. Sonst FIX.
3. Vor 1.0.0 hebt ein Bruch nur MINOR. 1.0.0 selbst nur auf Ansage des Besitzers.
4. Die gewählte Stufe und den ausschlaggebenden Grund in einem Satz nennen. Im Zweifel fragen.

## 2. Vorbereiten

1. Arbeitszweig von `main`. `CHANGELOG.md` unter „Unveröffentlicht“ lesen: Steht alles drin, was man im Spiel merkt, in Worten für Leute, die spielen? Kamen seit dem letzten Tag viele Texte dazu, vorher den Agenten `lektor` darüberlesen lassen.
2. `node werkzeuge/release/version-setzen.mjs <major|minor|fix|X.Y.Z>`
3. `npm test && npm run build && node werkzeuge/release/version-pruefen.mjs`
4. Commit `technik: Version X.Y.Z`, PR nach `main`.
5. Die Vorschau prüfen: https://tgd1975.github.io/MuffinUndBrownie/vorschau/

## 3. Veröffentlichen

1. PR von `main` nach `release`, Merge-Commit.
2. Den Lauf „Release“ verfolgen: Qualität, Version prüfen, Tag und GitHub-Release, Spiel ausliefern.
3. Nachsehen: Gibt es Tag und GitHub-Release mit ZIP? Zeigt https://tgd1975.github.io/MuffinUndBrownie/ den neuen Stand? Geht `/vorschau/` noch?

Nie einen Tag verschieben oder ein Release überschreiben. Ist etwas falsch, folgt ein FIX.
