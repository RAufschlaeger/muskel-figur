# Unter Windows weiterentwickeln und veröffentlichen

Diese Seite ist für dich, wenn dir das Repository gehört, auch bei deinem eigenen Fork. Willst du etwas zu diesem Projekt beitragen, lies [CONTRIBUTING.md](../CONTRIBUTING.md).

So läuft es später jedes Mal: Datei ändern, in der Vorschau ansehen, ein Befehl, auf dem Handy aktualisieren. Android Studio brauchst du dafür nicht, die APK baut GitHub.

## Einmal einrichten

1. Öffne die PowerShell und installiere die Werkzeuge:

```powershell
winget install Git.Git
winget install GitHub.cli
winget install Python.Python.3.12
```

2. Schließe die PowerShell, öffne sie neu und melde dich bei GitHub an:

```powershell
gh auth login -s workflow
```

Wähle GitHub.com, HTTPS und die Anmeldung im Browser.

3. Geh in den entpackten Ordner und installiere das eine Python-Paket:

```powershell
cd $HOME\Documents\muskel-figur
pip install -r requirements.txt
```

4. Lege deinen Schlüssel `signing-key.pem` in diesen Ordner. Hast du noch keinen, erzeuge ihn mit `python dev.py schluessel`. **Bewahre eine Kopie sicher auf**, zum Beispiel im Passwortmanager. Ohne ihn kann niemand mehr ein Update für die installierte App bauen.

5. Prüfe, was öffentlich wird, und veröffentliche dann:

```powershell
python dev.py pruefen
python dev.py veroeffentlichen muskel-figur
```

Der zweite Befehl legt ein **öffentliches** Repository an, hinterlegt den Schlüssel als verschlüsseltes GitHub-Secret und lädt alles hoch. Als Absender trägt er deine anonyme GitHub-Adresse ein, nicht deine E-Mail. Nach ein paar Minuten stehen beide APKs unter **Releases**.

6. Installiere `Muskel-Figur.apk` einmal aus den Releases auf dein Handy, über die vorhandene App. Erst diese Version kennt dein Repository und findet Updates.

**Einen Fork unter eigenem Namen veröffentlichen?** Erzeuge einen eigenen Schlüssel. Gib der App einen eigenen Namen in `res/values/values.xml` und eine eigene Kennung statt `de.muskelfigur.app`, sonst verdrängt sie die ursprüngliche. Der Lizenztext mit dem Copyright bleibt dabei.

## Neue Funktion bauen

1. Hol den neuesten Stand: `git pull`
2. Starte die Vorschau: `python dev.py vorschau`. Der Browser zeigt die App mit erfundenen Daten. Drücke F12 und dann das Gerätesymbol für die Handygröße. Auf Englisch: `http://127.0.0.1:8000/?en`
3. Ändere den Code, zum Beispiel in Visual Studio Code oder mit Claude Code, und drücke im Browser F5.
4. Neue Texte brauchen auch Englisch: `python lang.py` nennt, was in `lang/en.json` fehlt.
5. Veröffentliche die neue Version:

```powershell
python dev.py version 4.1 "Neue Übungen für den Rücken"
```

Das erhöht die Versionsnummer, macht Commit und Tag und lädt hoch. GitHub baut und signiert beide APKs.

6. Auf dem Handy: das Schloss oben rechts, **Über die App und Updates, Jetzt nach Updates suchen**, dann die Karte antippen. Danach **Uhr aktualisieren**, wenn die Karte dafür erscheint.

Nur sichern, ohne neue Version:

```powershell
python dev.py pruefen
git add -A
git commit -m "Was du geändert hast"
git push
```

Kamera, Mitteilungen, Health Connect, Uhr und der echte Chat laufen nur auf den Geräten, nicht in der Vorschau.

## Einen Beitrag übernehmen

1. Öffne den Pull Request und lies unter **Files changed** alles durch. Achte auf private Daten, fremde Inhalte und neue Verbindungen ins Internet.
2. Warte auf die grünen Häkchen. Bei neuen Mitwirkenden startest du die Prüfung selbst mit **Approve and run**.
3. **Squash and merge**. Dann auf dem PC `git pull` und eine neue Version veröffentlichen.

## Wo steht was?

| Datei | Inhalt |
|---|---|
| `page.html` | Aussehen, Seiten Training, Übungen, Verlauf |
| `exercises.part.js`, `anim.part.js` | Übungen, Zeichnungen und Anleitungen |
| `plan.part.js`, `day.part.js` | Was ausgeruht ist, der Tagesvorschlag mit seiner Dauer, die Steigerung |
| `ai.part.js` | Vorschlag von der eigenen KI: Frage, Prüfung der Antwort, Anzeige |
| `look.part.js` | Fotos einordnen lassen, in die Galerie speichern und teilen |
| `keep.part.js` | Trainingsbild speichern und an den Agenten schicken |
| `load.part.js` | Startgewichte aus Alter, Körpergewicht und verwandten Übungen |
| `health.part.js`, `tips.part.js` | Einnahme, Gewicht, wann man etwas nimmt |
| `fit.part.js` | Uhr-Werte, Trends und Aktivitäten |
| `chat.part.js`, `picture.part.js`, `photo.part.js` | Chat, Bilder in Antworten, eigene Fotos, Mitteilungen an den Agenten |
| `posture.part.js` | Haltung im Alltag: Gewohnheiten und Erinnerung |
| `backup.part.js`, `openclaw-backup/` | Backup: Seite in der App und Erweiterung für den Server |
| `rest.part.js`, `coach.part.js` | Satzpause und geführtes Training |
| `best.part.js`, `week.part.js` | Bestwerte und Wochenrückblick |
| `camera.part.js`, `entry.part.js` | Kamera mit Körperform und Ansage, Eintragen per Chat |
| `teach.part.js` | Eigene Übungen, auch von der KI vorgeschlagene, mit Anleitung |
| `voice.part.js`, dazu `Listen.java`, `Speak.java` | Sprechen statt tippen, Antworten vorlesen |
| `lang/en.json`, `lang.py`, dazu `Lang.java` | Englisch |
| `win.part.js` | Erfolge, Wochenziel, Anstöße (Mitteilungen dazu: `Cheer.java`) |
| `watch.part.js` | Zeichnungen der Übungen für die Uhr |
| `uhr/`, dazu `Peer.java`, `Wear.java`, `WearIn.java` in `src/` | App für die Uhr, die Verbindung zu ihr und ihr Update (`Fresh.java`) |
| `about.part.js` | Version, Updates, Datenschutz und Rechtliches |
| `src/` | Android-Teil in Java |

## Wenn etwas nicht klappt

- **Roter Lauf unter „Actions“:** Öffne ihn und lies die letzte Meldung. Fehlt `SIGNING_KEY`, lege das Secret unter **Settings, Secrets and variables, Actions** an. Der Wert ist der Schlüssel in Base64. PowerShell kopiert ihn in die Zwischenablage:
  `[Convert]::ToBase64String([IO.File]::ReadAllBytes("signing-key.pem")) | Set-Clipboard`
- **„Gestoppt, nichts hochgeladen“:** Die Prüfung hat eine private Datei gefunden. Verschiebe sie aus dem Ordner.
- **„App nicht installiert“ auf dem Handy:** Die APK ist mit einem anderen Schlüssel signiert als die installierte App.
