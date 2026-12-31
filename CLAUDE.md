# Hinweise für Claude Code

Android-App ohne Gradle und ohne Bibliotheken: eine Seite in einer WebView (`page.html` und die `*.part.js`, zusammengesetzt von `make.py`), dazu wenig Java in `src/`. Texte im Code auf Deutsch, kurze Sätze, per Du, keine Gedankenstriche.

- **Englisch:** Jeder neue Text braucht einen Eintrag in `lang/en.json`, sonst bricht `make.py` ab. `python lang.py` nennt, was fehlt. In Java Texte immer mit `Lang.t("…")`. Zahlen, Daten und CSV gehen über `DOT`, `LOC`, `CELL`, `dateOf()`, `num()` und `Lang.comma()`. Namen von Gruppen und Aktivitäten sind Schlüssel in den Daten und bleiben Deutsch: anzeigen mit `shown()`, vergleichen mit `LIFT`, `EVERY`. Texte nur für die KI stehen zwischen `//<de` und `//de>`.

- Nie persönliche oder Gesundheitsdaten, Schlüssel, Tokens oder echte Adressen ins Repository. Testdaten sind erfunden (`test/personal.js`). `python dev.py pruefen` vor jedem Commit.
- Keine fremden Bibliotheken, Icons oder Texte ohne Rücksprache. Neue in `THIRD_PARTY.md` eintragen.
- Alles, was die Seite zeigt und nicht aus dem Code stammt, durch `esc()`.
- Die Brücke zum Handy ist `Phone` (Klasse `Bridge` in `MainActivity.java`). Neue Methoden auch in `test/phone.js` nachbilden.
- `uhr/` ist die App für die Uhr: ohne eigene Daten, gezeichnet in `Face.java`, der Körper in `Body.java` (Formen macht `make.py` aus `data.part.js`), die bewegte Übung in `Moves.java` (Posen aus `watch.part.js`). Was sie zeigt, kommt aus `Peer.state()` des Handys. `Wear.java` und `WearIn.java` stecken in beiden Apps. Neue Felder nur ergänzen, denn die Uhr wird seltener aktualisiert. Die Uhr-APK steckt als `assets/uhr.apk` in der Handy-App und geht in einer Nachricht an die Uhr (`Peer.update`, `Fresh.java`), deshalb höchstens 95 KB.
- Gespeicherte Daten müssen Updates überstehen: Schlüssel und Formen in den SharedPreferences nicht umbenennen.
- **Kein Medizinprodukt werden:** Die App wertet nicht aus, was jemand einnimmt (Wechselwirkungen, Mengen, Gegenanzeigen), und stellt keine Diagnosen. Verglichen werden nur Regeln, die jemand selbst in seine Datei geschrieben hat. Hinweise zu Nahrungsergänzung sind für alle gleich und haben eine Quelle in `docs/QUELLEN.md`.
- Alles, was Daten verschickt, ist am Anfang aus: Chat (`chatOn()`), Backup, Suche nach Updates. Neue Schnittstellen: `docs/SCHNITTSTELLEN.md`.
- Neue Dateien beginnen mit `SPDX-FileCopyrightText: 2026 Robert Aufschläger` und `SPDX-License-Identifier: MIT`.
- Prüfen: `python lang.py`, `python test/logic.py`, `python test/ui.py`. Ansehen: `python dev.py vorschau`. Neue Version: `python dev.py version X.Y "Text"`, nur auf Wunsch.
- minSdk 29, targetSdk 34, Java-8-Syntax.
