# Notes for Claude Code

Android app without Gradle and without libraries: one page in a WebView (`page.html` and the `*.part.js`, put together by `make.py`), plus a little Java in `src/`. Docs, comments and commits in English, short sentences, no em dashes.

- **Two languages:** Texts of the app are German in the code (short sentences, informal "du") and English in `lang/en.json`. Every new text needs an entry there, otherwise `make.py` stops. `python lang.py` names what is missing. In Java always `Lang.t("…")`. Numbers, dates and CSV go through `DOT`, `LOC`, `CELL`, `dateOf()`, `num()` and `Lang.comma()`. Names of groups and activities are keys in the data and stay German: show them with `shown()`, compare with `LIFT`, `EVERY`. Texts only for the AI are between `//<de` and `//de>`. The language follows the phone unless one is chosen in the settings (`Lang.java`).
- Never put personal or health data, keys, tokens or real addresses into the repository. Test data is invented (`test/personal.js`). `python dev.py check` before every commit.
- No libraries, icons or texts of others without asking. New ones go into `THIRD_PARTY.md`.
- Everything the page shows that does not come from the code goes through `esc()`.
- The bridge to the phone is `Phone` (class `Bridge` in `MainActivity.java`). Rebuild new methods in `test/phone.js` as well.
- `uhr/` is the app for the watch: no data of its own, drawn in `Face.java`, the body in `Body.java` (`make.py` makes the shapes from `data.part.js`), the moving exercise in `Moves.java` (poses from `watch.part.js`, all poses of one exercise need the same number of shapes). What it shows comes from `Peer.state()` of the phone. `Wear.java` and `WearIn.java` are in both apps. Only add new fields, because the watch is updated less often. The watch APK is `assets/uhr.apk` in the phone app and goes to the watch in one message (`Peer.update`, `Fresh.java`), so 95 KB at most.
- Stored data has to survive updates: do not rename keys and shapes in the SharedPreferences.
- **Do not become a medical device:** The app does not evaluate what somebody takes (interactions, amounts, contraindications) and makes no diagnoses. It only compares rules that somebody wrote into their own file. Notes on food supplements are the same for everybody and have a source in `docs/SOURCES.md`.
- Everything that sends data is off at first: chat (`chatOn()`), backup, looking for updates. New interfaces: `docs/INTERFACES.md`.
- New files start with `SPDX-FileCopyrightText: 2026 Robert Aufschläger` and `SPDX-License-Identifier: MIT`.
- Check: `python lang.py`, `python test/logic.py`, `python test/ui.py`. Look: `python dev.py preview`. New version: `python dev.py version X.Y "Text"`, only when asked.
- minSdk 29, targetSdk 34, Java 8 syntax.
