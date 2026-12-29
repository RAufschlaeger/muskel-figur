# Datenschutz

Stand: Dezember 2026, ab Version 4.0

**Kurz:** Alles bleibt auf deinem Handy. Es gibt kein Konto, keinen Server dieses Projekts, keine Werbung und keine Statistik. Der Entwickler bekommt keine Daten von dir, auch keine Absturzberichte.

## Was die App speichert

| Was | Wo |
|---|---|
| Training, Einnahme, Gewicht, Alter für die Startgewichte, importierte Daten, Werte aus Health Connect | Speicher der App. Android kann ihn in dein eigenes Geräte-Backup aufnehmen |
| Fotos | Speicher der App, nicht im Geräte-Backup und nicht in der Galerie. Ort und Kameradaten werden entfernt |
| Bilder deines Agenten | Zwischenspeicher der App, nicht im Geräte-Backup. „Neu“ im Chat löscht sie |
| Chat und Zugangsschlüssel | Speicher der App, nicht im Geräte-Backup. Der Schlüssel ist mit dem Android Keystore verschlüsselt |

Das sind auch Gesundheitsdaten. Deshalb ist alles, was sie verschickt, am Anfang **aus**.

## Wann etwas ins Internet geht

| Wofür | Wohin | Was |
|---|---|---|
| Updates, wenn du es erlaubst oder selbst suchst | GitHub (Microsoft, USA) | deine IP-Adresse und die Anfrage nach der neuesten Version, keine Daten aus der App |
| Chat, wenn du ihn einschaltest | der Server, den du einträgst | deine Nachrichten und die Daten, die du dafür freigibst |
| Eingaben mitteilen, Teil des Chats, einzeln abschaltbar | derselbe Server | der aktuelle Stand der freigegebenen Daten nach neuen Einträgen |
| Backup, wenn du es einschaltest | dein OpenClaw-Server | alles aus der App außer Schlüsseln und Passwörtern. Ohne Backup-Passwort kann es lesen, wer dort Administratorrechte hat |

Lädst du die App oder schreibst du ein Issue, gilt die Datenschutzerklärung von GitHub. Issues sind öffentlich: Schreib dort nichts über deine Gesundheit.

## Berechtigungen

- **Health Connect:** nur lesen, nur was du dort erlaubst. Entziehen kannst du es jederzeit in den Einstellungen von Health Connect.
- **Kamera:** nur auf der Seite für Haltungsfotos und für Fotos, die du selbst machst. Licht und Neigung prüft das Handy selbst, die Ansage spricht die Sprachausgabe deines Handys.
- **Mitteilungen und genaue Wecker:** für Training, Pause und Erinnerungen. Namen von Mitteln stehen nur auf dem Sperrbildschirm, wenn du das einschaltest.
- **Apps installieren** (nur Uhr-App): nur für neue Versionen dieser App, die dein Handy schickt.

## Uhr

Die App auf der Uhr zeigt, was das Handy schickt, und speichert nichts dauerhaft. Beide sprechen über die Google Play-Dienste auf deinen Geräten miteinander. Übertragen werden Übung, Satz, Pause, Trainingszeit und neue Versionen der Uhr-App.

## Löschen und mitnehmen

- Einzelne Einträge löschst du in der App. Deinstallieren löscht alles auf dem Handy.
- Backups löschst du in der App unter **Backup auf deinem Server**, Mitgeteiltes bei deinem Agenten.
- Verlauf, Einnahme und Gewicht gibt es als CSV.

## Verantwortlich

Für die Daten auf deinem Handy und deinem Server bist du selbst verantwortlich, denn niemand sonst hat Zugriff darauf. Gibst du die App an andere weiter oder betreibst du den Server für andere, prüfe, welche Pflichten du dann hast.

Fragen zur App: ein Issue in diesem Repository.
