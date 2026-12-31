// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
// THE SUGGESTION FROM THE PERSON'S OWN AI (the service of the chat, Chat.java sends). It chooses exercises, order and sets from the list of the app and says why.
// Weights and repetitions stay with the app. What does not fit is left out, and without an answer the suggestion of day.part.js stands. Nothing is sent while the chat is off.
let AI = {}; const readAi = () => { AI = JSON.parse(Phone.errand("plan")); };
const aiCan = () => !!agent() && C.ready && shares("train") && tipsOn(), aiOn = () => aiCan() && (planOf().ai ?? C.kind === "claw");
const aiTurn = () => (planOf().aiTurn?.day === H.day ? planOf().aiTurn.n : 0);
const aiKey = () => [H.day, S.log.length, S.log[0]?.start || 0, goalMin(), goal().join("+") + (goal().length && ui.only ? "!" : ""), aiTurn()].join("/");
const bare = (t, most) => { const s = String(t ?? "").replace(/https?:\S+|www\.\S+/gi, "").replace(/[*_`#<>[\]{}]/g, "").replace(/\s+/g, " ").trim(); return s.length > most ? s.slice(0, most - 1).replace(/\s+\S*$/, "") + " …" : s; };

//<de
function planQuestion() {
  const r = rested(), all = [...new Map(Object.values(catalog()).flat().map(e => [e.id, e])).values()].filter(e => !OLD.includes(e.id) && !TAUGHT.includes(e.id) && (!ASKED.includes(e.id) || goal().some(m => e.m.includes(m)))), min = goalMin(), old = (planOf().aiTurn?.day === H.day && planOf().aiTurn.old) || [];
  const each = (e, n) => Math.round((secondsOf(e, n) * paceOf()) / 60);
  return `[Automatische Anfrage aus meiner App Muskel Figur: Trainingsvorschlag für heute, ${H.day}]
Stelle mir ein Krafttraining zusammen, das etwa ${min} Minuten dauert. Nimm dafür nur die Daten aus dieser Nachricht, schreib keine Datei und benutze keine Werkzeuge. Antworte nur mit einem Block, der mit \`\`\`plan beginnt, mit JSON darin:
\`\`\`plan
{"kurz":"Worum es heute geht und warum, höchstens 140 Zeichen","uebungen":[{"id":"katze-kuh","saetze":2,"grund":"höchstens 60 Zeichen"}]}
\`\`\`
Regeln:
- Nur Übungen aus der Liste unten, mit ihrer id, jede höchstens einmal, in der Reihenfolge des Trainings.
- Zuerst ${min >= 60 ? "2 lockere Übungen" : "1 lockere Übung"} zum Aufwärmen, am liebsten am Boden und nicht jedes Mal dieselben. Dann die großen Kraftübungen (Beine, Drücken, Ziehen), danach kleinere, dann 1 bis 2 für den Bauch${min >= 60 ? ", zum Schluss höchstens eine Dehnung" : ""}. Es muss vor allem Krafttraining sein.
- Höchstens eine von ${HEAVY.join(", ")}.
- Höchstens ${HAND_MOST} von ${HAND.join(", ")}, mit je 2 Sätzen: Sie sind nur mit wenig Gewicht gedacht.
- Muskeln mit 0 oder 1 Tag Pause nur, wenn sonst nichts passt. Bevorzuge Muskeln mit langer Pause und wenig Sätzen in 7 Tagen.
- 2 bis 4 Sätze je Übung. Die Minuten zusammen sollen zwischen ${min - 8} und ${min + 8} liegen. Die Liste nennt die Minuten für 3 und für 4 Sätze.
- Gewichte und Wiederholungen rechnet die App aus, schreib keine.${EN ? " Schreib kurz und grund auf Englisch." : ""} Steht in meinen Bemerkungen etwas von Schmerzen, lass Übungen für diese Stelle weg.${goal().length ? `\n- Heute möchte ich vor allem diese Muskeln trainieren: ${namesOf(goal())}.${ui.only ? " Nimm nur Übungen dafür." : ""}` : ""}${old.length ? `\n- Diesen Vorschlag möchte ich nicht, nimm möglichst andere Übungen: ${old.join(", ")}.` : ""}

MUSKELN: Tage Pause, Sätze in 7 Tagen
${ALL.map(m => `- ${NAMES[m]}: ${r[m].days == null ? "mehr als 30" : r[m].days}, ${num(Math.round(r[m].sets * 2) / 2)}`).join("\n")}

ÜBUNGEN: id | Name | Muskeln, der wichtigste zuerst | Minuten für 3 und 4 Sätze | zuletzt
${all.map(e => { const o = lastOf(e.id); return `${e.id} | ${e.n} | ${e.m.length ? e.m.map(m => NAMES[m]).join(", ") : COOL.includes(e.id) ? "Dehnung" : "locker" + (FLOOR_WARM.includes(e.id) ? ", am Boden" : "")} | ${each(e, 3)} und ${each(e, 4)} | ${o ? `${dateOf(o.at)}: ${setsText({ ...e, sets: o.sets })}` : "noch nie"}`; }).join("\n")}

LETZTE TRAININGS
${S.log.slice(0, 8).map(x => `- ${dateOf(x.start)}: ${x.min} min${(x.ex || []).length ? ". " + x.ex.map(e => e.n + (e.note ? ` (Bemerkung: ${e.note})` : "")).join("; ") : x.sel.length ? ", " + namesOf(x.sel) : ""}`).join("\n") || "- noch keine"}`;
}
//de>

// The answer as a plan, or null. Unknown and doubled exercises are left out, sets stay within 1 and 4, and the time is brought near to what the person wants.
function readPlan(text) {
  const block = /```\s*(?:plan|json)?\s*([\s\S]*?)```/i.exec(text)?.[1] ?? text, from = block.indexOf("{"), to = block.lastIndexOf("}"); let o; try { o = JSON.parse(block.slice(from, to + 1)); } catch { return null; }
  let list = []; const sets = {}, why = {}; let heavy = 0, hand = 0;
  for (const u of (Array.isArray(o?.uebungen) ? o.uebungen : []).slice(0, 20)) {
    const e = u && (exercise(String(u.id ?? "").trim().toLowerCase()) || namedExercise(String(u.name ?? u.id ?? ""))); if (!e || list.includes(e) || list.some(x => x.id === e.id) || OLD.includes(e.id) || TAUGHT.includes(e.id) || ASKED.includes(e.id) && !goal().some(m => e.m.includes(m)) || HEAVY.includes(e.id) && heavy++ || HAND.includes(e.id) && hand++ >= HAND_MOST) continue;
    list.push(e); sets[e.id] = Math.max(1, Math.min(HAND.includes(e.id) ? 2 : e.m.length ? 4 : 3, Math.round(+u.saetze) || (e.m.length ? 3 : 2))); const g = bare(u.grund, 70); if (g) why[e.id] = g;
  }
  const only = goal().length && ui.only, strong = list.filter(e => e.m.length).length; if (strong < (only ? 1 : 4)) return null;
  // Too short: the best that the app itself would take, for muscles that have rested.
  if (!only) for (const e of dayOf().list.filter(e => e.m.length && !tired(e.m[0]))) { if (minutesOf(list, sets) >= goalMin() - 12) break; if (!list.some(x => x.id === e.id || x.m[0] === e.m[0] || HEAVY.includes(x.id) && HEAVY.includes(e.id) || HAND.includes(x.id) && HAND.includes(e.id))) { list.push(e); sets[e.id] = HAND.includes(e.id) ? 2 : 3; } }
  const d = only ? { list, sets, min: minutesOf(list, sets) } : fitTime(inOrder(list), sets, goalMin(), list.filter(e => goal().includes(e.m[0])));
  return { ...d, why, main: d.list.filter(e => e.m.some((m, i) => !i && goal().includes(m))), short: bare(o.kurz, 160), by: "ki" };
}
const PLANS = new Map();
function aiDay() { // the plan of the AI, if it is the one for now
  if (!aiOn() || ui.past || AI.key !== aiKey() || !AI.text) return null; const k = AI.key + AI.at + (planOf().norest ? 1 : 0) + JSON.stringify(planOf().rests || 0) + S.own.length;
  if (!PLANS.has(k)) { if (PLANS.size > 10) PLANS.clear(); PLANS.set(k, readPlan(AI.text)); } return PLANS.get(k);
}
// Asked by itself once for each state: day, length and chosen muscles, but not on a day that already had its training. After an error only by a tap, or after a while.
function askAi(now) {
  if (!aiOn() || AI.busy || S.start || taken() || edited() && !now || ui.past) return; const key = aiKey();
  if (!now && !aiTurn() && S.log[0] && daysAgo(S.log[0].start) === 0) return;
  if (!now && (AI.key === key && (AI.text || AI.error && Date.now() - AI.at < 30 * 60000))) return;
  Phone.errandGo("plan", JSON.stringify({ model: C.model || (C.kind === "claw" ? "openclaw/default" : ""), ...(C.kind === "claw" ? { user: "muskel-figur-plan-" + H.day } : {}), messages: [{ role: "user", content: planQuestion() }] }), key); readAi();
}
// What stands above the list: where the suggestion comes from.
const aiLine = d => {
  if (d.by === "ki") return `<div class="card" style="display:block;background:var(--track);margin:8px 0"><b>Von deiner KI</b>${d.short ? `<div>${esc(d.short)}</div>` : ""}<div class="soft small">Gewichte und Wiederholungen rechnet die App. Die KI kann sich irren.</div></div>`;
  if (!aiOn() || edited()) return ""; const mine = AI.key === aiKey();
  if (AI.busy) return `<p class="small soft" role="status" style="padding-bottom:6px">${mine ? "Deine KI stellt gerade einen eigenen Vorschlag zusammen. Das kann ein paar Minuten dauern. Bis dahin steht hier der Vorschlag der App." : "Deine KI arbeitet noch an der letzten Anfrage."}</p>`;
  return mine && (AI.error || AI.text) ? `<div class="card" style="display:block;background:var(--track);margin:8px 0"><b>Kein Vorschlag von deiner KI</b><div class="soft" style="overflow-wrap:anywhere">${esc(AI.error || "Mit ihrer Antwort konnte die App nichts anfangen.")} Hier steht der Vorschlag der App.</div><button class="link" data-do="aiagain">Noch einmal fragen</button></div>` : "";
};
const aiSwitch = () => (aiCan() ? `<button class="card" role="switch" aria-checked="${aiOn()}" data-do="aitoggle" style="background:var(--track);margin:8px 0"><span class="grow"><b>Vorschläge von deiner KI</b><div class="soft">Dafür gehen Trainings und Bemerkungen an ${C.kind === "claw" ? "deinen Agenten" : "deinen Server"}.</div></span><span class="switch"></span></button>` : "");
const aiActs = {
  aiagain() { askAi(true); render(); }, aitoggle() { savePlan({ ai: !aiOn() }); render(); },
  mins(d) { Object.assign(ui, { day: null }); savePlan({ mins: +d.to }); render(); },
  // Another one at once from here, and where the AI is on, another one from it too.
  other() { const ids = shownDay().list.filter(e => e.m.length).map(e => e.id); Object.assign(ui, { day: null, turn: (ui.turn || 0) + 1, skip: [...ui.skip, ...ids].slice(-60) }); if (aiOn()) savePlan({ aiTurn: { day: H.day, n: aiTurn() + 1, old: ids } }); render(); },
};
