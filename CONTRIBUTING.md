# Mitmachen

Schön, dass du helfen willst. *English is fine for issues and pull requests. The app speaks German and English: texts are written in German in the code, `lang/en.json` holds the English ones.*

## Ideen und Fehler

Öffne ein **Issue**. Bei Fehlern hilft ein Screenshot. **Schwärze vorher alles, was über dich und deine Gesundheit etwas verrät**, denn Issues sind öffentlich. Für größere neue Funktionen bitte erst ein Issue, dann der Code.

Sicherheitslücken gehören nicht in ein Issue: [SECURITY.md](SECURITY.md)

## Einrichten

Du brauchst Git und Python ab 3.10. Unter Windows in der PowerShell:

```powershell
winget install Git.Git
winget install Python.Python.3.12
```

Unter macOS und Linux nimmst du die Pakete deines Systems und schreibst `python3` statt `python`.

1. Tippe oben auf dieser Seite auf **Fork**.
2. Hol deinen Fork auf den Rechner, mit deinem Namen statt `DEIN-NAME`:

```sh
git clone https://github.com/DEIN-NAME/muskel-figur
cd muskel-figur
pip install -r requirements.txt
git switch -c meine-idee
```

3. Starte die Vorschau:

```sh
python dev.py vorschau
```

Der Browser zeigt die App mit erfundenen Daten. F12 und das Gerätesymbol schalten auf Handygröße. Nach jeder Änderung drückst du F5. Die Daten der Vorschau liegen nur in diesem Browser.

## Beispiel: eine neue Übung

1. **Eintragen** in `exercises.part.js`, in der passenden Gruppe: Kürzel, Name, Hinweis, Art, Muskeln.

```js
["klimmzug", "Klimmzüge", "Neutraler Griff", "r", ["lat", "bizeps"]]
```

   Die Art ist `w` (Wiederholungen und kg), `r` (Wiederholungen), `s` (Sekunden), `h` (Sekunden und kg) oder `m` (Minuten). Der erste Muskel ist der Hauptmuskel. Die Kürzel der Muskeln stehen in `data.part.js`. Wird erst die eine und dann die andere Seite trainiert, gehört das Kürzel der Übung auch in `SIDED`.

2. **Zeichnen** in `anim.part.js` unter `DRAW`: Start- und Endhaltung als Winkel. Kopiere eine ähnliche Übung und ändere sie. Was die Buchstaben bedeuten, steht oben in der Datei.
3. **Erklären** in derselben Datei unter `HOW`: drei Schritte und ein Satz, worauf man achten soll. In eigenen Worten, nicht abgeschrieben.
4. Bei Übungen mit Gewicht: ein Startwert in `load.part.js`, vorsichtig geschätzt.
5. Große Übungen für mehrere Muskeln, Aufwärmen und Dehnen: in die Listen am Anfang von `day.part.js`. Alles andere kommt von selbst in die Vorschläge.
6. Auf Englisch: `python lang.py` nennt alle Texte, die in `lang/en.json` noch fehlen. Trag sie dort ein.
7. Ansehen: **Übungen**, deine Übung, **So geht es**. Die Uhr bekommt die Zeichnung von selbst.

## Beispiel: eine neue Funktion

Neue Seiten sind Funktionen, die HTML zurückgeben. Knöpfe tragen `data-do="name"`, und unter diesem Namen steht eine Aktion. Am einfachsten siehst du es an einer kleinen Datei wie `about.part.js`. Was wo steht, zeigt die Tabelle in [docs/ENTWICKELN-WINDOWS.md](docs/ENTWICKELN-WINDOWS.md#wo-steht-was).

Braucht die Funktion Android, bekommt sie eine Methode in der Klasse `Bridge` (`MainActivity.java`) und dieselbe Methode als Attrappe in `test/phone.js`. Neue Dienste und Geräte: [docs/SCHNITTSTELLEN.md](docs/SCHNITTSTELLEN.md)

Mit Claude Code geht es auch: `CLAUDE.md` enthält die Regeln des Projekts.

## Texte auf Englisch

Im Code steht nur Deutsch. `make.py` macht daraus mit `lang/en.json` eine zweite Seite und bricht ab, wenn ein Text fehlt. In Java stehen Texte in `Lang.t("…")`. Was der Code einsetzt, heißt in der Tabelle `{0}`, `{1}` und so weiter: `"Satz {0} von {1}": "Set {0} of {1}"`. Braucht ein Wort je Datei ein anderes Englisch, steht die Datei davor: `"page:Training"`. Texte nur für die KI bleiben Deutsch, zwischen `//<de` und `//de>`.

## Prüfen

```sh
python lang.py                                         # fehlt etwas auf Englisch?
python dev.py pruefen                                  # keine privaten Dateien dabei?
pip install -r requirements-dev.txt
playwright install chromium
python test/ui.py                                      # Oberfläche, wenige Minuten, am Ende "errors []"
python test/logic.py                                   # nur nötig, wenn du Java änderst, braucht ein JDK ab 17
```

Kamera, Mitteilungen, Health Connect und die Uhr laufen nur auf echten Geräten. Schreib im Pull Request dazu, was du dort ausprobiert hast und was nicht.

## Pull Request

```sh
git add -A
git commit -m "Neue Übung: Klimmzüge"
git push -u origin meine-idee
```

Öffne danach deinen Fork auf GitHub und tippe auf **Compare & pull request**. GitHub baut die App zur Probe. Eine APK zum Installieren entsteht erst mit der nächsten Version, denn nur der Projektschlüssel macht daraus ein Update.

## Regeln

- **Keine persönlichen Daten.** Keine echten Trainings-, Gesundheits- oder Zugangsdaten, auch nicht in Tests, Bildern und Commits. Dein Commit enthält Namen und E-Mail-Adresse: Unter **Settings, Emails** gibt dir GitHub eine anonyme Adresse.
- **Nichts Medizinisches.** Die App wertet nicht aus, was jemand einnimmt oder ob jemand krank ist: keine Wechselwirkungen, Dosierungen, Diagnosen oder Warnungen vor Krankheiten. Damit würde sie zum Medizinprodukt, und das kann dieses Projekt nicht leisten.
- **Nichts ungefragt ins Internet.** Alles, was Daten verschickt, ist am Anfang aus und erklärt sich vor dem Einschalten.
- **Nur eigene oder frei lizenzierte Inhalte.** Keine kopierten Texte, Bilder, Symbole oder Bibliotheken ohne Rücksprache. Neues kommt in `THIRD_PARTY.md`.
- **Aussagen mit Quelle.** Fakten zu Nahrung oder Training bekommen einen Beleg in `docs/QUELLEN.md`.
- **Einfache Sprache.** Deutsch, per Du, kurze Sätze, und dasselbe auf Englisch.
- **Alte Daten überleben.** Gespeicherte Namen und Formen nicht umbenennen.

## Lizenz deiner Beiträge

Mit deinem Pull Request stellst du deinen Beitrag unter die [MIT-Lizenz](LICENSE) dieses Projekts und bestätigst, dass du das darfst. Du bleibst Urheber deines Beitrags, dein Name steht in der Versionsgeschichte. KI-Hilfe ist in Ordnung: Schreib es dazu und prüfe das Ergebnis selbst.
