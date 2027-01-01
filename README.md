# Muskel Figur

Strength training on Android, with controls on your wrist. No account, no ads, no server of its own. In English and German.

| Guided workout | Records | Weekly review | Chat, optional |
|---|---|---|---|
| ![Guided workout](docs/screen-training.png) | ![Records](docs/screen-records.png) | ![Weekly review](docs/screen-week.png) | ![Chat](docs/screen-chat.png) |

![Ready, set, rest and summary on the watch](docs/screen-watch.png)

*All values in the pictures are invented.*

## What it does

- **Training:** start from the lock screen, exercise by exercise with sets and rests, animated guides, your own exercises. Your AI can suggest new ones in the chat, with a guide
- **Suggestions:** a whole workout for rested muscles, from the warm-up on the floor to the stretch, for 45 to 100 minutes and with suitable weights. If you like, your own AI puts it together
- **Overview:** records, weekly goal, weekly review, trends, and after every workout a picture with the muscles used
- **Watch:** save sets and rest on your wrist
- **Fitness:** steps, sleep, pulse, weight and activities from Health Connect, with each kilometer and the pulse curve of a run
- **Daily life:** posture tips with reminders (get up, look into the distance, walk, stretch), posture photos, reminders for food supplements and tablets, by weekday or every few days
- **Optional:** chat with your own AI, typed or spoken, backup on your own server
- **Languages:** German and English, on phone and watch. The app follows the language of your phone, or you choose one in the settings

## What you need

Developed for the **Galaxy S24 Ultra** and the **Galaxy Watch 8**. Other devices from these versions on should work but are not tested:

| Part | Requirement |
|---|---|
| App on the phone | Android 10 or later |
| Watch data | Android 14 or later and Health Connect, filled for example by Samsung Health |
| App on the watch | Wear OS 3 or later, connected to the phone |
| Chat and backup | your own [OpenClaw](https://github.com/openclaw/openclaw) server, reachable through Tailscale |

**The app only works with these interfaces at the moment.** Apple, Garmin, Fitbit and cloud services such as ChatGPT are not connected. All about it and how to add a new one: [Interfaces](docs/INTERFACES.md)

## Install and update

1. **Phone:** open **Releases** here, download `Muskel-Figur.apk`, open the file and allow the installation.
2. **Watch:** the first time, the watch app gets to the watch over Wi-Fi. [Step by step](docs/WATCH.md)

**Updates:** At the first start the app asks whether it may look at GitHub once a day. If there is something new, it shows a card to tap. The matching watch app is part of the phone app: tap **Update watch** afterwards.

In detail, also with Obtainium and a list of all files: [Install and update](docs/INSTALL.md)

## Chat, only if you want

The chat is **off** at first. Without it only the page "Chat" is missing, everything else stays the same, and nothing goes to an AI. Turn it on behind the lock at the top right. It connects you to your own OpenClaw agent, for example a health agent `openclaw/health`: [Guide](docs/OPENCLAW.md)

## Contribute

You do not need Android Studio: Python and a browser are enough for the preview, GitHub builds the APK.

- [Contributing: from cloning to the pull request](CONTRIBUTING.md)
- [Publish yourself, for example your own fork](docs/DEVELOP.md)
- [Build the APK on your own computer](docs/BUILD.md)
- [Report a vulnerability](SECURITY.md)

## Privacy and legal

- Your data stays on your phone: [Privacy](docs/PRIVACY.md)
- The app is **not a medical device**. It checks no interactions, makes no diagnoses and replaces neither doctor nor pharmacy: [Legal](docs/LEGAL.md)

## License

© 2026 Robert Aufschläger. [MIT license](LICENSE): you may use, change and pass on the code as long as this notice and the license text stay with it. There is no code of others in the app. Tools, sources and trademarks: [THIRD_PARTY.md](THIRD_PARTY.md)
