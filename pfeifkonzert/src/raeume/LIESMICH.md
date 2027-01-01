# Räume anlegen

Alles hier ist Simulation: kein Phaser, kein Browser, kein Zufall. Bild und Ton lesen nur mit.

## Raum

1. Eine Datei `src/raeume/<raum>.ts`, die ein `Raum` (siehe `typen.ts`) ausführt, dazu `daten/texte/<raum>.json`
   und `daten/raeume/<raum>.json` (Breite, Boden, Dinge; `weg` für Stiegen und Flocken).
2. Eine Zeile in `index.ts` (`wer` nur, wenn der Raum einer Figur gehört).

Ein Raum merkt sich nichts selbst. `dinge(w)`, `ziele(w)`, `begleiter(w)`, `musik(w)` und `kulisse(w)` rechnen
aus dem Stand: `w.geloest(id)` (einmal und für immer), `w.gemerkt(id)` (geht auch wieder weg), `w.fluechtig`
(nur bis zum Neuladen). Gespeichert wird von selbst, sobald keine Szene läuft.

## Ziel und Rätsel

- `ziele(w)`: alles, was eine Antwort hat. `art` bestimmt die Antwort von „Überall“, `weit` große Dinge,
  `vorrang` was zuerst drankommt, `dinge` die Eckerl (eine Gruppe ist ein Ziel). Die andere Figur heißt
  `begleiter`, Brownie selbst `selbst`, beides kommt von der Welt.
- `stupse(w, ziel)` und `pfeife(w, ziel, zauber)`. `pfeife` gibt `'wirkt'` (Bild ins Heft), `'nein'` (nur ein
  Spruch), `'schon'`, eine Szene oder `undefined` (dann antwortet „Überall“). Nie Stille.
- `vorab(w, ruf, ziel)` geht allem vor: Wörter, die im ganzen Raum gelten. `buchstabe(w, 'K')` für das K.
- Rätsel: `{ id, nr, wer?, offen?, fertig, vormachen? }`. Das offene mit der kleinsten `nr` ist „das Rätsel,
  bei dem man ist“; unter `id` stehen in `daten/hinweise.json` zwei Sätze je Figur und die Lösung.
  Kapitel 1 liegt bei 100 bis 199, das nächste ab 200.
  Passen die Sätze nur in einem Raum (oder in einigen), steht das in `nurIn`, der wichtigste zuerst: Anderswo sagt
  die Figur den Satz aus `woanders` in `hinweise.json`. Der Test „hört nach jedem Schritt in jedem Raum einen Wink“
  findet stille Stellen. `vormachen` läuft auch anderswo:
  nie ein Ding aus dem falschen Raum verlangen.
- `summen(w)`: was eine Melodie vorsummt. Wer daneben stehen bleibt, lernt sie.

## Szene

Ein Generator (`Szene`), Bausteine in `welt/szene.ts`:

```ts
function* oeffne(w: Welt): Szene {
  w.setze('netz', 'offen1');            // gilt nur bis zum Ende der Szene
  yield warte(0.5);
  yield geh('muffin', 240);             // auch: hupf, schieb
  yield* gespraech(T.netz);             // [["masche", "…"], …], wartet auf „weiter“
  w.loese('netz');                      // erst das bleibt
}
```

Was bleiben soll, steht am Ende in `geloest` oder `merker`: Wer mitten in der Szene neu lädt, sieht sie noch
einmal. `betreten(w)` startet, was beim Hineinkommen noch fehlt. `w.sprich` ist ein Spruch, der von selbst
vergeht, `w.blick` führt die Kamera, `yield erwarte(ton)` wartet auf genau einen Ton (Pfeifkonzert).
Wer spricht und keine Figur und kein Ding ist, braucht `sprecher(w, wer)`.

Fängt `schritt` von sich aus ein Gespräch an, gelten danach der angetippte Weg und die schon gepfiffenen Töne
weiter. `w.angetippt` sagt, ob man gerade angetippt geht. Stehen `grenzen` auf einem Punkt, zählt ein Tipp
außer Reichweite wie Drücken gegen die Grenze (`anDerGrenze`).

Geräuschnamen (`w.klang`) stehen in `daten/geraeusche.json`. Die Treffen bei der Uhr schließen in
`treffen.ts` und `vorzimmer.ts` (`stupseUhr`) an.

## Testen

`tests/Testspieler.ts` spielt nur über Eingaben: `stupse(id)`, `waehle(id)`, `pfeife(zauber)` (nur Gelerntes),
`lerne(paar)`, `geh(x)`, `fertig()`. Je Kapitel einen Weg als Methode dazu und einen Test in `tests/`.
`raeume.test.ts` prüft jedes Ziel mit jeder Melodie und wartet in jeder Lage fünf Minuten; neue Schritte kommen
dort in `WEGE`.
