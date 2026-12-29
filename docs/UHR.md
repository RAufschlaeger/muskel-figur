# App für die Uhr

Für Uhren mit Wear OS 3 oder neuer, zum Beispiel Galaxy Watch4 bis Watch8. Die Uhr zeigt, was die App auf dem Handy sagt, und schickt zurück, was du tippst. Das Handy muss dabei sein, darf aber gesperrt in der Tasche stecken.

![Bereit, Satz, Pause und Abschluss auf der Uhr](bild-uhr.png)

## Was sie kann

- **Satz fertig:** speichert den Satz auf dem Handy und startet die Pause.
- **Zahlen ändern:** Tippe auf Wiederholungen oder kg, dann auf Minus und Plus. Drehen am Rand geht auch, beim Gewicht in Schritten von 0,5 kg.
- **Übung in Bewegung:** Die Figur macht die Übung vor. Bei eigenen Übungen ohne Zeichnung leuchten stattdessen die Muskeln.
- **Fortschritt:** Der Rand zeigt alle Sätze des Trainings, die Punkte unter dem Namen die Sätze der Übung.
- **Pause:** ein Ring mit Restzeit, darin die nächste Übung. Am Ende vibriert die Uhr. Der Knopf unten beendet die Pause früher.
- **Abschluss:** Dauer, Sätze, bewegtes Gewicht und die Muskeln, gefärbt nach Beanspruchung.
- **Start und Stopp** des Trainings. Ein neuer Bestwert erscheint auch auf der Uhr.

Die Übungen kommen aus dem Tagesplan, den du auf dem Handy übernimmst. Ohne Plan zeigt die Uhr die Übung, die du zuletzt am Handy eingetragen hast.

## Ohne App auf der Uhr

Endet eine Pause während des Trainings, schickt dein Handy die Mitteilung „Pause vorbei“ mit dem Knopf **Satz fertig** auch an die Uhr. Dafür muss Muskel Figur in der App Galaxy Wearable unter **Uhreinstellungen, Benachrichtigungen** erlaubt sein. Ist das Handy gerade in Benutzung, zeigen viele Uhren keine Mitteilungen.

## Installieren

Eine Uhr hat keinen Browser und keinen USB-Anschluss. Deshalb kommt die App beim ersten Mal über WLAN auf die Uhr, später dann vom Handy. Lade zuerst `Muskel-Figur-Uhr.apk` aus den **Releases** dieses Repositorys. Öffne die Datei nicht auf dem Handy.

Beide Apps müssen aus derselben Quelle stammen. Mit verschiedenen Schlüsseln signiert finden sie sich nicht.

### Uhr vorbereiten

1. Uhr und Handy oder PC müssen im selben WLAN sein, nicht im Gast-WLAN.
2. Auf der Uhr: **Einstellungen, Info zur Uhr, Softwareinformationen**. Tippe 5-mal auf **Softwareversion**. Jetzt gibt es in den Einstellungen die **Entwickleroptionen**.
3. Schalte dort **ADB-Debugging** und **Kabelloses Debugging** ein.

### Weg 1: mit dem PC

Am sichersten, und danach klappen Updates vom Handy ohne weitere Einstellung. In der PowerShell:

```powershell
winget install Google.PlatformTools
```

Öffne die PowerShell neu. Hast du das Repository auf dem PC, geh in den Ordner und starte den Helfer. Er fragt nach zwei Adressen und einem Code, beides steht auf der Uhr unter **Kabelloses Debugging**:

```powershell
python dev.py auf-die-uhr
```

Ohne Repository sind es diese Befehle, mit den Zahlen von deiner Uhr:

```powershell
cd $HOME\Downloads
adb pair 192.168.1.20:37123 123456
adb connect 192.168.1.20:41234
adb install -r Muskel-Figur-Uhr.apk
adb shell appops set de.muskelfigur.app REQUEST_INSTALL_PACKAGES allow
```

Adresse und Code für `pair` zeigt die Uhr nach **Neues Gerät koppeln**. Für `connect` gilt die Adresse eine Seite davor, mit einer **anderen** Zahl hinter dem Doppelpunkt. Der letzte Befehl erlaubt der App, neue Versionen von sich selbst zu installieren.

### Weg 2: nur mit dem Handy

Dafür gibt es im Play Store Apps anderer Anbieter, zum Beispiel **Wear Installer 2**. Sie gehört nicht zu diesem Projekt.

1. Schalte ein VPN am Handy kurz aus, auch Tailscale.
2. Gib in Wear Installer 2 die IP-Adresse von der Seite **Kabelloses Debugging** ein, ohne Doppelpunkt und Port.
3. Wähle in den drei Punkten **Pair with watch** und tippe auf der Uhr auf **Neues Gerät koppeln**. Gib in der App den Code, ein Leerzeichen und den Port ein.
4. Trage danach den Port von der Seite **Kabelloses Debugging** ein und wähle **Custom APK**, dann `Muskel-Figur-Uhr.apk`.

**Danach:** Schalte das Debugging auf der Uhr wieder aus und ein VPN wieder ein. Öffne **Muskel Figur** auf der Uhr. Die Verbindung zum Handy kommt von selbst.

## Aktualisieren

Ab Version 4.0 geht es vom Handy aus: erst die Handy-App aktualisieren, dann Muskel Figur auf der Uhr öffnen und am Handy auf **Uhr aktualisieren** tippen. Die Uhr fragt einmal, ob Muskel Figur Apps installieren darf. Öffne die App danach wieder.

Zeigt deine Uhr diese Einstellung nicht, hilft einmal der letzte Befehl aus Weg 1. Uhr-Apps vor 4.0 kennen diesen Weg noch nicht: Installiere sie einmal neu wie oben.

## Schnell öffnen

Lege die App auf die Home-Taste: auf der Uhr **Einstellungen, Tasten und Gesten**, dann zweimal drücken. Auf älteren Uhren steht das unter **Erweiterte Funktionen, Tasten anpassen**.

## Wenn etwas nicht klappt

| Meldung auf der Uhr | Ursache |
|---|---|
| Handy nicht verbunden | Bluetooth ist aus, oder das Handy ist zu weit weg |
| Keine Antwort | Auf Handy oder Uhr läuft eine Version vor 3.8, oder die Apps haben verschiedene Schlüssel |
| Google Play-Dienste antworten nicht | Uhr neu starten |
| „App nicht installiert“ beim Aktualisieren | Die Apps haben verschiedene Schlüssel. Lösche die App auf der Uhr und installiere sie neu, dort geht nichts verloren |
| Fehler: … | Bitte als Issue melden, mit dem ganzen Text |

Wann die Uhr zuletzt verbunden war, steht auf dem Handy hinter dem Schloss oben rechts unter **Galaxy Watch**.
