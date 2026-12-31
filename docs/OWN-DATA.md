# Import your own data

Do you have values from before the app, exercises or notes of your own? Put them into a JSON file and import it in the app: the lock at the top right, **About the app and updates, Own data, Import**. It stays on the phone, also after updates.

> This file contains your health data. Call it `Meine-Daten.json`: this name is in `.gitignore`, and `python dev.py check` stops it as well.

Everything except `app` is optional. An example with invented values:

```json
{
  "app": "muskel-figur",
  "days": { "2026-01-31": { "s": 8000, "n": 55, "sl": 420 } },
  "sport": [{ "id": "old-1", "t": 45, "at": 1767283200000, "end": 1767286800000, "sel": ["lat", "bizeps"] }],
  "months": { "2026": [3, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  "from": 1772323200000,
  "exercises": { "Mobility": [["my-exercise", "My exercise", "Note", "r", []]] },
  "alone": ["my-exercise"],
  "meds": [{ "id": "x", "name": "Remedy X", "amount": "1 tablet", "hint": "With food", "time": 480 }],
  "tips": { "x": { "eat": "With food.", "gap": ["2 h apart from remedy Y"], "never": [], "care": [] } },
  "apart": [["x", "zink", 120]],
  "limits": { "zink": "10 mg" },
  "rules": "Additional instruction for the chat."
}
```

- `days`: steps (`s`), night pulse (`n`), sleep in minutes (`sl`) per day
- `sport`: sessions. `at` and `end` in milliseconds since 1970, `d` meters, `p` pulse. `t`: 45 strength, 33 running, 4 cycling, 49 swimming, 53 walking, 21 hiking, 60 cross trainer, 61 rowing. Strength workouts are added to the history once.
- `months` and `from`: strength workouts per month if you only know how many. From `from` on (milliseconds) the app counts itself.
- `noweight`: days on which a weight from Health Connect is wrong, for example `["2026-01-31"]`. The app leaves them out.
- `exercises`: the names of the groups are the German ones from `exercises.part.js`.
- `meds`: only counts at the very first start. `time` is minutes since midnight and gives the order and the reminder.
- `apart`: how many minutes you want between two remedies. The app shows this behind the info button.
- `limits`: you do not want to enter more than this amount per day, otherwise the app tells you when you enter it.

These are your own rules. The app does not check whether they are right and brings none of its own. Get them from your doctor or pharmacy.
