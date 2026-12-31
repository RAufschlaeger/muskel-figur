// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
// WHAT EACH MUSCLE DID: how many days it had to rest, and how many sets it got in the last 7 days. The longer it waited and the fewer sets it had, the more urgent it is. No fixed days, no end.
const sided = e => SIDED.includes(e?.id) || !!e?.sided, perSide = e => (sided(e) ? " je Seite" : "");
const LIGHT = [...HAND, "seitheben", "face-pulls", "bizeps", "trizeps", "trizeps-ueberkopf", "butterfly", "reverse-butterfly"], HEAVY = ["kreuzheben", "rdl", "kniebeugen"];
const WEIGHT = { adduktoren: 0.25, rueckenU: 0.5, bauchS: 0.6, bauchO: 0.7, bauchU: 0.6, bizeps: 0.95, trizeps: 0.95, schulterV: 0.7, waden: 0.6, schienbein: 0.35 }, SETS = 10; // sets a week for each muscle
const ASKED = ["handgelenk", "schulterheben"]; // wrist and neck: only where the person chooses that muscle, never in the day's suggestion
const planOf = () => S.plan || {}, tipsOn = () => !planOf().off;
const savePlan = what => { read(); S.plan = { ...planOf(), ...what }; Phone.plan(JSON.stringify(S.plan)); };
const midnight = ms => new Date(ms).setHours(0, 0, 0, 0), daysAgo = ms => Math.round((midnight(Date.now()) - midnight(ms)) / 86400000);
const lifts = () => [...new Map(Object.values(catalog()).flat().map(e => [e.id, e])).values()].filter(e => e.m.length && !ASKED.includes(e.id) && !OLD.includes(e.id) && !HAND.includes(e.id));
const byId = () => Object.fromEntries(Object.values(catalog()).flat().map(e => [e.id, e]));
// How much each muscle had to do in a session: a set counts whole for the muscle that the exercise is for, and half for those that help.
const loads = (x, by = byId()) => { const got = {}; for (const e of x.ex || []) (by[e.id]?.m || []).forEach((m, i) => { got[m] = (got[m] || 0) + e.sets.length * (i ? 0.5 : 1); }); return got; };
// From 0 to 1, against the muscle that did the most; below 3 sets nothing is the full 1. Null where only muscles were noted, without sets.
const heatOf = x => { const l = loads(x), most = Math.max(...x.sel.map(m => l[m] || 0), 0); return most ? Object.fromEntries(x.sel.map(m => [m, (l[m] || 0.5) / Math.max(3, most)])) : null; };
const HEAT = [[254, 236, 200], [252, 172, 72], [222, 52, 38]]; // little, middle, much
const heatColor = u => { const v = Math.min(1, Math.max(0, u)) * 2, i = Math.min(1, Math.floor(v)); return `rgb(${HEAT[i].map((a, k) => Math.round(a + (HEAT[i + 1][k] - a) * (v - i))).join()})`; };
const RESTED = new WeakMap(); // worked out once for each state of the history
function rested() {
  if (RESTED.has(S.log)) return RESTED.get(S.log); const by = byId(), out = Object.fromEntries(ALL.map(m => [m, { days: null, sets: 0, direct: null }]));
  for (const x of S.log) {
    const ago = daysAgo(x.start), got = loads(x, by); if (ago > 30) break;
    for (const e of x.ex || []) { const m = by[e.id]?.m?.[0]; if (m) out[m].direct ??= ago; }
    for (const m of x.sel) got[m] ??= (x.ex || []).length ? 0 : 3; // only muscles were noted
    for (const m in got) { if (!out[m]) continue; if (got[m] >= 1) out[m].days ??= ago; if (ago < 7) out[m].sets += got[m]; }
  }
  RESTED.set(S.log, out); return out;
}
// A muscle of today or yesterday still rests: it only comes up where nothing else is left.
const tired = m => { const d = m && rested()[m].days; return d != null && d < 2; };
const urgency = m => { const r = rested()[m]; return (0.5 * Math.max(0, 1 - r.sets / SETS) + 0.5 * Math.min(r.days ?? 7, 7) / 7) * (WEIGHT[m] || 1) * (tired(m) ? 0.25 : 1); };
const waited = e => { const d = e.m.length && rested()[e.m[0]].days; return !e.m.length ? (COOL.includes(e.id) ? "Zum Ausklang" : "Zum Aufwärmen") : NAMES[e.m[0]] + (d == null ? ", lange nicht trainiert" : d === 0 ? ", heute schon trainiert" : d === 1 ? ", zuletzt gestern" : `, zuletzt vor ${d} Tagen`); };

