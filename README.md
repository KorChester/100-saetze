# 100 문장

Eine minimalistische Lern-App: genau 100 koreanische Alltagssätze, auswendig gelernt mit Karteikarten.

## So funktioniert's

- Jeden Tag kommen **5 neue Sätze** dazu. Ein neuer Satz wird erst gezeigt (Koreanisch + Deutsch + Aussprache) und ein paar Karten später abgefragt.
- Bei der Abfrage steht nur der **deutsche Satz** da. Laut auf Koreanisch sagen, dann **Aufdecken**.
- **Gewusst** → der Satz kommt nach 1, 3, 7, 14, 30, 60 Tagen wieder.
  **Nochmal** → er kommt in der gleichen Runde gleich noch einmal.
- Ein Satz **sitzt**, wenn er dreimal mit Abstand gewusst wurde. Die 100 Punkte auf der Startseite zeigen den Fortschritt.
- Antippen des koreanischen Satzes liest ihn vor. Der Lautsprecher oben rechts schaltet das automatische Vorlesen an oder aus.
- Fertig für heute? Mit „5 neue Sätze" geht es freiwillig weiter.
- Unter **Alle Sätze** einen Satz antippen:
  - **Kann ich schon** → wird übersprungen und zählt als gelernt (kurze Kontrolle nach 30 Tagen).
  - **Als Nächstes lernen** → kommt bei den nächsten neuen Sätzen zuerst dran.
  - **Wieder üben** → ein gelernter Satz kommt in der nächsten Runde wieder.

Der Fortschritt wird nur auf dem Handy gespeichert. Es gibt kein Konto und keine Cloud.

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

Zum Schluss in `sw.js` die Versionsnummer erhöhen (z. B. `100-saetze-v3` → `v4`), damit das Handy die neue Version lädt.

## Aufs Handy bringen

Die App muss über **https** erreichbar sein (z. B. GitHub Pages). Dann auf dem iPhone in Safari öffnen → Teilen → **Zum Home-Bildschirm**. Danach läuft sie wie eine App und funktioniert auch offline.

Lokal testen am Mac:

```bash
python3 -m http.server 8765
```

Dann http://localhost:8765 öffnen.
