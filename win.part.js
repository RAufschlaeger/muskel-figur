// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
// WINS AND NUDGES. What the person reached is worked out from the entries each time; kept are only what was already celebrated (seen) and what cannot be worked out later (kept).
// Celebrated are training, movement and habits. Never weight, food or remedies: more or less of those is no success in itself.
const STEPS_TO = { sessions: [1, 5, 10, 25, 50, 75, 100, 150, 200, 250, 300, 400, 500, 750, 1000], weeks: [2, 3, 4, 6, 8, 12, 16, 20, 26, 39, 52, 78, 104], kg: [1000, 5000, 10000, 25000, 50000, 100000, 250000, 500000, 1000000], habit: [3, 7, 14, 30, 60, 100] };
let W = { seen: [], kept: [], goal: 3, on: true, nudge: 17, agent: true }, winSig = "", nudgeSent = null;
const readWins = () => { W = { seen: [], kept: [], goal: 3, on: true, nudge: 17, agent: true, ...JSON.parse(Phone.wins()) }; };
const saveWins = what => { readWins(); Object.assign(W, what); const { seen, kept, goal, on, nudge, agent, since } = W; Phone.put("wins", JSON.stringify({ seen, kept: kept.slice(0, 200), goal, on, nudge, agent, since })); };
const trainedAt = () => [...S.log.map(x => x.start), ...strong().filter(x => !logged(x)).map(x => x.at)].sort((a, b) => a - b);
const mondayFor = ms => { const d = dayKey(ms); return shift(d, -((new Date(dayMs(d)).getDay() + 6) % 7)); };
const byWeek = all => { const m = new Map(); for (const t of all) { const k = mondayFor(t); m.set(k, [...(m.get(k) || []), t]); } return m; };
const kilos = n => Math.round(n).toLocaleString(LOC) + " kg";
function weekStreak(all) { // how many weeks in a row reached the goal, up to this one or the last
  const w = byWeek(all), full = k => (w.get(k)?.length || 0) >= W.goal; let k = mondayOf(0), n = 0; if (!full(k)) k = shift(k, -7); while (full(k)) { n++; k = shift(k, -7); } return n;
}
function winsNow() {
  const all = trainedAt(), out = [], add = (id, at, icon, title, text) => out.push({ id, at, icon, title, text }), now = Date.now();
  for (const n of STEPS_TO.sessions) if (all[n - 1]) add(`count-${n}`, all[n - 1], "star", n === 1 ? "Dein erstes Training" : `${n}. Training`, n === 1 ? "Der Anfang ist gemacht." : `So viele Krafttrainings stehen jetzt in deinem Verlauf.`);
  let run = 0, before = null; for (const [k, l] of [...byWeek(all)].sort((a, b) => a[0].localeCompare(b[0]))) {
    if (l.length < W.goal) { run = 0; before = k; continue; } run = before && shift(before, 7) === k && run ? run + 1 : 1; before = k; const at = l[W.goal - 1];
    add(`week-${k}`, at, "check", "Wochenziel geschafft", workouts(W.goal) + " in dieser Woche."); if (STEPS_TO.weeks.includes(run)) add(`streak-${run}-${k}`, at, "star", `${run} Wochen in Folge`, "So lange erreichst du dein Wochenziel schon ohne Unterbrechung.");
  }
  all.forEach((t, i) => { const days = i ? Math.round((t - all[i - 1]) / 86400000) : 0; if (days >= 14) add(`back-${t}`, t, "body", "Wieder dabei", `Dein erstes Training nach ${days} Tagen. Fang ruhig leichter an.`); });
  let kg = 0; for (const x of [...S.log].reverse()) { const old = kg; kg += sum(x.ex || [], e => sum(e.sets, s => (s.r || 0) * (s.w || 0))); for (const n of STEPS_TO.kg) if (old < n && kg >= n) add(`moved-${n}`, x.start, "weight", kilos(n) + " bewegt", "Alle Sätze mit Gewicht zusammengerechnet."); }
  for (const b of bestsIn(0, now + 1)) add(`best-${b.id}-${b.at}`, b.at, "weight", "Neuer Bestwert", `${b.n}: ${b.text.replace("Neuer Bestwert: ", "")}`);
  for (const [k, title] of Object.entries({ Laufen: "Dein weitester Lauf", Radfahren: "Deine weiteste Radtour", Wandern: "Deine weiteste Wanderung", Schwimmen: "Deine weiteste Schwimmstrecke" })) { const l = F.sport.filter(x => x.d && kindOf(x) === k); if (l.length < 5) continue; const top = l.reduce((a, b) => (b.d > a.d ? b : a)); add(`far-${k}-${top.at}`, top.at, "heart", title, `${(top.d / 1000).toFixed(1).replace(".", DOT)} km.`); }
  return out;
}
// What only shows for a while is kept once it was seen.
function winsPassing() {
  const out = [], add = (id, at, icon, title, text) => out.push({ id, at, icon, title, text }), all = trainedAt(), [y, m] = H.day.split("-").map(Number), prev = new Date(y, m - 2, 1), now = strengthIn(y, m - 1), old = strengthIn(prev.getFullYear(), prev.getMonth());
  if (old >= 3 && now > old && all.length && dayKey(all.at(-1)).slice(0, 7) === H.day.slice(0, 7)) add(`month-${H.day.slice(0, 7)}`, all.at(-1), "history", `Mehr Trainings als im ${MONTHS[prev.getMonth()]}`, `Diesen Monat schon ${now}, im Monat davor ${old}.`);
  const year = Object.keys(F.days).filter(d => F.days[d].s && d > shift(H.day, -365)); if (year.length >= 30) for (const d of [H.day, shift(H.day, -1)]) { const v = F.days[d]?.s; if (v >= 8000 && year.every(o => o === d || F.days[o].s < v)) add(`steps-${d}`, dayMs(d), "body", "Dein schrittreichster Tag seit einem Jahr", `${v.toLocaleString(LOC)} Schritte.`); }
  const mon = mondayOf(1), week = span("s", mon, 7), four = span("s", shift(mon, -28), 28); if (week.length >= 5 && four.length >= 10 && avg(week) >= avg(four) * 1.2) add(`stepsweek-${mon}`, dayMs(mondayOf(0)), "body", "Mehr unterwegs", `Letzte Woche ${show1("s", avg(week))} Schritte am Tag, ${Math.round((avg(week) / avg(four) - 1) * 100)} % mehr als in den 4 Wochen davor.`);
  let n = 0, d = H.day; if (!(Q.done[d] || []).length) d = shift(d, -1); while ((Q.done[d] || []).length) { n++; d = shift(d, -1); } const top = STEPS_TO.habit.filter(x => x <= n).at(-1); if (top) add(`habit-${top}-${shift(d, 1)}`, Date.now(), "check", `${top} Tage Haltung in Folge`, "Jeden Tag mindestens eine Gewohnheit abgehakt.");
  return out;
}
const winList = () => [...winsNow(), ...W.kept].sort((a, b) => b.at - a.at);

