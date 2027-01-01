# Develop and publish, on Windows

This page is for you if the repository is yours, or your own fork. If you want to contribute to this project, read [CONTRIBUTING.md](../CONTRIBUTING.md).

Later it is the same every time: change a file, look at it in the preview, one command, update on the phone. You do not need Android Studio, GitHub builds the APK.

## Set up once

1. Open PowerShell and install the tools:

```powershell
winget install Git.Git
winget install GitHub.cli
winget install Python.Python.3.12
```

2. Close PowerShell, open it again and sign in to GitHub:

```powershell
gh auth login -s workflow
```

Choose GitHub.com, HTTPS and signing in with the browser.

3. Go to the unpacked folder and install the one Python package:

```powershell
cd $HOME\Documents\muskel-figur
pip install -r requirements.txt
```

4. Put your key `signing-key.pem` into this folder. If you have none yet, create it with `python dev.py key`. **Keep a copy in a safe place**, for example in a password manager. Without it nobody can build an update for the installed app any more.

5. Check what will be public, then publish:

```powershell
python dev.py check
python dev.py publish muskel-figur
```

The second command creates a **public** repository, stores the key as an encrypted GitHub secret and uploads everything. It uses your anonymous GitHub address as the sender, not your email. After a few minutes both APKs are under **Releases**.

6. Install `Muskel-Figur.apk` once from the releases on your phone, over the app you have. Only this version knows your repository and finds updates.

**Publish a fork under a name of its own?** Create a key of your own. Give the app its own name in `res/values/values.xml` and its own id instead of `de.muskelfigur.app`, otherwise it replaces the original one. The license text with the copyright stays.

## Build a new feature

1. Get the latest state: `git pull`
2. Start the preview: `python dev.py preview`. The browser shows the app with invented data. Press F12 and then the device icon for phone size. `http://127.0.0.1:8000` is German, `http://127.0.0.1:8000/?en` is English.
3. Change the code, for example in Visual Studio Code or with Claude Code, and press F5 in the browser.
4. New texts need both languages: `python lang.py` names what is missing in `lang/en.json`.
5. Publish the new version:

```powershell
python dev.py version 5.0 "New back exercises"
```

This raises the version number, commits, tags and uploads. GitHub builds and signs both APKs.

6. On the phone: the lock at the top right, **About the app and updates, Look for updates now**, then tap the card. After that **Update watch**, if the card for it appears.

Only save, without a new version:

```powershell
python dev.py check
git add -A
git commit -m "What you changed"
git push
```

Camera, microphone, notifications, Health Connect, watch and the real chat only work on the devices, not in the preview.

The German names of the commands from before version 4.8 (`vorschau`, `pruefen`, `bauen`, …) still work.

## Accept a contribution

1. Open the pull request and read everything under **Files changed**. Look for private data, content of others and new connections to the internet.
2. Wait for the green check marks. For new contributors you start the check yourself with **Approve and run**.
3. **Squash and merge**. Then `git pull` on the PC and publish a new version.

## What is where?

| File | Content |
|---|---|
| `page.html` | Look, pages Training, Exercises, History |
| `exercises.part.js`, `anim.part.js` | Exercises, drawings and guides |
| `plan.part.js`, `day.part.js` | What is rested, the suggestion of the day with its length, progression |
| `ai.part.js` | Suggestion from your own AI: question, check of the answer, display |
| `look.part.js` | Having photos assessed, saving to the gallery and sharing |
| `keep.part.js` | Saving the workout picture and sending it to the agent |
| `load.part.js` | Starting weights from age, body weight and related exercises |
| `health.part.js`, `tips.part.js` | Intake, weight, when to take something |
| `fit.part.js` | Watch values, trends, activities and the page of one workout (`Run.java` works out the kilometers) |
| `chat.part.js`, `picture.part.js`, `photo.part.js` | Chat, pictures in answers, own photos, sharing with the agent |
| `posture.part.js` | Posture in daily life: tips, habits and reminders (`Nudge.java` rings them) |
| `backup.part.js`, `openclaw-backup/` | Backup: page in the app and extension for the server |
| `rest.part.js`, `coach.part.js` | Rest between sets and guided workout |
| `best.part.js`, `week.part.js` | Records and weekly review |
| `camera.part.js`, `entry.part.js` | Camera with outline and voice, logging by chat |
| `teach.part.js` | Own exercises, also those suggested by the AI, with guides |
| `voice.part.js`, with `Listen.java`, `Speak.java` | Talking instead of typing, reading answers aloud |
| `lang/en.json`, `lang.py`, with `Lang.java` | English |
| `win.part.js` | Wins, weekly goal, nudges (their notifications: `Cheer.java`) |
| `watch.part.js` | Drawings of the exercises for the watch |
| `uhr/`, with `Peer.java`, `Wear.java`, `WearIn.java` in `src/` | App for the watch, the connection to it and its update (`Fresh.java`) |
| `about.part.js` | Version, updates, privacy and legal |
| `src/` | Android part in Java |

## If something does not work

- **Red run under "Actions":** open it and read the last message. If `SIGNING_KEY` is missing, create the secret under **Settings, Secrets and variables, Actions**. The value is the key in Base64. PowerShell copies it to the clipboard:
  `[Convert]::ToBase64String([IO.File]::ReadAllBytes("signing-key.pem")) | Set-Clipboard`
- **"Stopped, nothing uploaded":** the check found a private file. Move it out of the folder.
- **"App not installed" on the phone:** the APK is signed with another key than the installed app.