// TAKEN OVER: plan.today = {ids, at, head}. It holds for the day, or until a session that began after it is over.
const taken = () => { const t = planOf().today; return t && tipsOn() && !S.log.some(x => x.start > t.head) && (S.start || daysAgo(t.at) === 0) ? t.ids.map(exercise).filter(Boolean) : null; };
// Hand and forearm, and whatever is held for a time with a weight: longer or more often first, and only then one kg more.
function lightTarget(e, old) {
  const hold = e.k === "h", f = hold ? "s" : "r", [least, top, by] = hold ? [20, 60, 5] : [12, 20, 1], w0 = old ? Math.max(...old.sets.map(x => x.w || 0)) : guess(e)?.w ?? 0, low = old ? Math.min(...old.sets.filter(x => (x.w || 0) === w0).map(x => x[f])) : 0, rose = low >= top, w = rose ? w0 + 1 : w0, n = !old ? (hold ? 30 : 15) : rose ? least + (hold ? 10 : 0) : Math.max(least, Math.min(top, low + by));
  if (e.id === "handgelenk" && !old) return { set: { r: 10, w: 0 }, text: "3 × 10 ohne Gewicht" };
  return { set: { [f]: n, w }, text: `3 × ${n}${hold ? " s" : ""}${perSide(e)}${w ? ` mit ${num(w)} kg${old ? "" : ", geschätzt"}` : !hold ? " Wdh." : ""}`, why: rose ? "Die Zeit oder Wiederholungen sind geschafft, also ein Kilo mehr." : old ? (hold ? "Erst länger halten, dann erst mehr Gewicht." : "Erst mehr Wiederholungen, dann erst mehr Gewicht.") : "Nimm wenig Gewicht. Es soll sich leicht anfühlen und nirgends kribbeln." };
}
// What to aim for: first more reps at the same weight, from 8 to 12, and once all 3 sets reach 12, a little more weight.
function target(e) {
  if (!tipsOn() || ui.past || e.k === "m") return null;
  const old = lastOf(e.id), still = tired(e.m?.[0]), step = LIGHT.includes(e.id) ? 1 : 2.5;
  if (e.k === "s") { const s = old ? Math.min(60, Math.min(...old.sets.map(x => x.s)) + 5) : 30; return { set: { s }, text: `3 × ${s} s${perSide(e)}` }; }
  if (e.k === "h" || HAND.includes(e.id) && e.k === "w" && (!old || old.sets.some(x => x.w))) return lightTarget(e, old);
  if (!old && e.id === "handgelenk") return { set: { r: 10, w: 0 }, text: "3 × 10 ohne Gewicht" };
  const lift = old ? Math.max(...old.sets.map(x => x.w || 0)) : 0;
  if (e.k === "r" || (old && !lift)) { const r = old ? Math.min(15, Math.min(...old.sets.map(x => x.r)) + 1) : 10; const more = e.k === "w" && r >= 12 && guess(e)?.w; return { set: { r, ...(e.k === "w" ? { w: 0 } : {}) }, text: `3 × ${r}${perSide(e) || " Wdh."}`, ...(more ? { why: `Ohne Gewicht wird es leicht. Mit Gewicht etwa ${num(more)} kg, geschätzt.` } : {}) }; }
  const start = !old && guess(e); if (start) return { set: { r: 10, w: start.w }, text: start.w ? `3 × 10${perSide(e)} mit ${num(start.w)} kg, geschätzt` : `3 × 10${perSide(e)} ohne Gewicht`, why: guessWhy(e, start) };
  if (!old) return { set: { r: 10, w: 0 }, text: `3 × 8 bis 12${perSide(e) || " Wdh."}`, why: "Nimm ein Gewicht, bei dem am Ende noch etwa 2 saubere Wiederholungen gehen." };
  const top = old.sets.filter(x => (x.w || 0) === lift), low = Math.min(...top.map(x => x.r)), say = (r, w, why) => ({ set: { r, w }, text: `3 × ${r}${perSide(e)} mit ${num(w)} kg`, why }), less = w => Math.max(step, Math.round(w / step) * step);
  if (still && old.at > Date.now() - 21 * 86400000) return say(Math.max(8, Math.min(12, low)), less(lift * 0.9), "Der Muskel war gerade erst dran, also etwas leichter.");
  if (daysAgo(old.at) > 21) return say(8, less(lift * 0.9), "Nach mehr als 3 Wochen Pause etwas leichter.");
  if (low >= 12 && top.length >= 3) return say(8, lift + step, "Alle 3 Sätze mit 12 geschafft, also etwas mehr Gewicht.");
  if (low < 6) return say(8, less(lift - step), "Letztes Mal war es sehr schwer, also etwas leichter.");
  return say(Math.max(8, Math.min(12, low + 1)), lift, low >= 12 ? "Schaffst du 3 Sätze mit 12, steigt das Gewicht." : "Eine Wiederholung mehr als letztes Mal.");
}