// Each time something may have changed: what is new and fresh is celebrated, once.
function checkWins() {
  if (ui.cam) return; const fresh = JSON.parse(Phone.freshWins()), sig = [S.log.length, S.log[0]?.start, S.log[0]?.min, sum(S.log, x => sum(x.ex || [], e => e.sets.length)), H.day, F.at, F.sport.length, (Q.done[H.day] || []).length, W.goal, W.on].join();
  if (sig === winSig && !fresh.length) return; winSig = sig; readWins();
  const first = !W.since, seen = new Set(W.seen), news = [...winsNow(), ...winsPassing()].filter(w => !seen.has(w.id)), passing = news.filter(w => /^(month|steps|stepsweek|habit)-/.test(w.id)), sent = fresh.filter(w => w.by && !seen.has(w.id));
  if (news.length || fresh.length || first) saveWins({ since: W.since || Date.now(), seen: [...new Set([...W.seen, ...news.map(w => w.id), ...fresh.map(w => w.id)])], kept: [...sent, ...passing, ...W.kept].sort((a, b) => b.at - a.at) });
  if (first) { if (news.length > 1) celebrate([{ icon: "star", title: "Deine ersten Erfolge", text: `${news.length} Erfolge aus deinem bisherigen Verlauf sind schon eingetragen. Ab jetzt feiert die App jeden neuen.` }]); return; }
  const show = news.filter(w => W.on && w.at > Date.now() - 3 * 86400000 && !fresh.some(f => f.id === w.id)); celebrate([...sent.filter(() => W.on), ...rank(show)]);
}
const rank = l => { const order = ["count", "streak", "best", "week", "month", "back", "moved", "far", "steps", "stepsweek", "habit"]; return [...l].sort((a, b) => order.indexOf(a.id.split("-")[0]) - order.indexOf(b.id.split("-")[0])); };
const winOnce = (w, keep) => { readWins(); if (W.seen.includes(w.id)) return; saveWins({ seen: [...W.seen, w.id], ...(keep ? { kept: [w, ...W.kept] } : {}) }); if (W.on) celebrate([w]); };

