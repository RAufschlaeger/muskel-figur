// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
// THE DAY, new each time from what the person did before. For each muscle: how many days it had to rest, and how many sets it got in the last 7 days.
// Muscles of today and yesterday rest. The others are the more urgent, the longer they waited and the fewer sets they had. No fixed days, no end.
const WARM = ["chin-tucks", "wall-angels", "bws"], LIGHT = ["handgelenk", "seitheben", "face-pulls", "bizeps", "trizeps", "trizeps-ueberkopf", "butterfly", "reverse-butterfly"], HEAVY = ["kreuzheben", "rdl", "kniebeugen"];
const WEIGHT = { adduktoren: 0.25, rueckenU: 0.5, bauchS: 0.6, bauchO: 0.7, bauchU: 0.6, bizeps: 0.8, trizeps: 0.8, schulterV: 0.7, waden: 0.6, schienbein: 0.35 }, SETS = 10; // sets a week for each muscle
const ASKED = ["handgelenk", "schulterheben"]; // wrist and neck: only where the person chooses that muscle, never in the day's suggestion
const planOf = () => S.plan || {}, tipsOn = () => !planOf().off;
const savePlan = what => { read(); S.plan = { ...planOf(), ...what }; Phone.plan(JSON.stringify(S.plan)); };
const midnight = ms => new Date(ms).setHours(0, 0, 0, 0), daysAgo = ms => Math.round((midnight(Date.now()) - midnight(ms)) / 86400000);
const lifts = () => [...new Map(Object.values(catalog()).flat().map(e => [e.id, e])).values()].filter(e => e.m.length && !ASKED.includes(e.id));
const byId = () => Object.fromEntries(Object.values(catalog()).flat().map(e => [e.id, e]));
// How much each muscle had to do in a session: a set counts whole for the muscle that the exercise is for, and half for those that help.
const loads = (x, by = byId()) => { const got = {}; for (const e of x.ex || []) (by[e.id]?.m || []).forEach((m, i) => { got[m] = (got[m] || 0) + e.sets.length * (i ? 0.5 : 1); }); return got; };
// From 0 to 1, against the muscle that did the most; below 3 sets nothing is the full 1. Null where only muscles were noted, without sets.
const heatOf = x => { const l = loads(x), most = Math.max(...x.sel.map(m => l[m] || 0), 0); return most ? Object.fromEntries(x.sel.map(m => [m, (l[m] || 0.5) / Math.max(3, most)])) : null; };
const HEAT = [[254, 236, 200], [252, 172, 72], [222, 52, 38]]; // little, middle, much
const heatColor = u => { const v = Math.min(1, Math.max(0, u)) * 2, i = Math.min(1, Math.floor(v)); return `rgb(${HEAT[i].map((a, k) => Math.round(a + (HEAT[i + 1][k] - a) * (v - i))).join()})`; };
function rested() {
  const by = byId(), out = Object.fromEntries(ALL.map(m => [m, { days: null, sets: 0, direct: null }]));
  for (const x of S.log) {
    const ago = daysAgo(x.start), got = loads(x, by); if (ago > 30) break;
    for (const e of x.ex || []) { const m = by[e.id]?.m?.[0]; if (m) out[m].direct ??= ago; }
    for (const m of x.sel) got[m] ??= (x.ex || []).length ? 0 : 3; // only muscles were noted
    for (const m in got) { if (got[m] >= 1) out[m].days ??= ago; if (ago < 7) out[m].sets += got[m]; }
  }
  return out;
}
const urgency = (m, r) => (r.days != null && r.days < 2 ? 0 : (0.5 * Math.max(0, 1 - r.sets / SETS) + 0.5 * Math.min(r.days ?? 7, 7) / 7) * (WEIGHT[m] || 1));
function dayPlan(skip = []) {
  const rest = rested(), need = Object.fromEntries(ALL.map(m => [m, urgency(m, rest[m])])), out = [];
  while (out.length < 6) {
    let best = null, most = 0.12;
    for (const e of lifts()) {
      const first = e.m[0], old = lastOf(e.id), ago = old ? daysAgo(old.at) : 14;
      if (out.includes(e) || !need[first] || out.some(x => x.m[0] === first) || (HEAVY.includes(e.id) && out.some(x => HEAVY.includes(x.id))) || out.filter(x => groupsOf([x.m[0]])[0] === groupsOf([first])[0]).length > 1) continue;
      const score = e.m.reduce((t, m, i) => t + (need[m] ? need[m] * (i ? 0.3 : 1) : -0.12), 0) // what it reaches, less what still rests
        + ((rest[first].direct ?? 9) >= 5 ? 0.3 : 0) * (WEIGHT[first] || 1) // a muscle that had no exercise of its own for days
        + Math.min(ago, 14) / 14 * 0.35 - (LATER[e.id] || 0) / 4 - (skip.includes(e.id) ? 0.6 : 0); // turns between exercises for the same muscle
      if (score > most) { most = score; best = e; }
    }
    if (!best) break;
    out.push(best); best.m.forEach((m, i) => { need[m] *= i ? 0.6 : 0.3; });
  }
  return fillUp(out.sort((a, b) => HEAVY.includes(b.id) - HEAVY.includes(a.id) || b.m.length - a.m.length), skip);
}
// AT LEAST SIX. What is missing comes first from muscles that have rested (two exercises at most for the same one, one heavy lift), and where too few have, from the loose ones:
// those that warm up go to the front, stretches to the end. Muscles of today and yesterday are never used to fill up.
const LEAST = 6, CALM = ["chin-tucks", "wall-angels", "bws", "schulterkreisen", "dehnung", "kindhaltung"];
function fillUp(list, skip = []) {
  const rest = rested(), out = [...list], load = {}, has = id => out.some(x => x.id === id), tired = m => rest[m].days != null && rest[m].days < 2; for (const e of out) e.m.forEach((m, i) => { load[m] = (load[m] || 0) + (i ? 0.5 : 1); });
  while (out.length < LEAST) {
    let best = null, most = -9;
    for (const e of lifts()) {
      const first = e.m[0], old = lastOf(e.id); if (has(e.id) || tired(first) || out.filter(x => x.m[0] === first).length > 1 || HEAVY.includes(e.id) && out.some(x => HEAVY.includes(x.id))) continue;
      const score = urgency(first, rest[first]) + Math.min(old ? daysAgo(old.at) : 14, 14) / 14 * 0.35 - (load[first] || 0) * 0.5 - e.m.slice(1).reduce((t, m) => t + (tired(m) ? 0.3 : (load[m] || 0) * 0.08), 0) - (LATER[e.id] || 0) / 4 - (skip.includes(e.id) ? 0.6 : 0);
      if (score > most) { most = score; best = e; }
    }
    if (!best) break;
    out.push(best); best.m.forEach((m, i) => { load[m] = (load[m] || 0) + (i ? 0.5 : 1); });
  }
  const calm = CALM.filter(id => !out.some(e => e.id === id)).map(exercise).filter(Boolean).slice(0, Math.max(0, LEAST - out.length)), first = calm.filter(e => WARM.includes(e.id));
  return [...first, ...out, ...calm.filter(e => !first.includes(e))];
}
// For the chosen muscles: their exercises, and up to six what goes with them (more), unless the person wants only the chosen ones.
const forGoal = () => { const p = plan(), all = p.list.length && !ui.only ? fillUp(p.list) : p.list; return { ...p, list: [...p.list, ...all.filter(e => !p.list.includes(e))], more: all.filter(e => !p.list.includes(e)) }; };
const suggested = () => (goal().length ? forGoal().list : daily());
const waited = e => { const r = rested()[e.m[0]]; return !e.m.length ? "Beweglichkeit" : NAMES[e.m[0]] + (r.days == null ? ", lange nicht trainiert" : `, zuletzt vor ${r.days} Tagen`); };

