# Backup auf deinem OpenClaw-Server

> **Freiwillig.** Du brauchst das nur mit einem eigenen OpenClaw-Server. Ohne Backup läuft die App genauso.

Die App sichert auf Wunsch alles, was sie speichert: Training, Einnahme, Gewicht, Uhr-Werte, Haltung, Fotos, importierte Daten und Chat. Nicht dabei sind Token und Passwörter. Sie nutzt dieselbe Adresse und dasselbe Token wie der Chat. Dafür braucht der Server einmal eine kleine Erweiterung.

## Einrichten

1. Lade `muskel-figur-backup.zip` aus den **Releases** oder nimm den Ordner `openclaw-backup`. Lies `index.js`, es sind unter 100 Zeilen.
2. Installiere sie auf dem Rechner mit OpenClaw:

```sh
unzip muskel-figur-backup.zip -d muskel-figur-backup
openclaw plugins install ./muskel-figur-backup --force --accept-capabilities
openclaw gateway restart
```

`--force` bestätigt, dass du der Quelle vertraust, `--accept-capabilities` die Rechte der Erweiterung. Nutzt du `plugins.allow`, ergänze dort `muskel-figur-backup`.

3. In der App: Schloss oben rechts, **Backup auf deinem Server**, einschalten. Ein Passwort ist freiwillig. Vergisst du es, sind die Backups verloren.

## Wann gesichert wird

Kurz nach jedem Verlassen der App und zweimal am Tag, sobald der Server erreichbar ist. Hat sich nichts geändert, wird nichts übertragen. Klappt es 3 Tage nicht, zeigt die App eine Warnung.

Aufbewahrt werden die letzten 30 Tage und je Monat der letzte Stand, im Ordner `~/.openclaw/muskel-figur-backup`. In der App gelöschte Fotos verschwinden auch dort.

## Neues Handy

App installieren, Chat einschalten, den Agenten verbinden, Backup einschalten. Liegt schon ein Backup auf dem Server, überschreibt die App es nicht, sondern fragt. Tippe auf den gewünschten Stand und dann auf **Ersetzen**. Das lässt sich einmal rückgängig machen.

Das Backup liegt auf **einem** Rechner. Fällt er aus, während auch das Handy verloren ist, ist alles weg. Nimm den Ordner in die Sicherung des Rechners auf.

## Grenzen

Geprüft mit OpenClaw 2026.12.22. Die Schnittstelle für Erweiterungen gilt dort als experimentell. Wer das Gateway-Token hat, kann die Backups abrufen und löschen.
