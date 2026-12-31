# Install and update

## Which file do I need?

Every version under **Releases** has these files:

| File | What for |
|---|---|
| `Muskel-Figur.apk` | App for the phone. For almost everybody the only one needed |
| `Muskel-Figur-Uhr.apk` | App for the watch, only the first time: [App for the watch](WATCH.md#install) |
| `muskel-figur-backup.zip` | Extension for your own OpenClaw server, only for [backups](BACKUP.md). It contains code only and does not belong on the phone |
| Source code (zip, tar.gz) | Source code of this version, added by GitHub. Only for [contributing](../CONTRIBUTING.md) |

## The first time

1. Open the page of this repository on your phone and tap **Releases**.
2. Under "Assets" of the latest version, tap `Muskel-Figur.apk`.
3. Open the downloaded file. Android asks once whether your browser may install apps: allow it and go back.
4. Tap **Install**. If Play Protect warns about an unknown app, check that the file really comes from this repository and choose "Install anyway".
5. Open the app and allow notifications. Then you can also start your workout from the lock screen.

If your Samsung blocks the installation, turn off the block under **Settings, Security and privacy, Auto Blocker**, and turn it on again afterwards.

## Language

The app speaks German or English. It follows the language of your phone: German where the phone speaks German, English everywhere else. To choose one yourself: the lock at the top right, then **Language**. The watch follows the phone.

## Update

**Phone:** At the first start the app asks whether it may look for a new version on GitHub once a day. If there is one, a card appears on the first page: tap, download, open the file, **Update**. By hand: the lock at the top right, then **About the app and updates**.

**Watch:** The matching watch app is part of the phone app. After the phone update the card **New version for the watch** appears. Open Muskel Figur on the watch and tap **Update watch** on the phone. The first time you have to allow "Install unknown apps" for Muskel Figur on the watch. If that does not work: [App for the watch](WATCH.md#update)

**With Obtainium:** The free app [Obtainium](https://github.com/ImranR98/Obtainium) gets updates for the phone straight from GitHub. Tap "Add app" there and paste the address of this repository. If it offers several files, take `Muskel-Figur.apk`.

Your data stays with every update. **Do not uninstall the app**, because that deletes it.

**"App not installed"?** Then the app you have is signed with another key, for example because you built it yourself. First save history, intake and weight with "Share CSV", uninstall the old app and install the new one. Photos are lost this way.

## Connect Samsung Health (Android 14 or later)

1. Open Samsung Health, Settings, **Health Connect** and allow all data.
2. In Muskel Figur tap **Fitness**, then **Connect**, and allow everything, including past data.

## Reminders do not show up?

In the app open **Intake**, the pencil, then "Reminders do not show up?" and set the battery to "Unrestricted".

## From 2027: apps from outside the Play Store

Google plans to let Android apps be installed easily only if their developer [has registered](https://developer.android.com/developer-verification). After that, installing from GitHub may take more steps or a PC. This page will then say how.
