// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
// POSTURE IN DAILY LIFE: small habits, each tied to something that happens anyway. Three stay for a week, each with a tick a day. Sources: docs/SOURCES.md.
// Kept as {focus, done: {day: [ids]}, once: [ids], turn, pick: [ids], times: [minutes], days, lines, ids, remind: {id: {on, time, days}}, alarms}.
// Nudge.java reads times, days, lines and ids for the three habits, and alarms for the other reminders. A tick in the notification lands in done.
const FOCUS = { kopf: "Kopf nach vorn", schultern: "Runde Schultern", becken: "Hohlkreuz" };
const HABITS = [ // id, focus, when, what, how, place
  ["starten", "kopf", "Wenn der Rechner hochfährt", "8 Chin Tucks", "Kopf gerade nach hinten schieben, nicht nicken. 3 Sekunden halten.", "tisch"],
  ["handy", "kopf", "Bei jedem Griff zum Handy", "Handy hoch statt Kopf runter", "Ellbogen an den Körper, Handy etwa auf Brust- bis Kinnhöhe. Bei langen Texten die Seite wechseln.", "weg"],
  ["horizont", "kopf", "Auf dem Weg nach draußen", "Blick zum Horizont", "Stell dir vor, der Hinterkopf wird nach oben gezogen. Arme locker schwingen lassen.", "weg"],
  ["wand", "kopf", "Vor dem Duschen", "Wand-Check, 5 Atemzüge", "Gesäß und Schulterblätter an die Wand, Hinterkopf Richtung Wand. Nichts erzwingen, das Kinn bleibt unten.", "haus"],
  ["mail", "schultern", "Nach jeder langen Mail", "5 × Schulterblätter zurück", "Sanft nach hinten und unten ziehen, 3 Sekunden halten, ganz loslassen.", "tisch"],
  ["tuer", "schultern", "Einmal am Tag an derselben Tür", "Brust dehnen", "Unterarm an den Rahmen, einen Schritt nach vorn. 30 Sekunden je Seite, ohne Ziehen in der Schulter.", "haus"],
  ["tasche", "schultern", "Wenn du etwas trägst", "Last verteilen", "Rucksack auf beide Schultern. Bei einer Tasche oft die Seite wechseln.", "weg"],
  ["handtuch", "schultern", "Vor dem Schlafengehen", "1 Minute über die Handtuchrolle", "Rolle quer unter die obere Brustwirbelsäule, Kopf ablegen, ruhig atmen.", "haus"],
  ["zaehne", "becken", "Beim Zähneputzen", "Rippen über das Becken", "Knie locker, Gewicht auf den ganzen Füßen, Gesäß leicht anspannen. Den Bauch nicht einziehen, ruhig weiteratmen.", "haus"],
  ["schlange", "becken", "Beim Warten in der Schlange", "Auf beiden Füßen stehen", "Knie nicht durchdrücken. Ab und zu das Gewicht verlagern.", "weg"],
  ["wasser", "becken", "Während das Wasser kocht", "10 × Becken kippen", "Langsam vor und zurück, dann in der Mitte stehen bleiben.", "haus"],
  ["serie", "becken", "Beim Start einer Serie", "Hüftbeuger dehnen", "Halber Kniestand, Gesäß anspannen, Becken leicht nach vorn. 30 Sekunden je Seite.", "haus"],
  ["telefon", "", "Bei jedem Telefonat", "Aufstehen und gehen", "Das unterbricht langes Sitzen, ohne dass du daran denken musst.", "tisch"],
  ["trinken", "", "Wenn das Glas leer ist", "Selbst auffüllen gehen", "Nimm ein kleines Glas, dann stehst du öfter auf.", "tisch"],
  ["lehne", "", "Beim Lesen am Bildschirm", "Zurücklehnen", "Die Lehne darf nachgeben. Wechsle zwischen vorn, aufrecht und zurückgelehnt.", "tisch"],
  ["video", "kopf", "In jeder Videokonferenz", "Kamera auf Augenhöhe", "Stell den Laptop auf ein paar Bücher. Dann schaust du geradeaus statt nach unten.", "tisch"],
  ["lesen", "kopf", "Beim Lesen auf Papier", "Vorlage schräg stellen", "Lehne sie an einen Ordner. Der Kopf muss dann weniger nach unten.", "tisch"],
  ["sofa", "kopf", "Auf dem Sofa", "Handy oder Buch auf ein Kissen", "Leg das Kissen auf den Schoß, dann sinkt der Kopf weniger nach vorn.", "haus"],
  ["ampel", "kopf", "An der roten Ampel im Auto", "Hinterkopf an die Kopfstütze", "3 Sekunden sanft dagegen drücken, dann lösen. Nur im Stand.", "weg"],
  ["maus", "schultern", "Wenn du zur Maus greifst", "Maus nah an die Tastatur", "Der Ellbogen bleibt am Körper, die Schulter sinkt.", "tisch"],
  ["strecken", "schultern", "Nach jeder Besprechung", "Arme hoch und strecken", "Finger verschränken, Handflächen zur Decke, 3 tiefe Atemzüge.", "tisch"],
  ["jacke", "schultern", "Beim Anziehen der Jacke", "5 × Schultern kreisen", "Groß und langsam nach hinten.", "weg"],
  ["lenkrad", "schultern", "Beim Losfahren", "Schultern sinken lassen", "Hände locker am Lenkrad, Schulterblätter an der Lehne.", "weg"],
  ["kaffee", "schultern", "Während der Kaffee läuft", "8 × Wand-Engel", "Rücken an die Wand, Arme langsam hoch und runter. Nur so weit, wie es angenehm ist.", "haus"],
  ["sitz", "becken", "Jedes Mal beim Hinsetzen", "Gesäß ganz nach hinten", "Bis an die Lehne rutschen, beide Füße auf den Boden.", "tisch"],
  ["treppe", "becken", "An jeder Treppe", "Treppe statt Aufzug", "Den ganzen Fuß aufsetzen und aus dem Gesäß hochdrücken.", "weg"],
  ["abwasch", "becken", "Beim Kochen und Abwaschen", "Einen Fuß hochstellen", "Auf einen niedrigen Hocker oder in den offenen Unterschrank. Nach ein paar Minuten wechseln.", "haus"],
  ["aufdruecken", "becken", "Beim Aufstehen vom Stuhl", "Ohne Hände aufstehen", "Füße unter die Knie, Oberkörper leicht vor, langsam hoch.", "haus"],
  ["heben", "", "Wenn du etwas vom Boden hebst", "Nah heran und in die Knie", "Rücken gerade, Last dicht am Körper. Zum Drehen die Füße umsetzen, nicht den Rücken verdrehen.", "tragen"],
  ["einkauf", "", "Beim Einkaufen", "Zwei Taschen statt einer", "Verteile das Gewicht auf beide Hände.", "tragen"],
  ["kiste", "", "Bei schweren Kisten", "Zweimal gehen oder zu zweit tragen", "Lieber zwei leichte Wege als ein schwerer.", "tragen"],
  ["saugen", "", "Beim Staubsaugen und Wischen", "Gehen statt bücken", "Stell das Rohr lang ein und geh mit den Beinen vor und zurück.", "tragen"],
  ["schuhe", "", "Beim Schuhebinden", "Fuß hochstellen", "Auf eine Stufe oder einen Hocker, statt dich tief zu bücken.", "tragen"],
  ["bahn", "", "In Bus und Bahn", "Eine Station stehen", "Gut festhalten, Knie locker lassen.", "weg"],
  ["kollege", "", "Statt einer kurzen Nachricht", "Kurz hingehen", "Zum Kollegen im selben Haus gehst du schneller, als du tippst.", "tisch"],
  ["folge", "", "Zwischen zwei Folgen", "Aufstehen und strecken", "Einmal durch die Wohnung, dann weiter.", "haus"],
];
const ONCE = [ // what is set up once
  ["schirm", "Bildschirm einstellen", "Oberste Zeile höchstens auf Augenhöhe, Abstand 50 bis 80 cm, gerade vor dir."],
  ["laptop", "Laptop erhöhen", "Für lange Arbeit: Ständer oder Bildschirm, dazu eigene Tastatur und Maus."],
  ["stuhl", "Stuhl einstellen", "Füße flach am Boden, Unterarme liegen auf, Rücken an der Lehne, Lehne beweglich."],
  ["tisch", "Tischhöhe prüfen", "Schultern locker, Ellbogen etwa im rechten Winkel, Unterarme liegen auf."],
  ["licht", "Blendung vermeiden", "Bildschirm quer zum Fenster stellen, damit sich nichts spiegelt."],
  ["rucksack", "Rucksack einstellen", "Gurte so kurz, dass er nah am Rücken sitzt. Schweres nach innen."],
  ["auto", "Autositz einstellen", "Gesäß ganz nach hinten, Lehne fast aufrecht. Danach den Rückspiegel so stellen, dass er nur aufrecht passt."],
  ["kissen", "Kissen prüfen", "In Seitenlage bilden Kopf und Wirbelsäule eine Linie. Der Kopf hängt nicht und knickt nicht ab."],
];
const STRONG = { kopf: ["chin-tucks", "wall-angels"], schultern: ["rudern", "face-pulls", "reverse-butterfly"], becken: ["glute-bridge", "dead-bugs", "dehnung"] };
const NUDGES = { aus: [], drei: [630, 810, 930], stunde: [570, 630, 690, 750, 810, 870, 930, 990] };
const PLACES = { tisch: "Am Schreibtisch", weg: "Unterwegs", haus: "Zu Hause", tragen: "Heben, Tragen, Haushalt" };
const REMIND = [ // id, title, times, days (bit 0 is Monday), what it says in turn
  ["r-morgen", "Beweglich in den Tag", [450], 127, ["10 × Katze-Kuh im Vierfüßlerstand, langsam mit dem Atem.", "Im Stehen: Arme lang nach oben strecken, 5 tiefe Atemzüge.", "10 × Schultern nach hinten kreisen, dann 8 Chin Tucks."]],
  ["r-stehen", "Einmal aufstehen", [540, 600, 660, 720, 780, 840, 900, 960], 31, ["Steh auf und geh ein paar Schritte.", "Einmal strecken, dann anders hinsetzen als vorher.", "Die nächste Aufgabe im Stehen beginnen.", "10 × auf die Zehenspitzen."]],
  ["r-augen", "Blick in die Ferne", [615, 705, 855, 945], 31, ["Schau 20 Sekunden aus dem Fenster und blinzle bewusst.", "Such dir etwas weit weg und lass den Blick dort ruhen. Schultern sinken lassen."]],
  ["r-trinken", "Glas auffüllen", [585, 675, 825, 915], 31, ["Hol dir etwas zu trinken und geh dafür selbst los.", "Glas leer? Aufstehen und auffüllen."]],
  ["r-mittag", "Runde nach dem Essen", [765], 31, ["10 Minuten gehen, am besten draußen.", "Einmal um den Block, Blick zum Horizont, Arme locker."]],
  ["r-abend", "Abends lockern", [1230], 127, ["Hüftbeuger dehnen, 30 Sekunden je Seite.", "Brust am Türrahmen dehnen, 30 Sekunden je Seite.", "1 Minute auf dem Rücken über die Handtuchrolle, ruhig atmen.", "Kindhaltung, 5 lange Atemzüge."]],
  ["r-nacht", "Handy weglegen", [1320], 127, ["Leg das Handy weg und lass Kopf und Nacken ausruhen.", "Handy an die Ladestation. Eine Minute auf den Rücken legen, Schultern schwer werden lassen."]],
];
let Q = {};
const readPosture = () => { Q = { focus: Object.keys(FOCUS), done: {}, once: [], turn: 0, pick: [], times: [], days: 31, remind: {}, ...JSON.parse(Phone.posture()) }; };
// What the person picked, then one habit for each focus, the rest from those for everyone. They change on Monday, or when the person asks for others.
function habits() {
  const week = Math.round(dayMs(shift(H.day, -((new Date(dayMs(H.day)).getDay() + 6) % 7))) / 604800000) + Q.turn, out = Q.pick.map(id => HABITS.find(h => h[0] === id)).filter(Boolean).slice(0, 3);
  for (let i = 0; out.length < 3; i++) { const f = i < 3 ? Q.focus[i] ?? "" : Q.focus[(i - 3) % (Q.focus.length || 1)] ?? "", l = HABITS.filter(h => h[1] === f && !out.includes(h)); if (l.length) out.push(l[week % l.length]); }
  return out;
}
const kept = (id, day = H.day) => (Q.done[day] || []).includes(id);
const habitLines = () => habits().map(h => `${h[3]}. ${h[4]}`);
const reminder = r => ({ on: false, time: r[2][0], days: r[3], ...Q.remind[r[0]] });
const alarms = () => REMIND.map(r => [r, reminder(r)]).filter(([, m]) => m.on).map(([r, m]) => ({ id: r[0], title: r[1], times: r[2].length > 1 ? r[2] : [m.time], days: m.days, lines: r[4] }));
const postureOld = () => !!Q.lines && JSON.stringify([Q.lines, Q.ids, Q.alarms]) !== JSON.stringify([habitLines(), habits().map(h => h[0]), alarms()]);
const clockOf = t => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`, nudgesOn = bit => (Q.days & bit ? Q.times.length : 0) + alarms().reduce((n, a) => n + (a.days & bit ? a.times.length : 0), 0);
const savePosture = what => { readPosture(); Object.assign(Q, what); const from = shift(H.day, -60); Q.done = Object.fromEntries(Object.entries(Q.done).filter(([d, l]) => d >= from && l.length)); Q.lines = habitLines(); Q.ids = habits().map(h => h[0]); Q.alarms = alarms(); save("posture", Q); };
const postureCard = () => { const l = habits(), open = l.filter(h => !kept(h[0])); return `<button class="card" data-do="posture"><span class="grow"><b>Haltung im Alltag</b><div class="soft">${open.length ? `${esc(open[0][2])}: ${esc(open[0][3])}` : "Alle 3 heute geschafft"}</div></span><span class="soft">${l.length - open.length} von ${l.length}</span>${icon("next")}</button>`; };
//<de
const postureFacts = () => `HALTUNG, Schwerpunkte: ${Q.focus.map(f => FOCUS[f]).join(", ") || "keine"}. Gewohnheiten diese Woche: ${habits().map(h => `${h[2]}: ${h[3]}${kept(h[0]) ? " (heute gemacht)" : ""}`).join("; ")}.`;
//de>
const tickRow = (on, act, id, title, text, over) => `<button class="row" role="checkbox" aria-checked="${on}" data-do="${act}" data-id="${id}"><span class="check">${icon("check")}</span><span class="grow">${over ? `<span class="soft small">${over}</span><br>` : ""}<b>${title}</b><div class="soft">${text}</div></span></button>`;
const daysSeg = (act, id, days) => `<div class="seg" style="flex:1${id ? ";background:var(--ground)" : ""}" role="group" aria-label="Tage">${[[31, "Mo bis Fr"], [127, "Jeden Tag"]].map(([d, t]) => `<button data-do="${act}" data-id="${id}" data-to="${d}" aria-pressed="${days === d}">${t}</button>`).join("")}</div>`;
const remindRow = r => { const m = reminder(r), many = r[2].length > 1, when = many ? `${r[2].length} × am Tag, ${clockOf(r[2][0])} bis ${clockOf(r[2].at(-1))}` : clockOf(m.time);
  return `<button class="row" role="switch" aria-checked="${m.on}" data-do="remind" data-id="${r[0]}"><span class="grow"><b>${r[1]}</b><div class="soft">${when}, ${m.days === 127 ? "jeden Tag" : "Mo bis Fr"}${kept(r[0]) ? ". Heute gemacht" : ""}</div></span><span class="switch"></span></button>${m.on ? `<div style="display:flex;gap:8px;align-items:center;padding:0 0 12px">${many ? "" : `<input class="field" style="width:136px;flex:none;height:46px;background:var(--track)" type="time" data-remind="${r[0]}" value="${clockOf(m.time).padStart(5, "0")}" aria-label="Uhrzeit für ${r[1]}">`}${daysSeg("reminddays", r[0], m.days)}</div>` : ""}`; };
const remindAt = (id, text) => { const [h, n] = text.split(":").map(Number); savePosture({ remind: { ...Q.remind, [id]: { ...reminder(REMIND.find(r => r[0] === id)), time: h * 60 + n } } }); render(); };
const postureTips = () => `<div class="page">${backTop("Alle Tipps")}<p class="soft">Hake bis zu 3 an, die du gerade üben willst. An sie erinnert dich die App.</p>${Object.entries(PLACES).map(([p, t]) => `<div class="plan"><h3 style="padding:8px 0">${t}</h3>${HABITS.filter(h => h[5] === p).map(h => tickRow(Q.pick.includes(h[0]), "pickhabit", h[0], h[3], h[4], h[2])).join("")}</div>`).join("")}</div>`;
const posturePages = {
  posture() {
    if (ui.posture === "tips") return postureTips(); const l = habits(), days = Array.from({ length: 7 }, (_, i) => shift(H.day, i - ((new Date(dayMs(H.day)).getDay() + 6) % 7))), moves = [...new Set((Q.focus.length ? Q.focus : Object.keys(FOCUS)).flatMap(f => STRONG[f]))].map(exercise).filter(Boolean), now = Object.keys(NUDGES).find(k => String(NUDGES[k]) === String(Q.times)) || "aus";
    return `<div class="page">${backTop("Haltung im Alltag")}
      <div class="chips wrap">${Object.entries(FOCUS).map(([k, t]) => `<button data-do="focus" data-to="${k}" aria-pressed="${Q.focus.includes(k)}">${t}</button>`).join("")}</div>
      <div class="plan"><div class="top" style="min-height:44px"><h3 class="grow">Deine 3 für diese Woche</h3><button class="link small label" data-do="otherhabits">Andere</button></div>${l.map(h => tickRow(kept(h[0]), "habit", h[0], h[3], h[4], h[2])).join("")}
        <div class="week" style="padding:12px 0 6px">${days.map((d, i) => { const n = (Q.done[d] || []).length; return `<div class="${n ? "on" : ""} ${d === H.day ? "now" : ""}" aria-label="${dateOf(dayMs(d))}: ${n} geschafft"><i style="height:${14 + Math.min(3, n) * 9}px"></i>${"MDMDFSS"[i]}</div>`; }).join("")}</div></div>
      <button class="card" data-do="alltips"><span class="grow"><b>Alle Tipps ansehen</b><div class="soft">${HABITS.length} für Schreibtisch, unterwegs und zu Hause</div></span>${icon("next")}</button>
      <h3>An die 3 erinnern</h3><div class="seg" style="flex:none">${[["aus", "Aus"], ["drei", "3 × am Tag"], ["stunde", "Stündlich"]].map(([k, t]) => `<button data-do="nudge" data-to="${k}" aria-pressed="${now === k}">${t}</button>`).join("")}</div>
      ${now === "aus" ? "" : `<div style="display:flex">${daysSeg("nudgedays", "", Q.days)}</div><p class="soft small">${now === "drei" ? "Um 10:30, 13:30 und 15:30 Uhr" : "Von 9:30 bis 16:30 Uhr"}. Zuerst kommt, was noch offen ist.</p>`}
      <div class="plan"><h3 style="padding:8px 0">Weitere Erinnerungen</h3>${REMIND.map(remindRow).join("")}</div>
      ${Q.times.length || alarms().length ? (S.allowed ? "" : `<button class="card" data-do="allow"><span class="grow"><b>Mitteilungen sind aus</b><div class="soft">Antippen und erlauben</div></span>${icon("next")}</button>`) + `<p class="soft small">Das sind bis zu ${nudgesOn(1)} Mitteilungen an einem Werktag und ${nudgesOn(32)} am Wochenende. Sie kommen mit etwas Spielraum, vibrieren nur und verschwinden von selbst. Während eines Trainings bleibt es still.</p>` : ""}
      <div class="plan"><h3 style="padding:8px 0">Einmal einrichten</h3>${ONCE.map(o => tickRow(Q.once.includes(o[0]), "setonce", o[0], o[1], o[2])).join("")}</div>
      <div class="plan"><h3 style="padding:8px 0 2px">Das kräftigt</h3><p class="soft">Kraftübungen verändern die Haltung eher als Dehnen allein. Plane sie 2 bis 3 Mal pro Woche ein.</p>${moves.map(e => `<button class="row" data-do="ex" data-id="${e.id}"><span class="grow"><b>${esc(e.n)}</b></span><span class="soft">${icon("next")}</span></button>`).join("")}</div>
      <button class="card" data-do="posturephoto"><span class="grow"><b>Alle 4 Wochen ein Foto</b><div class="soft">Von der Seite, Arme locker hängen lassen. Handy hinstellen und den Selbstauslöser nehmen.</div></span>${icon("camera")}</button>
      <p class="soft small">Die eine richtige Haltung gibt es nicht. Wechsel und Bewegung zählen mehr, als ständig gerade zu sitzen. Bei anhaltenden Schmerzen, Taubheit oder Schwäche geh zum Arzt. Vorgaben deiner Behandler gehen vor.</p></div>`;
  },
};
const postureActs = {
  posture() { ui.posture = true; render(); document.querySelector(".page").scrollTop = 0; },
  focus(d) { savePosture({ focus: Object.keys(FOCUS).filter(f => Q.focus.includes(f) !== (f === d.to)) }); render(); },
  otherhabits() { savePosture({ turn: Q.turn + 1, pick: [] }); render(); },
  alltips() { ui.posture = "tips"; render(); document.querySelector(".page").scrollTop = 0; },
  pickhabit(d) { savePosture({ pick: Q.pick.includes(d.id) ? Q.pick.filter(x => x !== d.id) : [...Q.pick, d.id].slice(-3) }); render(); },
  remind(d) { const m = reminder(REMIND.find(r => r[0] === d.id)); savePosture({ remind: { ...Q.remind, [d.id]: { ...m, on: !m.on } } }); render(); },
  reminddays(d) { savePosture({ remind: { ...Q.remind, [d.id]: { ...reminder(REMIND.find(r => r[0] === d.id)), days: +d.to } } }); render(); },
  nudgedays(d) { savePosture({ days: +d.to }); render(); },
  habit(d) { readPosture(); const l = Q.done[H.day] || []; savePosture({ done: { ...Q.done, [H.day]: l.includes(d.id) ? l.filter(x => x !== d.id) : [...l, d.id] } }); render(); },
  setonce(d) { savePosture({ once: Q.once.includes(d.id) ? Q.once.filter(x => x !== d.id) : [...Q.once, d.id] }); render(); },
  nudge(d) { savePosture({ times: NUDGES[d.to] }); render(); },
  posturephoto() { Object.assign(ui, { posture: false, tab: "fit", fit: "photos" }); render(); },
};
