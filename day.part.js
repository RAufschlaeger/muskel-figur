// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
// THE SUGGESTION AS A WHOLE TRAINING: loose exercises on the floor, then the big lifts, then smaller ones, the belly, and a stretch at the end, for as long as the person wants to train.
// It is worked out here on the phone. Where the person's own AI is connected, it may make one of its own (ai.part.js); this one is there until it answers, and where it does not.
const BIG = { legs: ["kniebeugen", "beinpresse", "ausfallschritt", "kreuzheben", "rdl", "hip-thrust"], push: ["incline-bank", "incline-kh", "floor-press", "schulterdruecken"], pull: ["rudern", "kabelzug"] }, bigOnes = Object.values(BIG).flat();
const FLOOR_WARM = ["katze-kuh", "vierfuessler", "knie-brust"], OTHER_WARM = ["bws", "schulterkreisen", "chin-tucks", "wall-angels"], WARM = [...FLOOR_WARM, ...OTHER_WARM], COOL = ["kindhaltung", "dehnung"];
const LENGTHS = [45, 60, 80, 100], goalMin = () => planOf().mins || 80, core = e => GROUPS.Bauch.includes(e.m[0]);

// HOW LONG IT TAKES: 4 s for each repetition, a moment to get ready for each set, the break of the exercise, and the way to the next one with loading and a first light set.
const workOf = (e, set) => (e.k === "m" ? 60 * (set.m || 10) : (e.k === "s" || e.k === "h" ? set.s || 30 : 4 * (set.r || 10)) * (sided(e) ? 2 : 1)) + 20;
const switchOf = e => (HEAVY.includes(e.id) ? 300 : HAND.includes(e.id) ? 60 : e.k === "w" ? 180 : e.m?.length ? 60 : 30);
const secondsOf = (e, n, work = workOf(e, target(e)?.set || {})) => n * work + (n - 1) * (autoRest() ? restOf(e) : 60) + switchOf(e);
// Against what the person's own sessions took: the middle one of the last 8 with at least 10 sets. Within limits, because not everybody notes everything.
const PACE = new WeakMap();
function paceOf() {
  if (PACE.has(S.log)) return PACE.get(S.log); const by = byId(), all = [];
  for (const x of S.log) { if (all.length > 7 || daysAgo(x.start) > 90) break; const l = (x.ex || []).filter(e => by[e.id] && e.sets.length); if (l.length < 4 || sum(l, e => e.sets.length) < 10) continue; all.push(x.min * 60 / sum(l, e => secondsOf(by[e.id], e.sets.length, avg(e.sets.map(s => workOf(by[e.id], s)))))); }
  const mid = all.sort((a, b) => a - b)[all.length >> 1], pace = all.length < 3 ? 1 : Math.max(0.8, Math.min(1.3, mid)); PACE.set(S.log, pace); return pace;
}
const minutesOf = (list, sets) => sum(list, e => secondsOf(e, sets[e.id] ?? wantSets(e))) / 60 * paceOf();

