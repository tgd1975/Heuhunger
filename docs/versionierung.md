# Versionen

Releases heißen `MAJOR.MINOR.FIX`, der Tag dazu `vMAJOR.MINOR.FIX`. Gezählt werden Releases, nicht Commits oder PRs. Die Version steht in `package.json`, die Beschreibung in `CHANGELOG.md`.

## Regeln

1. **MAJOR**: Alte Spielstände oder Rekorde werden unbrauchbar, oder das Spiel ändert sich grundlegend.
2. **MINOR**: Neuer Inhalt oder neue Möglichkeiten: Level, Welten, Figuren, Futterarten, Fähigkeiten, Spielarten, Sprachen, Eingabegeräte.
3. **FIX**: alles andere, was ausgeliefert wird: Fehler, Feinabstimmung, Texte, Grafik, Ton, Technik.
4. Die höchste zutreffende Stufe gewinnt. Ein neues Level und zehn Fehler sind zusammen ein MINOR.
5. Die kleineren Zahlen beginnen wieder bei 0: 1.4.2 wird zu 1.4.3, 1.5.0 oder 2.0.0.
6. Eine veröffentlichte Version wird nie geändert. Ist etwas falsch, kommt ein neues FIX.
7. Nur Dokumentation oder Werkzeuge geändert: kein Release.

## Vor 1.0.0

Solange kein Mensch das Spiel ganz durchgespielt hat, steht vorne eine 0. In dieser Zeit hebt auch ein Bruch nur MINOR (0.3.1 wird zu 0.4.0) und steht im CHANGELOG unter „Bruch“. 1.0.0 kommt, wenn jemand alle Level der Geschichte und des Gartens ohne Hilfsmittel geschafft hat. Das entscheidet der Besitzer, kein Skript.

## Entscheidungstabelle

| Änderung | Stufe | Warum |
|---|---|---|
| Level 2-4 kommt dazu | MINOR | neuer Inhalt |
| neue Futterart, neue Fähigkeit | MINOR | neue Möglichkeit |
| Spiel zu zweit an einem Gerät | MINOR | neue Spielart, alles Alte bleibt |
| Englische Texte | MINOR | neue Sprache |
| ein bisher nicht unterstütztes Eingabegerät | MINOR | neue Möglichkeit |
| Taste am Gamepad umgelegt | FIX | gleiche Möglichkeiten |
| Tippfehler, neuer Spruch | FIX | Text |
| Muffin neu gezeichnet, neue Musik in einer Welt | FIX | Grafik und Ton |
| Phaser aktualisiert, Code umgebaut | FIX | Technik |
| Level war an einer Stelle unlösbar | FIX | Fehler |

### Grenzfälle

| Änderung | Stufe | Warum |
|---|---|---|
| Umbau eines Levels der Geschichte | FIX, solange ähnlich viele Punkte möglich sind, sonst MAJOR | Seit 0.2.0 gibt es auch dort Bestenlisten |
| Leckerli in einem Level versetzt | FIX | Gefundene werden der Reihe nach gezählt, der Stand bleibt gültig |
| Gartenlevel umgebaut, andere Zeit oder andere Punkte | MAJOR | Alte Rekorde sind nicht mehr vergleichbar |
| dasselbe, aber als neues Level mit eigener Kennung | MINOR | Alte Rekorde bleiben für sich stehen |
| Lauftempo oder Sprunghöhe geändert | MAJOR, wenn im Garten spürbar andere Punkte möglich werden, sonst FIX | Rekorde |
| Kennung eines Levels geändert, etwa 2-3 zu 2-4 | MAJOR | Fortschritt und Rekorde hängen an der Kennung |
| Level zwischen zwei bestehende gesetzt, Kennungen bleiben | MINOR | Alte Stände gelten weiter |
| neues Feld im Spielstand mit Vorgabewert | wie der Inhalt dahinter | `heuhunger/src/spielstand.ts` übernimmt alte Stände |
| Feld im Spielstand umbenannt oder mit anderer Form | MAJOR | Der alte Wert wird verworfen |
| dasselbe, aber alte Stände werden umgerechnet | FIX | Niemand verliert etwas |
| Inhalt entfernt | MAJOR, wenn Fortschritt oder Rekorde daran hängen, sonst MINOR | |

## Commit-Präfixe

| Präfix | Für | Stufe |
|---|---|---|
| `bruch:` | macht Spielstände oder Rekorde unbrauchbar | MAJOR |
| `neu:` | neuer Inhalt, neue Möglichkeit | MINOR |
| `fix:` | Fehler, Feinabstimmung, Text, Grafik, Ton | FIX |
| `technik:` | Umbau, Bibliotheken, Werkzeuge, Tests | FIX |
| `doku:` | Dokumentation | keine |

Optional mit Bereich: `neu(level): 2-4 Der Tunnel`. Bei Squash-Merges zählt der Titel des PRs.

`node werkzeuge/release/naechste-version.mjs` liest die Präfixe seit dem letzten Tag und schlägt eine Version vor. Commits ohne Präfix zählen als FIX und werden aufgelistet. Das Skript kennt nur die Präfixe: Ob ein `fix:` in Wahrheit Rekorde entwertet, muss ein Mensch sehen.
