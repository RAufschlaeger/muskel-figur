# Build the APK yourself

Usually not needed: GitHub builds every version for you ([guide](DEVELOP.md)). To build on your own computer you need:

- Python 3.10 or later and `pip install -r requirements.txt`
- a JDK, version 17 or later
- the Android SDK with platform 34 and build-tools 34 or later

Android Studio brings SDK and JDK: choose Android 14 (API 34) and the build tools under **Tools, SDK Manager**. Without Android Studio the [command line tools](https://developer.android.com/studio#command-line-tools-only) are enough:

```sh
sdkmanager "platforms;android-34" "build-tools;34.0.0"
```

Then name the folder and build. Windows, PowerShell:

```powershell
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
python dev.py build
```

macOS or Linux:

```sh
export ANDROID_HOME=~/Android/Sdk
python3 dev.py build
```

This makes `Muskel-Figur.apk` for the phone and `Muskel-Figur-Uhr.apk` for the watch. Both need the same key, otherwise they do not talk to each other.

If there is no `signing-key.pem` yet, one is created. **Keep it safe and never publish it.** Android only installs versions signed with it as an update.

## Tests

```sh
python test/logic.py                      # logic, needs only the JDK
pip install -r requirements-dev.txt && playwright install chromium
python test/ui.py                         # the pages, a few minutes
```