// The card in front of everything, with what fell together. During a training it goes by itself.
let popped = [], popTimer = 0;
const celebrate = l => { if (!l.length) return; popped = [...popped, ...l]; popWins(); };
function popWins() {
  const el = document.getElementById("cheer"), typing = /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName) && document.activeElement.type !== "range"; if (!el || !el.hidden || !popped.length || ui.cam || ui.setup || typing && !S.start) return;
  const [w, ...more] = popped; popped = []; const colors = ["var(--accent)", "var(--ink)", "var(--muscle)"];
  el.innerHTML = `<div class="confetti" aria-hidden="true">${w.art === "anstoss" ? "" : Array.from({ length: 36 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:${colors[i % 3]};animation-delay:${(i % 9) * 0.09}s;animation-duration:${2 + (i % 5) * 0.35}s;--turn:${(i % 2 ? 1 : -1) * (200 + i * 23)}deg"></i>`).join("")}</div>
    <div class="cheerbox"><span class="medal">${icon(ICONS[w.icon] ? w.icon : "star")}</span><h2 id="cheert">${esc(w.title)}</h2><p>${esc(w.text)}</p>${w.by ? '<p class="soft small">Von deinem Agenten</p>' : ""}
      ${more.length ? `<ul>${more.slice(0, 4).map(m => `<li><b>${esc(m.title)}</b> ${esc(m.text)}</li>`).join("")}${more.length > 4 ? `<li>und ${more.length - 4} weitere</li>` : ""}</ul>` : ""}<button class="main" data-cheer="1">Weiter</button></div>`;
  el.hidden = false; Phone.buzz(); clearTimeout(popTimer); if (S.start) popTimer = setTimeout(closeWin, 7000); else el.querySelector("button").focus({ preventScroll: true });
}
const closeWin = () => { const el = document.getElementById("cheer"); clearTimeout(popTimer); if (!el || el.hidden) return false; el.hidden = true; el.innerHTML = ""; return true; };

// A block ```feier of the agent: only words, short ones, and nothing about weight or food.
const NO_CHEER = /(abgenommen|abnehm|abnahme|zunehm|kilo weniger|kalori|schlank|diät|fasten|figur|tablette|medikament|dosis|lost weight|lose weight|weight loss|gain weight|calorie|slim|\bdiet|fasting|tablet|medication|\bdose)/i;
function readCheer(json) { let o; try { o = JSON.parse(json); } catch { return null; } const clean = (t, n) => String(t ?? "").replace(/[*_`#<>]/g, "").replace(/\s+/g, " ").trim().slice(0, n), title = clean(o?.titel, 60), text = clean(o?.text, 200); return !title || NO_CHEER.test(title + " " + text) || /https?:|www\./i.test(title + text) ? null : { title, text, icon: "star", by: "agent", ...(o.art === "anstoss" ? { art: "anstoss" } : {}) }; }
//<de
const CHEER_RULES = "Hat die Person etwas Besonderes geschafft oder sich gesteigert, darfst du das feiern: Hänge höchstens einen Block an, der mit ```feier beginnt, mit JSON darin: {\"titel\":\"höchstens 40 Zeichen\",\"text\":\"höchstens 140 Zeichen\"}. Für einen kleinen Anstoß statt eines Erfolgs ergänze \"art\":\"anstoss\". Die App blendet ihn ein. Nimm nur, was wirklich in den Daten oder ihrer Nachricht steht, und nichts, was schon unter ERFOLGE steht. Feiere nie Gewicht, Aussehen, Essen, Tabletten oder Training trotz Schmerzen, und mach kein schlechtes Gewissen.";
//de>
const cheerFromChat = () => { const m = C.msgs.at(-1); if (!W.agent || m?.r !== "assistant" || Date.now() - m.at > 3600000) return; const x = pieces(m.t).find(y => y.cheer != null), w = x && readCheer(x.cheer); if (w) winOnce({ ...w, id: "agent-" + m.at, at: m.at }, true); };
//<de
const winFacts = () => { const l = winList().slice(0, 8), n = byWeek(trainedAt()).get(mondayOf(0))?.length || 0; return `ZIEL: ${workouts(W.goal)} pro Woche, diese Woche ${n}.${l.length ? "\nERFOLGE, schon gefeiert: " + l.map(w => `${w.title} (${dateOf(w.at)}) ${w.text}`).join("; ") : ""}`; };
//de>

// The nudges of the next days. The phone shows one only if no training came in between (Cheer.java).
function nudgePlan() {
  if (!W.nudge) return []; const all = trainedAt(), out = [], last = all.at(-1) || 0, at = d => new Date(dayMs(d)).setHours(W.nudge, 0, 0, 0); if (!last) return [];
  const next = STEPS_TO.sessions.find(n => n > all.length), far = next - all.length, extra = far <= 5 ? `Und noch ${far} bis zu deinem ${next}. Training.` : "Dein Tagesvorschlag steht in der App bereit.";
  for (const mon of [mondayOf(0), shift(mondayOf(0), 7)]) {
    const left = W.goal - (byWeek(all).get(mon)?.length || 0), end = shift(mon, 6); if (left <= 0) continue;
    let d = shift(end, -Math.min(5, left)); while (d <= end && (at(d) <= Date.now() || d === dayKey(last))) d = shift(d, 1);
    if (d <= end && Math.round((dayMs(end) - dayMs(d)) / 86400000) + 1 >= left) out.push({ at: at(d), title: left === 1 ? "Noch 1 Training bis zum Wochenziel" : `Noch ${left} Trainings bis zum Wochenziel`, text: extra });
  }
  const quiet = at(dayKey(last + 7 * 86400000)); if (quiet > Date.now() && !out.some(n => Math.abs(n.at - quiet) < 2.5 * 86400000)) out.push({ at: quiet, title: "Lust auf eine kurze Einheit?", text: "Dein letztes Training ist eine Woche her. 20 Minuten reichen für den Wiedereinstieg." });
  return out.sort((a, b) => a.at - b.at);
}
const planNudges = () => { const j = JSON.stringify({ head: S.log[0]?.start || 0, list: nudgePlan() }); if (j !== nudgeSent) { nudgeSent = j; Phone.nudges(j); } };
const winTick = () => { cheerFromChat(); checkWins(); planNudges(); popWins(); };

const goalLine = () => { const n = byWeek(trainedAt()).get(mondayOf(0))?.length || 0; return n >= W.goal ? `Wochenziel geschafft, ${n} von ${W.goal}` : `Diese Woche ${n} von ${W.goal}`; };
function winPage() {
  const all = trainedAt(), n = byWeek(all).get(mondayOf(0))?.length || 0, run = weekStreak(all), list = winList(), next = STEPS_TO.sessions.find(x => x > all.length);
  return `<div class="page"><h2>Verlauf</h2>${logSeg()}
    <div class="card" style="display:block"><div class="top"><b class="grow">${n >= W.goal ? "Wochenziel geschafft" : `Noch ${W.goal - n} bis zum Wochenziel`}</b>${run > 1 ? `<span class="accent">${run} Wochen in Folge</span>` : ""}</div><div class="goal" role="img" aria-label="${n} von ${W.goal} Trainings">${Array.from({ length: Math.max(W.goal, n) }, (_, i) => `<i class="${i < n ? "on" : ""}">${i < n ? icon("check") : ""}</i>`).join("")}</div>
      <div class="top"><span class="grow soft">Ziel pro Woche</span><button class="disc" style="background:var(--track)" data-do="goalset" data-by="-1" aria-label="Ein Training weniger">${icon("minus")}</button><b style="min-width:20px;text-align:center">${W.goal}</b><button class="disc" style="background:var(--track)" data-do="goalset" data-by="1" aria-label="Ein Training mehr">${icon("add")}</button></div></div>
    ${next ? `<div class="card" style="display:block"><div class="top"><span class="grow">Bis zum <b>${next}. Training</b></span><span class="soft">${all.length} von ${next}</span></div><div class="way"><i style="width:${all.length / next * 100}%"></i></div></div>` : ""}
    ${list.length ? `<div>${list.slice(0, ui.winAll ? 999 : 12).map(w => `<div class="row"><span class="medal small">${icon(ICONS[w.icon] ? w.icon : "star")}</span><span class="grow"><b>${esc(w.title)}</b><div class="soft">${esc(w.text)}${w.by ? " Von deinem Agenten." : ""}</div></span><span class="soft small">${dateOf(w.at, new Date(w.at).getFullYear() !== +H.day.slice(0, 4))}</span></div>`).join("")}</div>${list.length > 12 && !ui.winAll ? `<button class="second" data-do="winall">Alle ${list.length} zeigen</button>` : ""}` : '<p class="soft">Hier sammeln sich deine Erfolge, zum Beispiel neue Bestwerte und erreichte Wochenziele.</p>'}
    <button class="card" role="switch" aria-checked="${W.on}" data-do="winset" data-key="on"><span class="grow"><b>Erfolge feiern</b><div class="soft">Blendet neue Erfolge ein, auch als Mitteilung.</div></span><span class="switch"></span></button>
    ${agent() === "claw" ? `<button class="card" role="switch" aria-checked="${W.agent}" data-do="winset" data-key="agent"><span class="grow"><b>Vorschläge vom Agenten</b><div class="soft">Er darf Erfolge feiern und Anstöße geben, höchstens einmal am Tag von sich aus.</div></span><span class="switch"></span></button>` : ""}
    <h3>Anstoß, wenn das Wochenziel näher rückt</h3><div class="seg four" style="flex:none">${[[0, "Aus"], [12, "12 Uhr"], [17, "17 Uhr"], [19, "19 Uhr"]].map(([h, t]) => `<button data-do="nudgeat" data-to="${h}" aria-pressed="${W.nudge === h}">${t}</button>`).join("")}</div>
    <p class="soft small">Gefeiert werden Training, Bewegung und Gewohnheiten, nie Gewicht oder Einnahme.</p></div>${tabs()}`;
}
const winActs = {
  goalset(d) { saveWins({ goal: Math.max(1, Math.min(7, W.goal + +d.by)) }); const l = winsNow().map(w => w.id); saveWins({ seen: [...new Set([...W.seen, ...l])] }); render(); }, winall() { ui.winAll = true; render(); },
  winset(d) { saveWins({ [d.key]: !W[d.key] }); render(); }, nudgeat(d) { saveWins({ nudge: +d.to }); render(); },
};
