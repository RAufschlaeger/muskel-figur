// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
// POSTURE IN DAILY LIFE: small habits, each tied to something that happens anyway. Three stay for a week, each with a tick a day. Sources: docs/SOURCES.md.
// Kept as {focus, done: {day: [ids]}, once: [ids], turn, times: [minutes], lines: [texts for the reminder]}. Nudge.java reads times and lines.
const FOCUS = { kopf: "Kopf nach vorn", schultern: "Runde Schultern", becken: "Hohlkreuz" };
const HABITS = [ // id, focus, when, what, how
  ["starten", "kopf", "Wenn der Rechner hochfährt", "8 Chin Tucks", "Kopf gerade nach hinten schieben, nicht nicken. 3 Sekunden halten."],
  ["handy", "kopf", "Bei jedem Griff zum Handy", "Handy hoch statt Kopf runter", "Ellbogen an den Körper, Handy etwa auf Brust- bis Kinnhöhe. Bei langen Texten die Seite wechseln."],
  ["horizont", "kopf", "Auf dem Weg nach draußen", "Blick zum Horizont", "Stell dir vor, der Hinterkopf wird nach oben gezogen. Arme locker schwingen lassen."],
  ["wand", "kopf", "Vor dem Duschen", "Wand-Check, 5 Atemzüge", "Gesäß und Schulterblätter an die Wand, Hinterkopf Richtung Wand. Nichts erzwingen, das Kinn bleibt unten."],
  ["mail", "schultern", "Nach jeder langen Mail", "5 × Schulterblätter zurück", "Sanft nach hinten und unten ziehen, 3 Sekunden halten, ganz loslassen."],
  ["tuer", "schultern", "Einmal am Tag an derselben Tür", "Brust dehnen", "Unterarm an den Rahmen, einen Schritt nach vorn. 30 Sekunden je Seite, ohne Ziehen in der Schulter."],
  ["tasche", "schultern", "Wenn du etwas trägst", "Last verteilen", "Rucksack auf beide Schultern. Bei einer Tasche oft die Seite wechseln."],
  ["handtuch", "schultern", "Vor dem Schlafengehen", "1 Minute über die Handtuchrolle", "Rolle quer unter die obere Brustwirbelsäule, Kopf ablegen, ruhig atmen."],
  ["zaehne", "becken", "Beim Zähneputzen", "Rippen über das Becken", "Knie locker, Gewicht auf den ganzen Füßen, Gesäß leicht anspannen. Den Bauch nicht einziehen, ruhig weiteratmen."],
  ["schlange", "becken", "Beim Warten in der Schlange", "Auf beiden Füßen stehen", "Knie nicht durchdrücken. Ab und zu das Gewicht verlagern."],
  ["wasser", "becken", "Während das Wasser kocht", "10 × Becken kippen", "Langsam vor und zurück, dann in der Mitte stehen bleiben."],
  ["serie", "becken", "Beim Start einer Serie", "Hüftbeuger dehnen", "Halber Kniestand, Gesäß anspannen, Becken leicht nach vorn. 30 Sekunden je Seite."],
  ["telefon", "", "Bei jedem Telefonat", "Aufstehen und gehen", "Das unterbricht langes Sitzen, ohne dass du daran denken musst."],
  ["trinken", "", "Wenn das Glas leer ist", "Selbst auffüllen gehen", "Nimm ein kleines Glas, dann stehst du öfter auf."],
  ["lehne", "", "Beim Lesen am Bildschirm", "Zurücklehnen", "Die Lehne darf nachgeben. Wechsle zwischen vorn, aufrecht und zurückgelehnt."],
];
const ONCE = [ // what is set up once
  ["schirm", "Bildschirm einstellen", "Oberste Zeile höchstens auf Augenhöhe, Abstand 50 bis 80 cm, gerade vor dir."],
  ["laptop", "Laptop erhöhen", "Für lange Arbeit: Ständer oder Bildschirm, dazu eigene Tastatur und Maus."],
  ["stuhl", "Stuhl einstellen", "Füße flach am Boden, Unterarme liegen auf, Rücken an der Lehne, Lehne beweglich."],
  ["auto", "Autositz einstellen", "Gesäß ganz nach hinten, Lehne fast aufrecht. Danach den Rückspiegel so stellen, dass er nur aufrecht passt."],
  ["kissen", "Kissen prüfen", "In Seitenlage bilden Kopf und Wirbelsäule eine Linie. Der Kopf hängt nicht und knickt nicht ab."],
];
const STRONG = { kopf: ["chin-tucks", "wall-angels"], schultern: ["rudern", "face-pulls", "reverse-butterfly"], becken: ["glute-bridge", "dead-bugs", "dehnung"] };
const NUDGES = { aus: [], drei: [630, 810, 930], stunde: [570, 630, 690, 750, 810, 870, 930, 990] };
let Q = {};
const readPosture = () => { Q = { focus: Object.keys(FOCUS), done: {}, once: [], turn: 0, times: [], ...JSON.parse(Phone.posture()) }; };
// One habit for each focus, the rest from those for everyone. They change on Monday, or when the person asks for others.
function habits() {
  const week = Math.round(dayMs(shift(H.day, -((new Date(dayMs(H.day)).getDay() + 6) % 7))) / 604800000) + Q.turn, out = [];
  for (let i = 0; out.length < 3; i++) { const f = i < 3 ? Q.focus[i] ?? "" : Q.focus[(i - 3) % (Q.focus.length || 1)] ?? "", l = HABITS.filter(h => h[1] === f && !out.includes(h)); if (l.length) out.push(l[week % l.length]); }
  return out;
}
const kept = (id, day = H.day) => (Q.done[day] || []).includes(id);
const habitLines = () => habits().map(h => `${h[3]}. ${h[4]}`);
const savePosture = what => { readPosture(); Object.assign(Q, what); const from = shift(H.day, -60); Q.done = Object.fromEntries(Object.entries(Q.done).filter(([d, l]) => d >= from && l.length)); Q.lines = habitLines(); save("posture", Q); };
const postureCard = () => { const l = habits(), open = l.filter(h => !kept(h[0])); return `<button class="card" data-do="posture"><span class="grow"><b>Haltung im Alltag</b><div class="soft">${open.length ? `${esc(open[0][2])}: ${esc(open[0][3])}` : "Alle 3 heute geschafft"}</div></span><span class="soft">${l.length - open.length} von ${l.length}</span>${icon("next")}</button>`; };
//<de
const postureFacts = () => `HALTUNG, Schwerpunkte: ${Q.focus.map(f => FOCUS[f]).join(", ") || "keine"}. Gewohnheiten diese Woche: ${habits().map(h => `${h[2]}: ${h[3]}${kept(h[0]) ? " (heute gemacht)" : ""}`).join("; ")}.`;
//de>
const tickRow = (on, act, id, title, text, over) => `<button class="row" role="checkbox" aria-checked="${on}" data-do="${act}" data-id="${id}"><span class="check">${icon("check")}</span><span class="grow">${over ? `<span class="soft small">${over}</span><br>` : ""}<b>${title}</b><div class="soft">${text}</div></span></button>`;
const posturePages = {
  posture() {
    const l = habits(), days = Array.from({ length: 7 }, (_, i) => shift(H.day, i - ((new Date(dayMs(H.day)).getDay() + 6) % 7))), moves = [...new Set((Q.focus.length ? Q.focus : Object.keys(FOCUS)).flatMap(f => STRONG[f]))].map(exercise).filter(Boolean), now = Object.keys(NUDGES).find(k => String(NUDGES[k]) === String(Q.times)) || "aus";
    return `<div class="page">${backTop("Haltung im Alltag")}
      <div class="chips wrap">${Object.entries(FOCUS).map(([k, t]) => `<button data-do="focus" data-to="${k}" aria-pressed="${Q.focus.includes(k)}">${t}</button>`).join("")}</div>
      <div class="plan"><div class="top" style="min-height:44px"><h3 class="grow">Deine 3 für diese Woche</h3><button class="link small label" data-do="otherhabits">Andere</button></div>${l.map(h => tickRow(kept(h[0]), "habit", h[0], h[3], h[4], h[2])).join("")}
        <div class="week" style="padding:12px 0 6px">${days.map((d, i) => { const n = (Q.done[d] || []).length; return `<div class="${n ? "on" : ""} ${d === H.day ? "now" : ""}" aria-label="${dateOf(dayMs(d))}: ${n} geschafft"><i style="height:${14 + Math.min(3, n) * 9}px"></i>${"MDMDFSS"[i]}</div>`; }).join("")}</div></div>
      <h3>Daran erinnern, Mo bis Fr</h3><div class="seg" style="flex:none">${[["aus", "Aus"], ["drei", "3 × am Tag"], ["stunde", "Stündlich"]].map(([k, t]) => `<button data-do="nudge" data-to="${k}" aria-pressed="${now === k}">${t}</button>`).join("")}</div>
      ${now === "aus" ? "" : S.allowed ? `<p class="soft small">${now === "drei" ? "Um 10:30, 13:30 und 15:30 Uhr" : "Von 9:30 bis 16:30 Uhr"}, mit etwas Spielraum. Während eines Trainings bleibt es still.</p>` : `<button class="card" data-do="allow"><span class="grow"><b>Mitteilungen sind aus</b><div class="soft">Antippen und erlauben</div></span>${icon("next")}</button>`}
      <div class="plan"><h3 style="padding:8px 0">Einmal einrichten</h3>${ONCE.map(o => tickRow(Q.once.includes(o[0]), "setonce", o[0], o[1], o[2])).join("")}</div>
      <div class="plan"><h3 style="padding:8px 0 2px">Das kräftigt</h3><p class="soft">Kraftübungen verändern die Haltung eher als Dehnen allein. Plane sie 2 bis 3 Mal pro Woche ein.</p>${moves.map(e => `<button class="row" data-do="ex" data-id="${e.id}"><span class="grow"><b>${esc(e.n)}</b></span><span class="soft">${icon("next")}</span></button>`).join("")}</div>
      <button class="card" data-do="posturephoto"><span class="grow"><b>Alle 4 Wochen ein Foto</b><div class="soft">Von der Seite, Arme locker hängen lassen. Handy hinstellen und den Selbstauslöser nehmen.</div></span>${icon("camera")}</button>
      <p class="soft small">Die eine richtige Haltung gibt es nicht. Wechsel und Bewegung zählen mehr, als ständig gerade zu sitzen. Bei anhaltenden Schmerzen, Taubheit oder Schwäche geh zum Arzt. Vorgaben deiner Behandler gehen vor.</p></div>`;
  },
};
const postureActs = {
  posture() { ui.posture = true; render(); document.querySelector(".page").scrollTop = 0; },
  focus(d) { savePosture({ focus: Object.keys(FOCUS).filter(f => Q.focus.includes(f) !== (f === d.to)) }); render(); },
  otherhabits() { savePosture({ turn: Q.turn + 1 }); render(); },
  habit(d) { readPosture(); const l = Q.done[H.day] || []; savePosture({ done: { ...Q.done, [H.day]: l.includes(d.id) ? l.filter(x => x !== d.id) : [...l, d.id] } }); render(); },
  setonce(d) { savePosture({ once: Q.once.includes(d.id) ? Q.once.filter(x => x !== d.id) : [...Q.once, d.id] }); render(); },
  nudge(d) { savePosture({ times: NUDGES[d.to] }); render(); },
  posturephoto() { Object.assign(ui, { posture: false, tab: "fit", fit: "photos" }); render(); },
};
