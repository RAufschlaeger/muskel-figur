# Privacy

As of December 2026, from version 4.8

**In short:** Everything stays on your phone. There is no account, no server of this project, no advertising and no statistics. The developer gets no data from you, not even crash reports.

*The app shows the main points in German and English under **About the app and updates, Privacy and legal**.*

## What the app stores

| What | Where |
|---|---|
| Workouts, intake, weight, age for the starting weights, imported data, values from Health Connect | Storage of the app. Android may include it in your own device backup |
| Photos | Storage of the app, not in the device backup. Location and camera data are removed. They only get into the gallery if you save or share them there |
| Workout pictures, automatically after every workout | Gallery of the phone, folder "Muskel Figur". If you back up your gallery to a cloud, they end up there too. Turn off: the lock at the top right, **Save workout picture** |
| Pictures of your agent | Cache of the app, not in the device backup. "New" in the chat deletes them |
| Chat and access key | Storage of the app, not in the device backup. The key is encrypted with the Android Keystore |

This includes health data. That is why everything that sends it is **off** at first.

## When something goes online

| What for | Where to | What |
|---|---|---|
| Updates, if you allow it or look yourself | GitHub (Microsoft, USA) | your IP address and the request for the latest version, no data from the app |
| Chat, if you turn it on | the server you enter | your messages and the data you share for it |
| Sharing entries, part of the chat, can be turned off on its own | the same server, OpenClaw only | the current state of the shared data after new entries, after a workout also its summary and picture |
| Having photos assessed, part of the chat | the same server | the photos of a day and those from last time to compare, only when you tap. With the switch **Assess new photos automatically** also after each photo, off at first |
| Workout suggestion from your AI, part of the chat, can be turned off on its own | the same server | your last workouts with notes, the last sets of each exercise, how long muscles have rested. On with OpenClaw as soon as you have connected the chat and shared **Workouts and history**, with other servers only by the switch |
| Talking instead of typing, part of the chat | the speech service of your phone, usually by Google or Samsung. Only if your phone cannot recognize speech itself, and only after you agree | the sound while the microphone listens. The app does not store it. Your AI only gets the recognized text |
| Backup, if you turn it on | your OpenClaw server | everything from the app except keys and passwords. Without a backup password, whoever has administrator rights there can read it |

If you download the app or write an issue, the privacy statement of GitHub applies. Issues are public: do not write about your health there.

## Permissions

- **Health Connect:** read only, and only what you allow there. For workouts of the last 60 days this includes pulse, pace, steps and climb over time. The app does not read the route. You can take it back in the settings of Health Connect at any time. If you share **Workouts and history** in the chat, your AI gets these details too.
- **Camera:** only on the page for posture photos and for photos you take yourself. The phone itself checks light and tilt, the text-to-speech of your phone reads the instructions.
- **Microphone:** only in the chat and only after you tap the microphone. You are asked only then. The app records nothing: it only gets the text from the phone. The text-to-speech of your phone reads answers to spoken questions aloud, which you can turn off at the top of the chat.
- **Notifications and exact alarms:** for workout, rest and reminders. Names of remedies only show on the lock screen if you turn that on.
- **Install apps** (watch app only): only for new versions of this app that your phone sends.

## Watch

The app on the watch shows what the phone sends and stores nothing permanently except the language. Both talk through the Google Play services on your devices. They exchange exercise, set, rest, workout time and new versions of the watch app.

## Delete and take along

- You delete single entries in the app. Uninstalling deletes everything on the phone.
- You delete backups in the app under **Backup on your server**, and what you shared at your agent.
- History, intake and weight are available as CSV.

## Who is responsible

You are responsible for the data on your phone and your server yourself, because nobody else has access to it. If you pass the app on to others or run the server for others, check which duties you then have.

Questions about the app: an issue in this repository.
