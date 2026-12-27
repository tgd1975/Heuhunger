# Heuhunger

Browser-Jump-and-Run mit den Meerschweinchen Muffin (vorsichtig, kriecht) und Brownie (mutig, macht Männchen). TypeScript, Phaser 4, Vite, Vitest. Pixelgrafik 320 x 180, Kachel 16 Pixel.

## Regeln

- Sprache ist Deutsch: Namen im Code, Kommentare, Texte, Commits. Texte im Spiel österreichisch gefärbt, kurz und trocken, für ältere Kinder und Jugendliche.
- Code und Daten trennen: Zahlen, Texte, Karten und Belegungen nach `daten/`, nicht in den Code. Viele kleine Dateien statt einer großen.
- `src/welt/` ist die Simulation: ohne Phaser, ohne Browser, ohne Zufall. Nur so laufen die Lösungstests. Was passiert, meldet sie als Ereignis, Bild und Ton reagieren darauf.
- Jedes Level braucht einen Lösungstest in `tests/`, gespielt über dieselben Eingaben wie ein Mensch.
- PNGs in `public/grafik/` nie von Hand ändern, sie kommen aus `werkzeuge/grafik/`.
- Spielstände: Felder in `src/spielstand.ts` und Kennungen von Leveln nicht umbenennen, sonst verlieren Leute ihren Fortschritt (MAJOR).
- Alles muss mit Tastatur, Gamepad und Berührung gehen.

## Aufbau

- `src/welt/` Simulation · `src/szenen/` Bildschirme · `src/darstellung/` Welt zeichnen · `src/oberflaeche/` Tafeln und Schrift · `src/eingabe/` Geräte · `src/ton/` Musik und Geräusche · `src/dev/` nur Entwicklung
- `daten/level/` Karten und Reihenfolge, Zeichenlegende in [docs/levelkarten.md](docs/levelkarten.md) · `daten/texte/` Texte · `daten/*.json` Werte
- `tests/Spieler.ts` spielt Level im Test · `werkzeuge/` Grafik und Release

## Befehle

- `npm run dev` Entwicklung, mit `?level=2-2` und `?frei=1`
- `npm test` alle Tests, einzeln: `npx vitest run tests/welt2.test.ts`
- `npm run build` Typen prüfen und bauen
- `npm run grafik` PNGs erzeugen (Python 3 mit Pillow)

## Zweige und Versionen

- Arbeitszweig, dann PR auf `main`. Auf `release` kommen nur Merge-Commits aus `main`, jeder Push dort veröffentlicht. `gh-pages` schreiben nur die Workflows. Näheres: [docs/ablauf.md](docs/ablauf.md).
- Commit-Präfixe `neu:`, `fix:`, `bruch:`, `technik:`, `doku:`. Welche Zahl steigt: [docs/versionierung.md](docs/versionierung.md).
- Was man im Spiel merkt, kommt ins `CHANGELOG.md` unter „Unveröffentlicht“.
- Job-Namen in `.github/workflows/` sind Pflicht-Checks: nicht umbenennen.
