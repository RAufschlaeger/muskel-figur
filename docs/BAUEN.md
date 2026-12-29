# APK selbst bauen

Meist unnötig: GitHub baut jede Version für dich ([Anleitung](ENTWICKELN-WINDOWS.md)). Zum Bauen auf dem eigenen Rechner brauchst du:

- Python 3.10 oder neuer und `pip install -r requirements.txt`
- ein JDK ab Version 17
- das Android SDK mit Plattform 34 und build-tools 34 oder neuer

Android Studio bringt SDK und JDK mit: unter **Tools, SDK Manager** Android 14 (API 34) und die Build-Tools auswählen. Ohne Android Studio reichen die [Command line tools](https://developer.android.com/studio#command-line-tools-only):

```sh
sdkmanager "platforms;android-34" "build-tools;34.0.0"
```

Dann den Ordner nennen und bauen. Windows, PowerShell:

```powershell
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
python dev.py bauen
```

macOS oder Linux:

```sh
export ANDROID_HOME=~/Android/Sdk
python3 dev.py bauen
```

Es entstehen `Muskel-Figur.apk` für das Handy und `Muskel-Figur-Uhr.apk` für die Uhr. Beide brauchen denselben Schlüssel, sonst reden sie nicht miteinander.

Gibt es noch keinen `signing-key.pem`, entsteht einer. **Sichere ihn gut und veröffentliche ihn nie.** Nur damit signierte Versionen installiert Android als Update.

## Tests

```sh
python test/logic.py                      # Logik, braucht nur das JDK
pip install -r requirements-dev.txt && playwright install chromium
python test/ui.py                         # Oberfläche, einige Minuten
```