// In the order of a training: loose ones first, the heavy lift, the other big ones, the small ones, the forearms (they are needed to hold on before), the belly, a stretch.
const placeOf = e => (!e.m.length ? (COOL.includes(e.id) ? 9 : 0) : core(e) ? 6 : HAND.includes(e.id) ? 5 : HEAVY.includes(e.id) ? 1 : bigOnes.includes(e.id) ? 2 : 4);
const inOrder = list => list.map((e, i) => [e, i]).sort((a, b) => placeOf(a[0]) - placeOf(b[0]) || a[1] - b[1]).map(x => x[0]);
// Sets are added or taken away until the time fits, then the last small exercise goes. What is for the chosen muscles (keep) stays.
function fitTime(list, sets, min, keep = []) {
  const time = () => minutesOf(list, sets), strong = () => list.filter(e => e.m.length), last = f => strong().reverse().find(f);
  for (let i = 0; i < 40 && time() > min + 4; i++) { const e = last(e => sets[e.id] > 3) || (strong().length > 4 && (last(e => !bigOnes.includes(e.id) && !core(e) && !HAND.includes(e.id) && !keep.includes(e)) || last(e => !HEAVY.includes(e.id) && !keep.includes(e)))) || last(e => sets[e.id] > 2); if (!e) break; if (sets[e.id] > 3 || strong().length <= 4 || keep.includes(e)) sets[e.id]--; else { list = list.filter(x => x !== e); delete sets[e.id]; } }
  for (let i = 0; i < 40 && time() < min - 4; i++) { const more = e => sets[e.id] < (HAND.includes(e.id) ? 2 : 4), e = strong().find(e => more(e) && !tired(e.m[0])) || strong().find(more); if (!e) break; sets[e.id]++; }
  return { list, sets, min: time() };
}
// skip: what was suggested before, the newest last. want: muscles that the person chose; only: nothing else besides.
function makeDay(skip, want, only, turn) {
  const min = goalMin(), pool = lifts(), out = [], sets = {}, need = Object.fromEntries(ALL.map(m => [m, urgency(m)])), used = {}, was = new Map(), direct = m => rested()[m].direct ?? 9;
  const ago = id => { if (!was.has(id)) { const o = lastOf(id); was.set(id, o ? Math.min(daysAgo(o.at), 14) : 14); } return was.get(id); }, again = id => { const i = skip.lastIndexOf(id), back = skip.length - i; return i < 0 ? 0 : back <= 14 ? 1.4 : back <= 28 ? 0.7 : 0.3; };
  const score = e => e.m.reduce((t, m, i) => t + (i ? (tired(m) ? -0.1 : 0.3 * need[m]) : need[m]), 0) + (direct(e.m[0]) >= 5 ? 0.3 : 0) * (WEIGHT[e.m[0]] || 1) + ago(e.id) / 14 * 0.35 - (LATER[e.id] || 0) / 4 - again(e.id) - (used[e.m[0]] || 0) * 0.4;
  const put = (e, n) => { out.push(e); sets[e.id] = n; e.m.forEach((m, i) => { used[m] = (used[m] || 0) + (i ? 0.5 : 1); need[m] *= i ? 0.6 : 0.3; }); };
  const pick = f => { let best = null, most = -99; for (const e of pool) { if (out.includes(e) || HEAVY.includes(e.id) && out.some(x => HEAVY.includes(x.id)) || !f(e)) continue; const s = score(e); if (s > most) { most = s; best = e; } } if (best) put(best, bigOnes.includes(best.id) && min >= 60 && !tired(best.m[0]) ? 4 : 3); return best; };
  const first = m => out.some(x => x.m[0] === m), group = e => groupsOf([e.m[0]])[0];
  const loose = [], main = [], day = Math.floor((midnight(Date.now()) + 12 * 3600000) / 86400000) + S.log.length + turn;
  if (!only) {
    const a = FLOOR_WARM[day % 3], b = day % 2 ? FLOOR_WARM[(day + 1) % 3] : OTHER_WARM[(day >> 1) % 4]; // mostly on the floor, and not the same every time
    for (const id of min >= 60 ? [a, b] : [a]) loose.push(exercise(id)); if (min >= 60) loose.push(exercise(COOL[day % 2])); for (const e of loose) sets[e.id] = 2;
  }
  // One for hand and forearm, the one that was not done for longest, if they had a day of rest.
  if (!only && min >= 60 && !want.length && !tired("unterarm")) { const l = HAND.map(exercise).filter(e => !ASKED.includes(e.id)), e = l.sort((a, b) => ago(b.id) - again(b.id) * 9 - ago(a.id) + again(a.id) * 9 || (l.indexOf(a) + day) % 4 - (l.indexOf(b) + day) % 4)[0]; put(e, 2); }
  if (want.length) { main.push(...plan(want, skip).list); for (const e of main) put(e, HAND.includes(e.id) ? 2 : bigOnes.includes(e.id) && min >= 60 && !tired(e.m[0]) ? 4 : 3); }
  else for (const k of ["legs", "push", "pull"]) pick(e => BIG[k].includes(e.id) && !tired(e.m[0]));
  if (!only) {
    for (let i = out.filter(core).length; i < (min >= 60 && day % 2 ? 2 : 1); i++) pick(e => core(e) && !first(e.m[0]) && !(want.length && tired(e.m[0])));
    const full = () => minutesOf([...loose, ...out], sets) >= min - 5 || out.length > 11;
    const steps = [e => !tired(e.m[0]) && !first(e.m[0]) && out.filter(x => group(x) === group(e)).length < 3, e => !tired(e.m[0]) && !(used[e.m[0]] >= 2), e => !first(e.m[0]), e => !(used[e.m[0]] >= 2)];
    for (const f of want.length ? steps.slice(0, 2) : steps) while (!full() && pick(e => !core(e) && f(e))); // rested muscles first, those of yesterday only where nothing else is left
  }
  const made = only ? { list: inOrder(out), sets } : fitTime(inOrder([...loose, ...out]), sets, min, main);
  return { ...made, min: minutesOf(made.list, made.sets), main: main.filter(e => made.list.includes(e)) };
}
// The same question gets the same answer without working it out again.
const MADE = new Map();
function dayOf(skip = ui.skip, want = goal()) {
  const k = JSON.stringify([H.day, want, skip, ui.only, ui.turn, goalMin(), planOf().rests, planOf().norest, planOf().body, S.own.length, S.log.length, S.log[0]?.start, sum(S.log, x => sum(x.ex || [], e => e.sets.length)), H.weights[0]?.kg, ui.past]);
  if (!MADE.has(k)) { if (MADE.size > 30) MADE.clear(); MADE.set(k, makeDay(skip, want, want.length > 0 && ui.only, ui.turn || 0)); } return MADE.get(k);
}
// WHAT THE CARD SHOWS: what the person changed by hand, else the plan of the AI, else the one from here.
const edited = () => !goal().length && ui.day && ui.dayOf === H.day + S.log.length;
function shownDay() {
  if (edited()) { const list = ui.day.map(exercise).filter(Boolean), sets = ui.daySets || {}; return { list, sets, min: minutesOf(list, sets), main: [], why: ui.dayWhy || {} }; }
  const own = aiDay(); return own || { ...dayOf(), why: {} };
}
const dayPlan = (skip = []) => dayOf(skip, []).list, suggested = () => shownDay().list, daily = () => (goal().length ? dayOf(ui.skip, []).list : suggested());
const forGoal = () => { const p = plan(), d = shownDay(), main = d.list.filter(e => e.m.some((m, i) => goal().includes(m) && (!i || d.main.includes(e)))); return { ...p, ...d, main, more: d.list.filter(e => !main.includes(e)) }; };
const planText = (e, n) => { const t = target(e); return t ? t.text.replace(/^3 ×/, n + " ×") : count(n, "Satz", "Sätze"); };
const lengthText = d => `Etwa ${Math.round(d.min / 5) * 5} Minuten, ${exercises(d.list.length)}, ${count(sum(d.list, e => d.sets[e.id] ?? wantSets(e)), "Satz", "Sätze")}`;
const restWords = d => {
  const n = S.log.filter(x => daysAgo(x.start) < 7).length, ago = S.log[0] ? daysAgo(S.log[0].start) : 9, strong = d.list.filter(e => e.m.length), still = strong.filter(e => tired(e.m[0])).length;
  return `${workouts(n)} in den letzten 7 Tagen. ` + (still > strong.length / 2 ? `Fast alles war ${ago ? "gestern" : "heute schon"} dran. Eine Pause ist jetzt genauso gut. Willst du trainieren, bleib etwas leichter.` : ago === 0 ? "Heute hast du schon trainiert, das wäre als Nächstes dran." : ago === 1 ? "Was gestern dran war, bekommt Pause." : "");
};
