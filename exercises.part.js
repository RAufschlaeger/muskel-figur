// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
// THE EXERCISES: [id, name, hint, kind, muscles]. kind: w = Wdh. and kg, r = Wdh., s = seconds, m = minutes.
const PRESS = ["brustO", "schulterV", "trizeps"], HINGE = ["beuger", "gesaess", "rueckenU"];
const RDL = ["rdl", "Rumänisches Kreuzheben", "", "w", HINGE];
const CATALOG = {
  Brust: [["incline-bank", "Incline-Bankdrücken", "", "w", PRESS], ["incline-kh", "Incline-Kurzhantelpresse", "Ohne Lockout", "w", PRESS], ["floor-press", "Dumbbell Floor Press", "", "w", ["brustO", "brustU", "trizeps"]], ["butterfly", "Brust Butterfly", "", "w", ["brustO", "brustU"]], ["reverse-butterfly", "Reverse Butterfly", "", "w", ["schulterH", "rueckenO"]]],
  Schultern: [["schulterdruecken", "Schulterdrücken", "Kabel, Maschine oder Hanteln", "w", ["schulterV", "schulterS", "trizeps"]], ["seitheben", "Seitheben", "", "w", ["schulterS"]], ["face-pulls", "Face Pulls", "", "w", ["schulterH", "rueckenO"]], ["schulterheben", "Schulterheben", "Neutraler Griff", "w", ["nacken", "rueckenO"]], ["schulterkreisen", "Schulterkreisen", "Nach hinten", "r", []]],
  Rücken: [["rudern", "Rudern", "Neutraler Griff", "w", ["lat", "rueckenO", "bizeps"]], ["rueckenstrecker", "Rückenstrecker", "", "w", ["rueckenU", "gesaess", "beuger"]], RDL, ["kabelzug", "Kabelzug", "", "w", ["lat", "rueckenO"]]],
  Arme: [["bizeps", "Bizeps", "Neutraler Griff", "w", ["bizeps"]], ["trizeps", "Trizeps", "", "w", ["trizeps"]], ["trizeps-ueberkopf", "Überkopf-Trizepsstrecken", "Hantel oder Seil, neutral greifen", "w", ["trizeps"]], ["handgelenk", "Handgelenk heben", "Daumen oben, ohne oder mit wenig Gewicht", "w", ["unterarm"]]],
  Beine: [["kniebeugen", "Kniebeugen", "Squats", "w", ["quads", "adduktoren", "gesaess"]], ["kreuzheben", "Kreuzheben", "", "w", [...HINGE, "quads"]], RDL, ["wadenheben", "Wadenheben", "Im Stehen, ohne Geräte", "r", ["waden"]], ["zehenheben", "Zehenheben", "Mit dem Rücken an der Wand", "r", ["schienbein"]]],
  Gesäß: [["hip-thrust", "Hip Thrust", "", "w", ["gesaess", "beuger"]], ["glute-bridge", "Glute Bridge", "", "w", ["gesaess", "beuger"]]],
  Rumpf: [["dead-bugs", "Dead Bugs", "", "r", ["bauchO", "bauchU"]], ["planks", "Planks", "", "s", ["bauchO", "bauchU"]], ["side-plank", "Side Plank", "Auf dem Unterarm", "s", ["bauchS"]], ["sit-ups", "Sit-ups", "", "r", ["bauchO", "bauchU"]], ["pallof", "Pallof Press", "", "w", ["bauchS", "bauchO"]]],
  Mobility: [["chin-tucks", "Chin Tucks", "", "r", []], ["wall-angels", "Wall Angels", "", "r", []], ["bws", "Brustwirbelsäule strecken", "", "r", []], ["dehnung", "Hüftbeuger- und Quadrizeps-Dehnung", "", "s", []], ["kindhaltung", "Kindhaltung", "Ruhig weiteratmen", "s", []]],
};
for (const [g, l] of Object.entries(MY_EXERCISES)) CATALOG[g] = [...(CATALOG[g] || []), ...l];
const GROUP_MUSCLES = { Brust: GROUPS.Brust, Schultern: GROUPS.Schulter, Rücken: ["rueckenO", "lat", "rueckenU"], Arme: ["bizeps", "trizeps", "unterarm"], Beine: ["quads", "beuger", "adduktoren", "waden", "schienbein"], Gesäß: ["gesaess"], Rumpf: GROUPS.Bauch };