// TAKEN OVER: plan.today = {ids, at, head}. It holds for the day, or until a session that began after it is over.
const taken = () => { const t = planOf().today; return t && tipsOn() && !S.log.some(x => x.start > t.head) && (S.start || daysAgo(t.at) === 0) ? t.ids.map(exercise).filter(Boolean) : null; };
// The person may take muscles out of the day's suggestion or add some (ui.day), before taking it over.
const daily = () => { if (ui.day && ui.dayOf === H.day + S.log.length) return ui.day.map(exercise).filter(Boolean); return dayPlan(ui.skip); };
const restWords = () => { const n = S.log.filter(x => daysAgo(x.start) < 7).length, ago = S.log[0] ? daysAgo(S.log[0].start) : 9; return `${n === 1 ? "1 Training" : n + " Trainings"} in den letzten 7 Tagen. ` + (!dayPlan().some(e => e.m.length) ? "Deine Muskeln erholen sich noch. Heute passt lockere Beweglichkeit." : ago === 1 ? "Was gestern dran war, bekommt Pause." : ago === 0 ? "Was heute schon dran war, bekommt Pause." : ""); };

// What to aim for: first more reps at the same weight, from 8 to 12, and once all 3 sets reach 12, a little more weight.
function target(e) {
  if (!tipsOn() || ui.past || e.k === "m") return null;
  const old = lastOf(e.id), step = LIGHT.includes(e.id) ? 1 : 2.5;
  if (e.k === "s") { const s = old ? Math.min(60, Math.min(...old.sets.map(x => x.s)) + 5) : 30; return { set: { s }, text: `3 × ${s} s` }; }
  if (!old && e.id === "handgelenk") return { set: { r: 10, w: 0 }, text: "3 × 10 ohne Gewicht" };
  const lift = old ? Math.max(...old.sets.map(x => x.w || 0)) : 0;
  if (e.k === "r" || (old && !lift)) { const r = old ? Math.min(15, Math.min(...old.sets.map(x => x.r)) + 1) : 10; const more = e.k === "w" && r >= 12 && guess(e)?.w; return { set: { r, ...(e.k === "w" ? { w: 0 } : {}) }, text: `3 × ${r} Wdh.`, ...(more ? { why: `Ohne Gewicht wird es leicht. Mit Gewicht etwa ${num(more)} kg, geschätzt.` } : {}) }; }
  const start = !old && guess(e); if (start) return { set: { r: 10, w: start.w }, text: start.w ? `3 × 10 mit ${num(start.w)} kg, geschätzt` : "3 × 10 ohne Gewicht", why: guessWhy(e, start) };
  if (!old) return { set: { r: 10, w: 0 }, text: "3 × 8 bis 12 Wdh.", why: "Nimm ein Gewicht, bei dem am Ende noch etwa 2 saubere Wiederholungen gehen." };
  const top = old.sets.filter(x => (x.w || 0) === lift), low = Math.min(...top.map(x => x.r)), say = (r, w, why) => ({ set: { r, w }, text: `3 × ${r} mit ${num(w)} kg`, why }), less = w => Math.max(step, Math.round(w / step) * step);
  if (daysAgo(old.at) > 21) return say(8, less(lift * 0.9), "Nach mehr als 3 Wochen Pause etwas leichter.");
  if (low >= 12 && top.length >= 3) return say(8, lift + step, "Alle 3 Sätze mit 12 geschafft, also etwas mehr Gewicht.");
  if (low < 6) return say(8, less(lift - step), "Letztes Mal war es sehr schwer, also etwas leichter.");
  return say(Math.max(8, Math.min(12, low + 1)), lift, low >= 12 ? "Schaffst du 3 Sätze mit 12, steigt das Gewicht." : "Eine Wiederholung mehr als letztes Mal.");
}
