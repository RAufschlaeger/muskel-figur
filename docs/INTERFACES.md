# Interfaces

Workouts, exercises, suggestions, records and reminders run entirely on the phone. Everything in this table is optional or can be turned off. **There are no other interfaces at the moment.**

| What for | Interface | At first | Code |
|---|---|---|---|
| Steps, sleep, pulse, activities with pace and climb, weight | **Health Connect**, read only. The values come from the app of your watch, for example Samsung Health | off | `Health.java`, `Run.java`, `fit.part.js` |
| App on the watch | **Wear OS** through the Data Layer of Google Play services | only with the watch app installed | `Wear.java`, `WearIn.java`, `Peer.java`, `uhr/` |
| Chat, discussing photos, sharing entries | **OpenClaw** gateway through `/v1/chat/completions`, for example with the agent `openclaw/health` | off | `Chat.java`, `chat.part.js`, `entry.part.js` |
| Talking and reading aloud | **Speech recognition and text-to-speech of Android**. From Android 12 on the phone itself where it can, otherwise through its speech service after you agree | at the tap of a button | `Listen.java`, `Speak.java`, `voice.part.js` |
| New exercises from the AI | like the chat, answer as a block `uebung` with JSON ([format](OPENCLAW.md#new-exercises)) | at the tap of a button | `teach.part.js` |
| Workout suggestion from the AI | like the chat, answer as a block `plan` with JSON ([format](OPENCLAW.md#7-workout-suggestion-from-the-agent)) | off until the chat is connected | `ai.part.js`, `errandGo()` in `Chat.java` |
| Having photos assessed | like the chat, up to 6 pictures as `image_url`. If the AI cannot be reached, the request waits | at the tap of a button | `look.part.js`, `errandGo()` in `Chat.java` |
| Workout picture to the agent | **OpenClaw**, the same interface, picture as `image_url` | off until the chat is connected | `keep.part.js`, `errandGo()` in `Chat.java` |
| Chat without OpenClaw | your own server with an **OpenAI-compatible** interface, for example Ollama | off | as above |
| Backup | **OpenClaw** with the extension from `openclaw-backup/` | off | `Backup.java`, `backup.part.js` |
| New versions | **GitHub Releases** of this repository | the app asks | `Updates.java`, `about.part.js` |
| Workout picture | gallery of the phone | on, can be turned off | `keep()` in `MainActivity.java` |
| Saving and sharing photos | gallery of the phone | at the tap of a button | `out()` in `Photos.java` |
| Tables | **CSV**, through "Share" | at the tap of a button | `csv()` in `page.html` |
| Past values | your own **JSON file** | at the tap of a button | `Personal.java`, [format](OWN-DATA.md) |

## Not included

- **Watches and rings without Wear OS**, for example Apple Watch, Garmin, Fitbit or older Galaxy Watches with Tizen. If their app writes to Health Connect, the values still show under **Fitness**. Saving sets on the wrist does not work.
- **iPhone**
- **Cloud services** such as ChatGPT, Gemini or Claude. Health data would have to go to other companies.
- **Other fitness apps** such as Strava. The app shows what they write to Health Connect.

## Build a new interface

1. **Open an issue.** Describe which service, which data in which direction, and under which terms it may be used.
2. **Android side:** a class of its own in `src/de/muskelfigur/app/`, modeled on `Health.java` (reading) or `Chat.java` (sending). Store credentials only through `Crypt.java`, check addresses with `Link.base()`.
3. **Bridge:** methods in the class `Bridge` in `MainActivity.java`, and the same ones as a stand-in in `test/phone.js`.
4. **Page:** a file of its own `name.part.js`, listed in `PARTS` in `make.py`. Off at first, with one sentence saying which data goes where.
5. **Tests** in `test/ui.py`, also for "off means nothing is sent".
6. **Docs:** a line in this table and in [PRIVACY.md](PRIVACY.md).

Other AI services with an OpenAI-compatible interface usually need no new code: they work under **Chat, Another server**.
