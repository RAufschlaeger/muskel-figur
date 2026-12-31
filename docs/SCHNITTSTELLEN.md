# Schnittstellen

Training, Übungen, Vorschläge, Bestwerte und Erinnerungen laufen ganz auf dem Handy. Alles in dieser Tabelle ist freiwillig oder abschaltbar. **Andere Schnittstellen gibt es zurzeit nicht.**

| Wofür | Schnittstelle | Am Anfang | Code |
|---|---|---|---|
| Schritte, Schlaf, Puls, Aktivitäten, Gewicht | **Health Connect**, nur lesen. Die Werte kommen aus der App deiner Uhr, zum Beispiel Samsung Health | aus | `Health.java`, `fit.part.js` |
| App auf der Uhr | **Wear OS** über den Data Layer der Google Play-Dienste | nur mit installierter Uhr-App | `Wear.java`, `WearIn.java`, `Peer.java`, `uhr/` |
| Chat, Fotos besprechen, Eingaben mitteilen | **OpenClaw**-Gateway über `/v1/chat/completions`, zum Beispiel mit dem Agenten `openclaw/health` | aus | `Chat.java`, `chat.part.js`, `entry.part.js` |
| Sprechen und Vorlesen | **Spracherkennung und Sprachausgabe von Android**. Ab Android 12 auf dem Handy selbst, wenn es das kann, sonst nach Zustimmung über seinen Sprachdienst | auf Knopfdruck | `Listen.java`, `Speak.java`, `voice.part.js` |
| Neue Übungen von der KI | wie der Chat, Antwort als Block `uebung` mit JSON ([Format](OPENCLAW.md#neue-übungen)) | auf Knopfdruck | `teach.part.js` |
| Trainingsvorschlag von der KI | wie der Chat, Antwort als Block `plan` mit JSON ([Format](OPENCLAW.md#7-trainingsvorschlag-vom-agenten)) | aus, bis der Chat verbunden ist | `ai.part.js`, `errandGo()` in `Chat.java` |
| Fotos einordnen | wie der Chat, bis zu 6 Bilder als `image_url`. Ist die KI nicht erreichbar, wartet die Anfrage | auf Knopfdruck | `look.part.js`, `errandGo()` in `Chat.java` |
| Trainingsbild an den Agenten | **OpenClaw**, dieselbe Schnittstelle, Bild als `image_url` | aus, bis der Chat verbunden ist | `keep.part.js`, `errandGo()` in `Chat.java` |
| Chat ohne OpenClaw | eigener Server mit **OpenAI-kompatibler** Schnittstelle, zum Beispiel Ollama | aus | wie oben |
| Backup | **OpenClaw** mit der Erweiterung aus `openclaw-backup/` | aus | `Backup.java`, `backup.part.js` |
| Neue Versionen | **GitHub Releases** dieses Repositorys | die App fragt | `Updates.java`, `about.part.js` |
| Trainingsbild | Galerie des Handys | an, abschaltbar | `keep()` in `MainActivity.java` |
| Fotos speichern und teilen | Galerie des Handys | auf Knopfdruck | `out()` in `Photos.java` |
| Tabellen | **CSV**, über „Teilen“ | auf Knopfdruck | `csv()` in `page.html` |
| Frühere Werte | eigene **JSON-Datei** | auf Knopfdruck | `Personal.java`, [Format](EIGENE-DATEN.md) |

## Nicht dabei

- **Uhren und Ringe ohne Wear OS**, zum Beispiel Apple Watch, Garmin, Fitbit oder ältere Galaxy Watches mit Tizen. Schreibt ihre App in Health Connect, erscheinen die Werte trotzdem unter **Fitness**. Sätze speichern am Handgelenk geht nicht.
- **iPhone**
- **Cloud-Dienste** wie ChatGPT, Gemini oder Claude. Dafür müssten Gesundheitsdaten an fremde Firmen gehen.
- **Andere Fitness-Apps** wie Strava. Was sie in Health Connect schreiben, zeigt die App an.

## Eine neue Schnittstelle bauen

1. **Issue öffnen.** Beschreibe, welcher Dienst, welche Daten in welche Richtung, und unter welchen Bedingungen man ihn nutzen darf.
2. **Android-Seite:** eine eigene Klasse in `src/de/muskelfigur/app/`, nach dem Muster von `Health.java` (lesen) oder `Chat.java` (senden). Zugangsdaten nur über `Crypt.java` speichern, Adressen durch `Link.base()` prüfen.
3. **Brücke:** Methoden in der Klasse `Bridge` in `MainActivity.java`, dieselben als Attrappe in `test/phone.js`.
4. **Oberfläche:** eine eigene Datei `name.part.js`, eingetragen in `PARTS` in `make.py`. Am Anfang aus, mit einem Satz, welche Daten wohin gehen.
5. **Tests** in `test/ui.py`, auch für „ausgeschaltet heißt, es geht nichts raus“.
6. **Doku:** eine Zeile in dieser Tabelle und in [DATENSCHUTZ.md](DATENSCHUTZ.md).

Andere KI-Dienste mit OpenAI-kompatibler Schnittstelle brauchen meist keinen neuen Code: Sie gehen unter **Chat, Anderer Server**.
