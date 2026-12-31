# Contributing

Great that you want to help. Issues and pull requests are welcome in English or German.

## Ideas and bugs

Open an **issue**. For bugs a screenshot helps. **Black out everything that says something about you and your health first**, because issues are public. For larger new features please open an issue first, then write the code.

Vulnerabilities do not belong in an issue: [SECURITY.md](SECURITY.md)

## Set up

You need Git and Python 3.10 or later. On Windows in PowerShell:

```powershell
winget install Git.Git
winget install Python.Python.3.12
```

On macOS and Linux take the packages of your system and write `python3` instead of `python`.

1. Tap **Fork** at the top of this page.
2. Get your fork onto your computer, with your name instead of `YOUR-NAME`:

```sh
git clone https://github.com/YOUR-NAME/muskel-figur
cd muskel-figur
pip install -r requirements.txt
git switch -c my-idea
```

3. Start the preview:

```sh
python dev.py preview
```

The browser shows the app with invented data. F12 and the device icon switch to phone size. Press F5 after every change. The address with `/?en` at the end shows the English page. The data of the preview is only in this browser.

## Texts: German in the code, English in a table

The app speaks both languages, and the German text is the key. In the code there is only German. `make.py` makes a second page from it with `lang/en.json` and stops if a text is missing. In Java, texts are in `Lang.t("…")`. What the code puts in is `{0}`, `{1}` and so on in the table: `"Satz {0} von {1}": "Set {0} of {1}"`. If a word needs different English in one file, put the file in front: `"page:Training"`. Texts only for the AI stay German, between `//<de` and `//de>`.

You do not speak German? Write the text as well as a translator does, and say so in the pull request. `python lang.py` names every text that has no English yet.

## Example: a new exercise

1. **Enter it** in `exercises.part.js`, in the right group: id, name, note, kind, muscles.

```js
["klimmzug", "Klimmzüge", "Neutraler Griff", "r", ["lat", "bizeps"]]
```

   The kind is `w` (reps and kg), `r` (reps), `s` (seconds), `h` (seconds and kg) or `m` (minutes). The first muscle is the main one. The ids of the muscles are in `data.part.js`. If one side is trained first and then the other, the id of the exercise also belongs in `SIDED`.

2. **Draw it** in `anim.part.js` under `DRAW`: start and end position as angles. Copy a similar exercise and change it. The top of the file says what the letters mean.
3. **Explain it** in the same file under `HOW`: three steps and one sentence on what to keep in mind. In your own words, not copied.
4. For exercises with weight: a starting value in `load.part.js`, carefully estimated.
5. Big exercises for several muscles, warm-ups and stretches: into the lists at the top of `day.part.js`. Everything else gets into the suggestions by itself.
6. The English texts: `python lang.py` names them, enter them in `lang/en.json`.
7. Look at it: **Exercises**, your exercise, **How to do it**. The watch gets the drawing by itself.

## Example: a new feature

New pages are functions that return HTML. Buttons carry `data-do="name"`, and an action has this name. A small file such as `about.part.js` shows it best. The table in [docs/DEVELOP.md](docs/DEVELOP.md#what-is-where) shows what is where.

If the feature needs Android, it gets a method in the class `Bridge` (`MainActivity.java`) and the same method as a stand-in in `test/phone.js`. New services and devices: [docs/INTERFACES.md](docs/INTERFACES.md)

It works with Claude Code too: `CLAUDE.md` holds the rules of the project.

## Check

```sh
python lang.py                                         # is any English missing?
python dev.py check                                    # no private files?
pip install -r requirements-dev.txt
playwright install chromium
python test/ui.py                                      # the pages, a few minutes, ends with "errors []"
python test/logic.py                                   # only if you change Java, needs a JDK, 17 or later
```

Camera, microphone, notifications, Health Connect and the watch only work on real devices. Say in the pull request what you tried there and what not.

## Pull request

```sh
git add -A
git commit -m "New exercise: pull-ups"
git push -u origin my-idea
```

Then open your fork on GitHub and tap **Compare & pull request**. GitHub builds the app as a test. An APK to install only comes with the next version, because only the project key makes it an update.

## Rules

- **No personal data.** No real training, health or access data, also not in tests, pictures and commits. Your commit contains name and email address: under **Settings, Emails** GitHub gives you an anonymous one.
- **Nothing medical.** The app does not evaluate what somebody takes or whether somebody is ill: no interactions, dosages, diagnoses or warnings about diseases. That would make it a medical device, and this project cannot provide for that.
- **Nothing goes online unasked.** Everything that sends data is off at first and explains itself before it is turned on.
- **Only your own or freely licensed content.** No copied texts, pictures, icons or libraries without asking first. New ones go into `THIRD_PARTY.md`.
- **Claims with a source.** Facts about food or training get a reference in `docs/SOURCES.md`.
- **Simple language.** Short sentences, in German (informal "du") and English. Docs, commits and comments in English.
- **Old data survives.** Do not rename stored names and shapes.

## License of your contributions

With your pull request you put your contribution under the [MIT license](LICENSE) of this project and confirm that you may do so. You remain the author of your contribution, your name is in the version history. Help from an AI is fine: say so and check the result yourself.
