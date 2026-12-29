# Installieren und aktualisieren

## Welche Datei brauche ich?

Unter **Releases** liegen bei jeder Version diese Dateien:

| Datei | Wofür |
|---|---|
| `Muskel-Figur.apk` | App fürs Handy. Für fast alle die einzige, die man braucht |
| `Muskel-Figur-Uhr.apk` | App für die Uhr, nur beim ersten Mal: [App für die Uhr](UHR.md#installieren) |
| `muskel-figur-backup.zip` | Erweiterung für einen eigenen OpenClaw-Server, nur für [Backups](BACKUP.md). Sie enthält nur Programmcode und gehört nicht aufs Handy |
| Source code (zip, tar.gz) | Quellcode dieser Version, legt GitHub von selbst dazu. Nur zum [Mitmachen](../CONTRIBUTING.md) |

## Zum ersten Mal

1. Öffne auf dem Handy die Seite dieses Repositorys und tippe auf **Releases**.
2. Tippe bei der neuesten Version unter „Assets“ auf `Muskel-Figur.apk`.
3. Öffne die geladene Datei. Android fragt einmal, ob dein Browser Apps installieren darf: Erlaube es und geh zurück.
4. Tippe auf **Installieren**. Warnt Play Protect vor einer unbekannten App, prüfe, dass die Datei wirklich aus diesem Repository stammt, und wähle „Trotzdem installieren“.
5. Öffne die App und erlaube Mitteilungen. Dann startest du dein Training auch vom Sperrbildschirm.

Blockiert dein Samsung die Installation, schalte unter **Einstellungen, Sicherheit und Datenschutz, Automatischer Blocker** die Sperre für die Installation aus und danach wieder ein.

## Aktualisieren

**Handy:** Beim ersten Start fragt die App, ob sie einmal am Tag bei GitHub nach einer neuen Version sehen darf. Gibt es eine, erscheint auf der ersten Seite eine Karte: antippen, herunterladen, Datei öffnen, **Aktualisieren**. Von Hand geht es über das Schloss oben rechts, dann **Über die App und Updates**.

**Uhr:** Die passende Uhr-App steckt in der Handy-App. Nach dem Update des Handys erscheint die Karte **Neue Version für die Uhr**. Öffne Muskel Figur auf der Uhr und tippe am Handy auf **Uhr aktualisieren**. Beim ersten Mal musst du auf der Uhr „Unbekannte Apps installieren“ für Muskel Figur erlauben. Klappt das nicht: [App für die Uhr](UHR.md#aktualisieren)

**Mit Obtainium:** Die freie App [Obtainium](https://github.com/ImranR98/Obtainium) holt Updates fürs Handy direkt aus GitHub. Tippe dort auf „App hinzufügen“ und füge die Adresse dieses Repositorys ein. Werden mehrere Dateien angeboten, nimm `Muskel-Figur.apk`.

Deine Daten bleiben bei jedem Update erhalten. **Deinstalliere die App nicht**, denn das löscht sie.

**„App nicht installiert“?** Dann ist die vorhandene App mit einem anderen Schlüssel signiert, zum Beispiel weil du sie selbst gebaut hast. Sichere zuerst Verlauf, Einnahme und Gewicht über „CSV teilen“, deinstalliere die alte App und installiere neu. Fotos gehen dabei verloren.

## Samsung Health verbinden (Android 14 oder neuer)

1. Öffne Samsung Health, Einstellungen, **Health Connect** und erlaube alle Daten.
2. Tippe in Muskel Figur auf **Fitness**, dann **Verbinden**, und erlaube alles, auch ältere Daten.

## Erinnerungen kommen nicht?

Öffne in der App **Einnahme**, den Stift, dann „Erinnerungen kommen nicht?“ und stelle den Akku auf „Nicht eingeschränkt“.

## Ab 2027: Apps von außerhalb des Play Store

Google will Android-Apps künftig nur noch einfach installieren lassen, wenn sich ihr Entwickler [registriert hat](https://developer.android.com/developer-verification). Danach kann die Installation von GitHub mehr Schritte oder einen PC brauchen. Hier steht dann, wie es geht.
