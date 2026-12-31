# Eigene Daten importieren

Hast du Werte aus der Zeit vor der App, eigene Übungen oder eigene Hinweise? Leg sie in eine JSON-Datei und importiere sie in der App: das Schloss oben rechts, **Über die App und Updates, Eigene Daten, Importieren**. Sie bleibt auf dem Handy, auch nach Updates.

> Diese Datei enthält deine Gesundheitsdaten. Nenne sie `Meine-Daten.json`: Dieser Name steht in `.gitignore`, und `python dev.py pruefen` hält sie zusätzlich auf.

Alles außer `app` ist freiwillig. Beispiel mit erfundenen Werten:

```json
{
  "app": "muskel-figur",
  "days": { "2026-01-31": { "s": 8000, "n": 55, "sl": 420 } },
  "sport": [{ "id": "alt-1", "t": 45, "at": 1767283200000, "end": 1767286800000, "sel": ["lat", "bizeps"] }],
  "months": { "2026": [3, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  "from": 1772323200000,
  "exercises": { "Mobility": [["meine-uebung", "Meine Übung", "Hinweis", "r", []]] },
  "alone": ["meine-uebung"],
  "meds": [{ "id": "x", "name": "Mittel X", "amount": "1 Tablette", "hint": "Zum Essen", "time": 480 }],
  "tips": { "x": { "eat": "Zum Essen.", "gap": ["2 Std. zu Mittel Y"], "never": [], "care": [] } },
  "apart": [["x", "zink", 120]],
  "limits": { "zink": "10 mg" },
  "rules": "Zusätzliche Anweisung für den Chat."
}
```

- `days`: Schritte (`s`), Nachtpuls (`n`), Schlaf in Minuten (`sl`) je Tag
- `sport`: Einheiten. `at` und `end` in Millisekunden seit 1970, `d` Meter, `p` Puls. `t`: 45 Kraft, 33 Laufen, 4 Radfahren, 49 Schwimmen, 53 Gehen, 21 Wandern, 60 Ellipsentrainer, 61 Rudern. Krafttrainings kommen einmal in den Verlauf.
- `months` und `from`: Krafttrainings je Monat, wenn du nur die Anzahl kennst. Ab `from` (Millisekunden) zählt die App selbst.
- `noweight`: Tage, an denen ein Gewicht aus Health Connect falsch ist, zum Beispiel `["2026-01-31"]`. Die App lässt sie weg.
- `meds`: gilt nur beim allerersten Start. `time` sind Minuten seit Mitternacht.
- `apart`: So viele Minuten möchtest du zwischen zwei Mitteln haben, sonst sagt es dir die App beim Eintragen.
- `limits`: Mehr als diese Menge am Tag möchtest du nicht eintragen, sonst sagt es dir die App beim Eintragen.

Das sind deine eigenen Regeln. Die App prüft nicht, ob sie stimmen, und bringt selbst keine mit. Lass sie dir in der Praxis oder Apotheke geben.
