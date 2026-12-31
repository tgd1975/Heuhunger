# Muffin und Brownie

Kleine Reihe von Browserspielen mit den Meerschweinchen Muffin (vorsichtig, kriecht; „er“) und Brownie (mutig, macht Männchen; „sie“). TypeScript, Phaser 4, Vite, Vitest. Pixelgrafik 320 x 180.

| Ordner | Inhalt |
|---|---|
| `heuhunger/` | Jump-and-Run, Kachel 16 Pixel |
| `kuckuck-im-heu/` | Tastentrainer für Q W E R A S D |
| `zehn-pfoten/` | Tippen lernen |
| `hatschi/` | Seifenblasen gegen den Lurch, ein Bild je Level, Feld 8 Pixel. 20 Level in vier Zimmern. Zeichenlegende in `hatschi/src/welt/Karte.ts` |
| `stibitzt/` | Maustrainer in Runden zu 60 Sekunden, sechs Spielarten und der große Coup (alle gemischt). `src/regeln/` ohne Phaser, je Spielart eine Klasse; `tests/Testhand.ts` spielt sie mit menschlichem Tempo |
| `saustall/` | Aufräumspiel: fangen und in der richtigen Reihenfolge einräumen. Zehn Tage, allein, miteinander und gegeneinander. `src/welt/` ohne Phaser, Regen aus fester Saat; Störenfriede (Saugroboter, Pölster, besetzte Möbel) in `src/welt/stoerer/`; `tests/Testspieler.ts` löst jeden Tag |
| `pfeifkonzert/` | Point-and-Click-Adventure: Melodien pfeifen, zwei Figuren mit eigener Geschichte. `src/welt/` ohne Phaser, Melodien aus fester Saat; je Raum eine Datei, Anleitung in `pfeifkonzert/src/raeume/LIESMICH.md` |
| `gemeinsam/` | Figuren, Schrift, Töne, Grafiklader, Speicher und Rahmen für alle |
| `start/`, `index.html` | Auswahl der Spiele, Liste in `start/spiele.json`, Kachelbilder aus `werkzeuge/grafik/auswahl.py`. Muffin und Brownie klettern dort herum: `start/besuch/`, Werte in `start/besuch.json` |
| `impressum/` | Impressum und Datenschutz, kein Spiel. Merkt sich ein Spiel etwas Neues oder lädt etwas von anderswo, gehört das dort hinein |

Ein Ordner mit `index.html` ist ein eigenes Spiel (außer `impressum/`) und wird von selbst mitgebaut. Es braucht eine Kachel in `start/spiele.json` samt Szene und eine Hilfe in `<spiel>/daten/hilfe.json`; das Hilfefenster (`gemeinsam/hilfe/`) und die Knöpfe am Rand (`gemeinsam/rahmen/`) sind für alle gleich. Spiele greifen auf `gemeinsam/` zu, nie aufeinander. Alle haben eine gemeinsame Version.

## Regeln

- Sprache ist Deutsch: Namen im Code, Kommentare, Texte, Commits. Texte im Spiel österreichisch gefärbt, kurz und trocken, für Kinder in der Unterstufe (etwa 10 bis 14): Es soll ihnen Spaß machen. Wer Texte schreibt, nimmt den Skill `oesterreichisch`, fertige Texte prüft der Agent `lektor`.
- Code und Daten trennen: Zahlen, Texte, Karten und Belegungen nach `heuhunger/daten/`, nicht in den Code. Viele kleine Dateien statt einer großen.
- `heuhunger/src/welt/` ist die Simulation: ohne Phaser, ohne Browser, ohne Zufall. Nur so laufen die Lösungstests. Was passiert, meldet sie als Ereignis, Bild und Ton reagieren darauf.
- Jedes Level braucht einen Lösungstest in `heuhunger/tests/`, gespielt über dieselben Eingaben wie ein Mensch.
- PNGs in `public/grafik/` nie von Hand ändern, sie kommen aus `werkzeuge/grafik/`.
- Spielstände: Felder in `heuhunger/src/spielstand.ts` und Kennungen von Leveln nicht umbenennen, sonst verlieren Leute ihren Fortschritt (MAJOR).
- Heuhunger muss ganz mit Tastatur, Gamepad und Berührung gehen. Die beiden Tastenspiele brauchen kein Gamepad.

