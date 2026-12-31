# App for the watch

For watches with Wear OS 3 or later, for example Galaxy Watch4 to Watch8. The watch shows what the app on the phone says and sends back what you tap. The phone has to be nearby, but may stay locked in your pocket.

![Ready, set, rest and summary on the watch](screen-watch.png)

## What it does

- **Set done:** saves the set on the phone and starts the rest.
- **Change numbers:** tap reps or kg, then minus and plus. Turning the bezel works too, for weight in steps of 0.5 kg.
- **The exercise in motion:** the figure shows how to do it. For your own exercises without a drawing the muscles light up instead.
- **Progress:** the rim shows all sets of the workout, the dots below the name those of the exercise.
- **Rest:** a ring with the time left and the next exercise inside. The watch vibrates at the end. The button at the bottom ends the rest early.
- **Summary:** length, sets, weight moved, and the muscles colored by load.
- **Start and stop** the workout. A new record shows on the watch as well.

The exercises come from the plan of the day that you accept on the phone. Without a plan the watch shows the exercise you logged last on the phone.

## Without the app on the watch

When a rest ends during a workout, your phone also sends the notification "Rest is over" with the button **Set done** to the watch. For this, Muskel Figur has to be allowed in the Galaxy Wearable app under **Watch settings, Notifications**. Many watches show no notifications while the phone is in use.

## Install

A watch has no browser and no USB port. So the app gets there over Wi-Fi the first time, and later from the phone. First download `Muskel-Figur-Uhr.apk` from the **Releases** of this repository. Do not open the file on the phone.

Both apps have to come from the same source. Signed with different keys, they do not find each other.

### Prepare the watch

1. Watch and phone or PC have to be in the same Wi-Fi, not in a guest network.
2. On the watch: **Settings, About watch, Software information**. Tap **Software version** 5 times. Now the settings have **Developer options**.
3. There, turn on **ADB debugging** and **Wireless debugging**.

### Way 1: with the PC

The most reliable one, and later updates from the phone then work without any further setting. In PowerShell:

```powershell
winget install Google.PlatformTools
```

Open PowerShell again. If you have the repository on your PC, go to its folder and start the helper. It asks for two addresses and a code, all shown on the watch under **Wireless debugging**:

```powershell
python dev.py to-watch
```

Without the repository these are the commands, with the numbers of your watch:

```powershell
cd $HOME\Downloads
adb pair 192.168.1.20:37123 123456
adb connect 192.168.1.20:41234
adb install -r Muskel-Figur-Uhr.apk
adb shell appops set de.muskelfigur.app REQUEST_INSTALL_PACKAGES allow
```

The watch shows address and code for `pair` after **Pair new device**. `connect` needs the address one page before, with a **different** number after the colon. The last command allows the app to install new versions of itself.

### Way 2: with the phone only

There are apps by other developers in the Play Store for this, for example **Wear Installer 2**. It is not part of this project.

1. Turn off any VPN on the phone for a moment, Tailscale too.
2. In Wear Installer 2 enter the IP address from the page **Wireless debugging**, without colon and port.
3. Choose **Pair with watch** in the three dots and tap **Pair new device** on the watch. In the app enter the code, a space and the port.
4. Then enter the port from the page **Wireless debugging** and choose **Custom APK**, then `Muskel-Figur-Uhr.apk`.

**Afterwards:** turn debugging on the watch off again and a VPN back on. Open **Muskel Figur** on the watch. It connects to the phone by itself.

## Update

Since version 4.0 this works from the phone: update the phone app first, then open Muskel Figur on the watch and tap **Update watch** on the phone. The watch asks once whether Muskel Figur may install apps. Open the app again afterwards.

If your watch does not show this setting, the last command of way 1 helps, once. Watch apps before 4.0 do not know this way yet: install them anew once, as above.

## Open it fast

Put the app on the Home button: on the watch **Settings, Buttons and gestures**, then double press. On older watches this is under **Advanced features, Customize buttons**.

## If something does not work

| Message on the watch | Cause |
|---|---|
| Phone not connected | Bluetooth is off, or the phone is too far away |
| No answer | Phone or watch runs a version before 3.8, or the apps have different keys |
| Google Play services do not answer | Restart the watch |
| "App not installed" when updating | The apps have different keys. Delete the app on the watch and install it anew, nothing is lost there |
| Error: … | Please report it as an issue, with the whole text |

The phone shows when the watch was last connected: behind the lock at the top right, under **Galaxy Watch**.
