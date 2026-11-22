# 100 문장

Eine minimalistische Lern-App: genau 100 koreanische Alltagssätze, auswendig gelernt mit Karteikarten.

## So funktioniert's

- **Tagesziel:** Jeden Tag sind alle fälligen Wiederholungen plus **5 neue Sätze** dran, das dauert etwa 5–10 Minuten. Die Startseite zeigt das Tagesziel und „✓ Tagesziel erreicht“, sobald es geschafft ist. Oben links steht, wie viele Tage in Folge es geklappt hat.
- **Neuer Satz:** Koreanisch, Deutsch und Aussprache werden gezeigt. Anhören, laut nachsprechen, „Weiter“. Ein paar Karten später wird er abgefragt.
- **Abfrage:** Nur der deutsche Satz steht da. Laut auf Koreanisch sagen, dann „Aufdecken“.
  **Gewusst** → der Satz kommt nach 1, 3, 7, 14, 30, 60 Tagen wieder. **Nochmal** → er kommt in der gleichen Runde gleich noch einmal.
- **Hören:** Gelernte Sätze kommen manchmal andersherum: Die Aufnahme läuft, und man sagt, was der Satz bedeutet. Das trainiert das Verstehen (nur mit „Ton an“).
- Ein Satz gilt als **gelernt**, wenn er dreimal mit Abstand gewusst wurde. Die 100 Punkte auf der Startseite zeigen den Fortschritt, die Legende darunter erklärt die Farben.
- **Ton an/aus** oben rechts schaltet das automatische Abspielen. Den koreanischen Satz antippen spielt ihn jederzeit ab.
- **Alle Sätze:** einen Satz antippen für „Anhören“, „Kann ich schon“ (zählt sofort als gelernt), „Als Nächstes lernen“ (wird vorgezogen) oder „Wieder üben“.
- **Lernstand sichern:** Der Fortschritt liegt nur auf dem Handy. „Sicherung erstellen“ öffnet das Teilen-Menü, dort z. B. in Notizen speichern. Auf einem neuen Handy mit „Sicherung einfügen“ zurückholen. Nach 14 Tagen ohne Sicherung wird der Link grün.

Es gibt kein Konto und keine Cloud.

## Sätze ändern

Alle Sätze stehen in `saetze.js`. Einen Satz einfach überschreiben. Die Reihenfolge nicht umsortieren, sobald gelernt wird, denn der Fortschritt hängt an der Position.

Danach die Aussprache neu aufnehmen. Nur geänderte Sätze werden neu erzeugt:

```bash
pip install edge-tts
```

```bash
python3 werkzeuge/audio.py
```

Die Aufnahmen liegen in `audio/001.mp3` … `audio/100.mp3`. Gesprochen von der Microsoft-Neuralstimme „SunHi“, etwas langsamer als normal. Stimme und Tempo stehen oben in `werkzeuge/audio.py`.

Zum Schluss in `sw.js` die Versionsnummer erhöhen (z. B. `100-saetze-v4` → `v5`), damit das Handy die neue Version lädt.

## Aufs Handy bringen

Die App muss über **https** erreichbar sein (z. B. GitHub Pages). Dann auf dem iPhone in Safari öffnen → Teilen → **Zum Home-Bildschirm**. Danach läuft sie wie eine App und funktioniert auch offline.

Lokal testen am Mac:

```bash
python3 -m http.server 8765
```

Dann http://localhost:8765 öffnen.