## Aufbau von Heuhunger

- `heuhunger/src/welt/` Simulation · `heuhunger/src/szenen/` Bildschirme · `heuhunger/src/darstellung/` Welt zeichnen · `heuhunger/src/oberflaeche/` Tafeln und Schrift · `heuhunger/src/eingabe/` Geräte · `gemeinsam/ton/` Musik und Geräusche · `heuhunger/src/dev/` nur Entwicklung
- `heuhunger/daten/level/` Karten und Reihenfolge, Zeichenlegende in [docs/levelkarten.md](docs/levelkarten.md) · `heuhunger/daten/texte/` Texte · `heuhunger/daten/*.json` Werte
- Zu zweit: `heuhunger/src/runde.ts` (wer wo sitzt), `heuhunger/src/welt/ZuZweit.ts` (Regeln), `heuhunger/src/darstellung/Doppelblick.ts` (Kameras) · `heuhunger/daten/zuzweit.json`, `heuhunger/daten/texte/zuzweit.json`
- Welt 1 zu zweit: eigene Level `z1-1` bis `z1-4` in `heuhunger/daten/level-zuzweit/`, sie ersetzen 1-1 bis 1-4 (`statt` in `zuzweit.json`). Regeln für getrennte Wege in `heuhunger/src/welt/Getrennt.ts`
- `heuhunger/tests/Spieler.ts` spielt Level im Test, `heuhunger/tests/Paar.ts` zu zweit, `heuhunger/tests/Loeser.ts` (getrennte Wege) und `heuhunger/suche/` (alle anderen) finden selbst einen Weg und prüfen so auf Sackgassen · `werkzeuge/` Grafik und Release

## Befehle

- `npm run dev` Entwicklung, mit `?level=2-2` und `?frei=1`
- `npm test` alle Tests, einzeln: `npx vitest run heuhunger/tests/welt2.test.ts`
- `npm run sackgassen` große Suche nach Lagen, aus denen es nicht weitergeht, rechnet lange. Einzeln: `LEVEL=2-2 LAGEN=50 npm run sackgassen`
- `npm run build` Typen prüfen und bauen
- `npm run grafik` PNGs erzeugen (Python 3 mit Pillow)

## Konzepte und Umsetzung

- Größeres (neues Spiel, neue Spielart, neue Welt) beginnt mit einem Konzept in `konzept/offen/`, Skill `konzept`. Offene Fragen: Skill `entscheidungsrunde`. Bis „umsetzen“ ändert sich nur die Konzeptdatei.
- Wie schwer etwas ist und ob man draufkommt: Skill `schwierigkeit`, auch bevor ein Hinweis gestrichen wird.
- Nach „umsetzen“ führt der Haupt-Chat Regie, Skill `regie`: Agent `umsetzer` baut je Stufe einen Zweig, Agent `code-pruefer` prüft ihn. Vor der Entscheidungsrunde liest Agent `konzept-pruefer` gegen.
- Mehrere Chats arbeiten gleichzeitig: jeder in einem eigenen Worktree unter `../_temp_worktrees/mub-<kurzname>`.

## Zweige und Versionen

- Arbeitszweig, dann PR auf `main`. Auf `release` kommen nur Merge-Commits aus `main`, jeder Push dort veröffentlicht. `gh-pages` schreiben nur die Workflows. Näheres: [docs/ablauf.md](docs/ablauf.md).
- Commit-Präfixe `neu:`, `fix:`, `bruch:`, `technik:`, `doku:`. Welche Zahl steigt: [docs/versionierung.md](docs/versionierung.md).
- Was man im Spiel merkt, kommt ins `CHANGELOG.md` unter „Unveröffentlicht“.
- Job-Namen in `.github/workflows/` sind Pflicht-Checks: nicht umbenennen.
