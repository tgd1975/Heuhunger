# Ablauf

| Zweig | Zweck | Wer schreibt |
|---|---|---|
| `main` | zentraler Merge-Zweig | PRs aus Arbeitszweigen |
| `release` | veröffentlichte Stände | nur Merges aus `main` |
| `gh-pages` | was GitHub Pages ausliefert | nur die Workflows |

- Spiel: https://tgd1975.github.io/MuffinUndBrownie/ (letztes Release)
- Vorschau: https://tgd1975.github.io/MuffinUndBrownie/vorschau/ (Stand von `main`)

## Von der Idee nach main

Größeres beginnt mit einem Konzept in `konzept/offen/` (Skill `konzept`), gebaut wird es in Stufen (Skill `regie`). Jede Stufe geht diesen Weg:

1. Zweig von `main`: `neu/level-2-4`, `fix/gurke-klemmt`.
2. Arbeiten, Commits mit [Präfix](versionierung.md#commit-präfixe). Merkt man im Spiel etwas davon, kommt eine Zeile unter „Unveröffentlicht“ ins `CHANGELOG.md`.
3. Vorher lokal: `npm test && npm run build`.
4. PR auf `main`. `qualitaet.yml` prüft Typen, Tests und Build.
5. Nach dem Merge liefert `vorschau.yml` den Stand nach `/vorschau/`.

## Von main zum Release

1. Vorschlag holen: `git fetch --tags && node werkzeuge/release/naechste-version.mjs`. Mit [versionierung.md](versionierung.md) abgleichen.
2. Auf einem Arbeitszweig: `node werkzeuge/release/version-setzen.mjs minor` (oder `major`, `fix`, `X.Y.Z`). Das ändert `package.json`, `package-lock.json` und `CHANGELOG.md`. Als `technik: Version X.Y.Z` per PR nach `main`.
3. Die Vorschau durchspielen.
4. PR von `main` auf `release`, mit **Merge-Commit** zusammenführen. Squash und Rebase gehen hier nicht: `release.yml` lehnt Stände ab, die nicht unverändert von `main` kommen.
5. `release.yml` prüft, setzt den Tag, legt das GitHub-Release mit ZIP an und liefert ins Wurzelverzeichnis aus. `vorschau/` bleibt, wie es ist.

## Wenn etwas schiefgeht

- **„Version ist schon veröffentlicht“**: Es wurde nichts überschrieben. Auf `main` eine neue Version setzen und noch einmal nach `release` mergen.
- **Release angelegt, Auslieferung gescheitert**: Im Lauf „Re-run failed jobs“ wählen, nicht „Re-run all jobs“ (das scheitert an der schon vergebenen Version). Der Build wird 14 Tage aufgehoben.
- **Fehler im veröffentlichten Spiel**: auf `main` beheben oder zurücknehmen, dann ein neues FIX. Tags und Releases nicht löschen oder verschieben.

## In GitHub einzuschalten

Das geht nur im Browser, mit den Rechten des Besitzers. Die Check-Namen lassen sich erst auswählen, wenn sie einmal gelaufen sind, also nach dem ersten PR auf den jeweiligen Zweig.

**Settings → Pages**: „Deploy from a branch“, Zweig `gh-pages`, Ordner `/ (root)`.

**Settings → Rules → Rulesets**, je ein Branch-Ruleset:

| Einstellung | `main` | `release` |
|---|---|---|
| Restrict deletions | ja | ja |
| Block force pushes | ja | ja |
| Require a pull request before merging | ja | ja |
| Required approvals | 0, solange einer allein arbeitet | 0 |
| Allowed merge methods | Squash oder Merge | nur Merge |
| Require linear history | nein | nein |
| Require status checks to pass | siehe unten | siehe unten |

Pflicht-Checks, genau so geschrieben:

- für `main`: `Typprüfung`, `Tests`, `Build`
- für `release`: `Typprüfung`, `Tests`, `Build`, `Herkunft aus main`, `Versionsprüfung`

**Tag-Ruleset** für `v*`: „Restrict updates“ und „Restrict deletions“, damit veröffentlichte Versionen fest bleiben. „Restrict creations“ nicht einschalten, sonst kann `release.yml` keinen Tag setzen.

`gh-pages` nicht schützen, dorthin schreiben die Workflows. Wer Jobs in `.github/workflows` umbenennt, muss die Pflicht-Checks nachziehen, sonst wartet jeder PR auf einen Check, der nie kommt.
