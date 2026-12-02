# Hanmadi

Eine minimalistische Lern-App: die 30 wichtigsten koreanischen Alltagssätze. Zu jedem Satz läuft eine kleine Szene als Geschichte ab: wo man ihn sagt und zu wem.

## So funktioniert’s

Jeder Satz durchläuft vier Schritte, vom Leichten zum Schweren:

1. **Kennenlernen:** Die Szene spielt sich ab. Genau wenn Nina spricht, wird der Satz vorgelesen und die Silben leuchten mit. Darunter steht, was jeder Baustein bedeutet, oft auch die wörtliche Übersetzung und ein Tipp, wann man den Satz sagt.
2. **Verstehen:** Den Satz hören und aus drei Bedeutungen die richtige antippen. Ähnliche Sätze stehen oft daneben (z. B. 가세요 ↔ 계세요).
3. **Bauen:** Den Satz aus Bausteinen zusammensetzen. Ein Baustein gehört nicht dazu (bei kurzen Sätzen zwei) und stammt oft aus einem ähnlichen Satz.
4. **Sagen:** Nur Szene und Deutsch stehen da. Den Satz laut sagen, dann aufdecken. „Tipp“ verrät den Anfang, Stück für Stück. Gelernte Sätze kommen manchmal auch als **Hören**: Nur die Aufnahme läuft.

Am Ende jeder Runde wird der neue Satz des Tages einmal ganz frei gesagt. Das ist nur Übung: **Gewusst** oder **Noch nicht** ändern dort nichts, und das Tagesziel zählt schon vorher.

Nach dem Bauen kommt ein Satz am nächsten Tag wieder. Jedes **Gewusst** (frei gesagt, ohne Tipp) schiebt ihn eine Stufe weiter: 1, 2, 4, 7, 14, 30 Tage. Mit Tipp oder beim Hören bleibt der Abstand gleich. **Noch nicht** halbiert die Stufe; der Satz wird gleich noch einmal gebaut und am Ende der Runde frei gesagt. Wird ein Satz nach dem Bauen zweimal mit Abstand gewusst, gilt er als **gelernt**.

Zum Üben gibt es bei jedem Satz:
- **Anhören**, oder den koreanischen Satz antippen,
- **Langsam**: eine eigene, langsame Aufnahme,
- **Selbst sprechen**: Sie nimmt sich auf, danach laufen das Original und ihre Aufnahme direkt nacheinander.

Außerdem:
- **Tagesziel:** jeden Tag **ein neuer Satz** plus die fälligen Wiederholungen, also 30 Sätze in 30 Tagen. Wer mag, kann danach noch einen Satz lernen. Oben links steht die Serie („7 Tage in Folge“). Tage ganz ohne Aufgabe unterbrechen sie nicht, und eine Runde über Mitternacht zählt für den Tag, an dem sie begann.
- **Alle Sätze:** Jeder Satz lässt sich ansehen und anhören. Dort gibt es „Kann ich schon“ (zählt als gelernt), „Als Nächstes lernen“ (kommt als nächster neuer Satz; mehrere vorgemerkte der Reihe nach) und „Wieder üben“ (alle vier Schritte von vorn).
- **So geht’s:** Die Erklärung erscheint beim ersten Öffnen und ist jederzeit über die Startseite erreichbar.
- **Lernstand sichern:** Der Fortschritt liegt nur auf dem Handy. „Sicherung erstellen“ öffnet das Teilen-Menü, dort z. B. in Notizen speichern. Auf einem neuen Handy holt „Sicherung einfügen“ ihn zurück.

Es gibt kein Konto und keine Cloud.

## Dateien

- `saetze.js`: die 30 Sätze mit Bausteinen, wörtlicher Übersetzung und Tipp
- `bilder.js`: ein animiertes Bild pro Satz (SVG und CSS) unter derselben Nummer
- `index.html`: die ganze App
- `audio/`: Aufnahmen (normal und `langsam/`) und `zeiten.json` mit dem Startzeitpunkt jeder Silbe
- `werkzeuge/audio.py`: nimmt die Sätze auf
- `werkzeuge/icons.py`: zeichnet die App-Symbole
- `werkzeuge/bilder-galerie.html`: zeigt alle Szenen auf einer Seite
- `werkzeuge/standbilder.html`: zeigt jede Szene als Bildfolge aus vier Momenten (zum Prüfen der Geschichten)
- `werkzeuge/test.js`: prüft Sätze, Szenen und die Lernlogik (`node werkzeuge/test.js`)

## Sätze ändern

Einen Satz in `saetze.js` überschreiben. Die Bausteine `w` müssen zusammen genau den Satz ergeben (ohne Leer- und Satzzeichen). Die Reihenfolge nicht umsortieren, sobald gelernt wird, denn der Fortschritt hängt an der Position. Das passende Bild steht in `bilder.js` unter derselben Nummer.

Danach die Aussprache neu aufnehmen. Nur geänderte Sätze werden neu erzeugt:

```bash
pip install edge-tts
```

```bash
python3 werkzeuge/audio.py
```

Gesprochen wird von der Microsoft-Neuralstimme „SunHi“. Stimme und Tempo stehen oben in `werkzeuge/audio.py`.

Danach `node werkzeuge/test.js` laufen lassen.

## Aufs Handy bringen

Die App muss über **https** erreichbar sein (z. B. GitHub Pages). Auf dem iPhone in Safari öffnen → Teilen → **Zum Home-Bildschirm**. Danach läuft sie wie eine App, auch offline.

Bei **jeder** Veröffentlichung in `sw.js` die Versionsnummer erhöhen (z. B. `30-saetze-v1` → `v2`). Dann holt sich das Handy die neue Version gleich beim nächsten Start, und zwar komplett. Ohne neue Nummer bleibt es beim alten Stand; `node werkzeuge/test.js` erinnert daran. Neue Dateien mit `git add` aufnehmen, sonst fehlen sie online und das Offline-Speichern klappt nicht. Nach dem Veröffentlichen prüfen, ob alles erreichbar ist (keine Ausgabe = alles da):

```bash
B=https://korchester.github.io/100-saetze; for f in "" index.html saetze.js bilder.js manifest.webmanifest audio/zeiten.json $(for i in $(seq -w 1 30); do echo audio/0$i.mp3 audio/langsam/0$i.mp3; done); do c=$(curl -s -o /dev/null -w "%{http_code}" "$B/$f"); [ "$c" = 200 ] || echo "$c $f"; done
```

Lokal testen am Mac:

```bash
python3 -m http.server 8765
```

Dann http://localhost:8765 öffnen.
