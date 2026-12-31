# Muskel Figur

Krafttraining auf Android, mit Bedienung am Handgelenk. Ohne Konto, ohne Werbung, ohne eigenen Server.

*English: An open-source strength training app for Android phones and Wear OS watches, in English and German. No account, no ads, no tracking. The optional chat talks to your own OpenClaw agent. Contributions are welcome, in English too: [CONTRIBUTING.md](CONTRIBUTING.md).*

| Geführtes Training | Bestwerte | Wochenrückblick | Chat, freiwillig |
|---|---|---|---|
| ![Geführtes Training](docs/bild-training.png) | ![Bestwerte](docs/bild-vorschlag.png) | ![Wochenrückblick](docs/bild-fitness.png) | ![Chat](docs/bild-chat.png) |

![Bereit, Satz, Pause und Abschluss auf der Uhr](docs/bild-uhr.png)

*Alle Werte auf den Bildern sind erfunden.*

## Was sie kann

- **Training:** vom Sperrbildschirm starten, Übung für Übung mit Sätzen und Pausen, bewegte Anleitungen, eigene Übungen. Neue kann deine KI im Chat vorschlagen, mit Anleitung
- **Vorschläge:** ein ganzes Training für ausgeruhte Muskeln, vom Aufwärmen am Boden bis zur Dehnung, für 45 bis 100 Minuten und mit passenden Gewichten. Auf Wunsch stellt es deine eigene KI zusammen
- **Überblick:** Bestwerte, Wochenziel, Wochenrückblick, Trends und nach jedem Training ein Bild mit den beanspruchten Muskeln
- **Uhr:** Satz speichern und Pause am Handgelenk
- **Fitness:** Schritte, Schlaf, Puls, Gewicht und Aktivitäten aus Health Connect
- **Alltag:** Haltungstipps, Haltungsfotos, Erinnerungen für Nahrungsergänzung und Tabletten, nach Wochentagen oder alle paar Tage
- **Freiwillig:** Chat mit deiner eigenen KI, getippt oder gesprochen, Backup auf deinem eigenen Server
- **Sprachen:** Deutsch und Englisch, auf Handy und Uhr

## Was du brauchst

Entwickelt für das **Galaxy S24 Ultra** und die **Galaxy Watch 8**. Andere Geräte ab diesen Versionen sollten gehen, sind aber nicht getestet:

| Teil | Voraussetzung |
|---|---|
| App auf dem Handy | Android 10 oder neuer |
| Uhr-Werte | Android 14 oder neuer und Health Connect, zum Beispiel gefüllt von Samsung Health |
| App auf der Uhr | Wear OS 3 oder neuer, verbunden mit dem Handy |
| Chat und Backup | ein eigener [OpenClaw](https://github.com/openclaw/openclaw)-Server, erreichbar über Tailscale |

**Die App arbeitet zurzeit nur mit diesen Schnittstellen zusammen.** Apple, Garmin, Fitbit und Cloud-Dienste wie ChatGPT sind nicht angebunden. Alles dazu und wie du eine neue ergänzt: [Schnittstellen](docs/SCHNITTSTELLEN.md)

## Installieren und aktualisieren

1. **Handy:** Öffne hier **Releases**, lade `Muskel-Figur.apk`, öffne die Datei und erlaube die Installation.
2. **Uhr:** Die Uhr-App kommt beim ersten Mal über WLAN auf die Uhr. [So geht es Schritt für Schritt](docs/UHR.md)

**Updates:** Beim ersten Start fragt die App, ob sie täglich bei GitHub nachsehen darf. Gibt es etwas Neues, zeigt sie eine Karte zum Antippen. Die passende Uhr-App steckt schon in der Handy-App: Tippe danach auf **Uhr aktualisieren**.

Ausführlich, auch mit Obtainium und einer Übersicht aller Dateien: [Installieren und aktualisieren](docs/INSTALLIEREN.md)

## Chat, nur wenn du willst

Der Chat ist am Anfang **aus**. Ohne ihn fehlt nur die Seite „Chat“, alles andere bleibt gleich, und nichts geht an eine KI. Einschalten kannst du ihn hinter dem Schloss oben rechts. Er verbindet dich mit deinem eigenen OpenClaw-Agenten, zum Beispiel einem Gesundheits-Agenten `openclaw/health`: [Anleitung](docs/OPENCLAW.md)

## Mitmachen

Du brauchst dafür kein Android Studio: Python und ein Browser reichen für die Vorschau, die APK baut GitHub.

- [Mitmachen: vom Klonen bis zum Pull Request](CONTRIBUTING.md)
- [Selbst veröffentlichen, zum Beispiel deinen eigenen Fork](docs/ENTWICKELN-WINDOWS.md)
- [APK auf dem eigenen Rechner bauen](docs/BAUEN.md)
- [Sicherheitslücke melden](SECURITY.md)

## Datenschutz und Rechtliches

- Deine Daten bleiben auf deinem Handy: [Datenschutz](docs/DATENSCHUTZ.md)
- Die App ist **kein Medizinprodukt**. Sie prüft keine Wechselwirkungen, stellt keine Diagnosen und ersetzt weder Arzt noch Apotheke: [Rechtliches](docs/RECHTLICHES.md)

## Lizenz

© 2026 Robert Aufschläger. [MIT-Lizenz](LICENSE): Du darfst den Code nutzen, ändern und weitergeben, solange dieser Hinweis und der Lizenztext dabei bleiben. In der App steckt kein fremder Code. Werkzeuge, Quellen und Marken: [THIRD_PARTY.md](THIRD_PARTY.md)
