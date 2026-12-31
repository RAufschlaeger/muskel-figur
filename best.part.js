// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
// WHAT THE PERSON CAN DO BY NOW: the best sets of each exercise, and how they changed.
// The estimate of the most weight for one repetition is that of Epley, w × (1 + r / 30); above 12 repetitions it says little and is left out.
const oneMax = s => (!s.w || !s.r || s.r > 12 ? 0 : s.r === 1 ? s.w : s.w * (1 + s.r / 30));
const most = (l, f) => l.reduce((m, x) => Math.max(m, f(x)), 0), sum = (l, f) => l.reduce((t, x) => t + f(x), 0), half = n => Math.round(n * 2) / 2;
const MEASURES = {
  w: [["w", "Schwerster Satz", "kg", l => most(l, s => s.w || 0)], ["e", "Geschätztes Maximum", "kg", l => half(most(l, oneMax))], ["v", "Bewegt", "kg", l => Math.round(sum(l, s => (s.r || 0) * (s.w || 0)))]],
  r: [["r", "Meiste Wiederholungen", "Wdh.", l => most(l, s => s.r || 0)], ["t", "Zusammen", "Wdh.", l => sum(l, s => s.r || 0)]],
  h: [["s", "Längster Satz", "s", l => most(l, s => s.s || 0)], ["w", "Schwerster Satz", "kg", l => most(l, s => s.w || 0)]],
  s: [["s", "Längster Satz", "s", l => most(l, s => s.s || 0)], ["t", "Zusammen", "s", l => sum(l, s => s.s || 0)]],
  m: [["t", "Dauer", "min", l => sum(l, s => s.m || 0)]],
};
// All sessions with this exercise, the oldest first. The running one counts too, but not while a past one is edited.
const pastOf = id => [...(S.start && !ui.past ? [{ start: S.start, ex: S.ex }] : []), ...S.log].map(x => ({ at: x.start, sets: (x.ex || []).find(e => e.id === id)?.sets || [] })).filter(x => x.sets.length).reverse();
// A lift done with no weight so far is measured by its repetitions.
const kindOfLift = (k, past) => (k === "w" && !past.some(x => x.sets.some(s => s.w)) ? "r" : k);
const inUnit = (v, unit) => `${v >= 1000 ? Math.round(v).toLocaleString(LOC) : num(Math.round(v * 100) / 100)} ${unit}`;

// Whether a set is better than all before it. The first time with an exercise is no record.
function beats(k, one, before) {
  if (!before.length) return "";
  if (k === "w" && one.w) { const top = most(before, s => s.w || 0), same = most(before.filter(s => s.w === one.w), s => s.r || 0); return top && one.w > top ? `Neuer Bestwert: ${setText(one)}` : same && one.r > same ? `So oft wie nie mit ${num(one.w)} kg: ${num(one.r)} Wdh.` : ""; }
  if (k === "w" && before.some(s => s.w)) return "";
  if (k === "w" || k === "r") return one.r > most(before, s => s.r || 0) ? `Neuer Bestwert: ${num(one.r)} Wdh.` : "";
  if (k === "h") { const top = most(before, s => s.w || 0), same = before.filter(s => (s.w || 0) === (one.w || 0)); return (one.w || 0) > top || same.length && one.s > most(same, s => s.s || 0) ? `Neuer Bestwert: ${setText(one)}` : ""; }
  return k === "s" && one.s > most(before, s => s.s || 0) ? `Neuer Bestwert: ${num(one.s)} s` : "";
}
const newBest = (e, one) => (S.log.some(x => (x.ex || []).some(y => y.id === e.id && y.sets.length)) ? beats(e.k, one, pastOf(e.id).flatMap(x => x.sets)) : "");
// The records that fell between two moments, one for each exercise and session: the last one of it.
function bestsIn(from, to) {
  const seen = {}, out = [];
  for (const x of [...S.log].reverse()) for (const e of x.ex || []) {
    const old = seen[e.id], now = [...(old || [])]; let text = "";
    for (const s of e.sets) { if (old) text = beats(e.k, s, now) || text; now.push(s); }
    seen[e.id] = now; if (text && x.start >= from && x.start < to) out.push({ id: e.id, n: e.n, at: x.start, text });
  }
  return out;
}

function lineChart(all, unit, label) {
  const v = all.map(p => p.v), lo = Math.min(...v), hi = Math.max(...v), X = i => (all.length === 1 ? 140 : 8 + i * 264 / (all.length - 1)), Y = n => (hi === lo ? 40 : 68 - (n - lo) / (hi - lo) * 56), say = n => `<text x="318" y="${(Y(n) + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="var(--soft)">${n >= 1000 ? Math.round(n).toLocaleString(LOC) : num(n)}</text>`;
  return `<svg viewBox="0 0 320 80" style="display:block;width:100%;margin:10px 0 4px" role="img" aria-label="${label}, von ${inUnit(all[0].v, unit)} auf ${inUnit(all.at(-1).v, unit)}"><path d="M${all.map((p, i) => X(i).toFixed(1) + " " + Y(p.v).toFixed(1)).join("L")}" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>${all.map((p, i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(p.v).toFixed(1)}" r="${i === all.length - 1 ? 5 : 3}" fill="var(--accent)"/>`).join("")}${say(hi)}${hi > lo ? say(lo) : ""}</svg>
    <div class="top soft small" style="padding-right:12%"><span class="grow">${dateOf(all[0].at)}</span>${all.length > 1 ? dateOf(all.at(-1).at) : ""}</div>`;
}
// The card on the page of an exercise: its records, and a curve over the last 20 sessions.
function progress(e) {
  const past = pastOf(e.id); if (!past.length) return "";
  const k = kindOfLift(e.k, past), all = MEASURES[k].filter(m => past.some(x => m[3](x.sets) > 0)), now = all.find(m => m[0] === ui.measure) || all[0]; if (!now) return "";
  const pts = past.map(x => ({ at: x.at, v: now[3](x.sets) })).filter(p => p.v > 0).slice(-20), top = m => past.reduce((b, x) => (m[3](x.sets) > (b?.v || 0) ? { at: x.at, v: m[3](x.sets) } : b), null);
  return `<div class="card" style="display:block"><b>Bestwerte</b><div class="records">${all.map(m => { const t = top(m); return `<div><div class="soft small">${m[1]}</div><b>${inUnit(t.v, m[2])}</b><div class="soft small">${dateOf(t.at, new Date(t.at).getFullYear() !== +H.day.slice(0, 4))}</div></div>`; }).join("")}</div>
    ${pts.length > 1 ? `${all.length > 1 ? `<div class="chips wrap" style="margin-top:12px">${all.map(m => `<button style="background:${m === now ? "var(--track)" : "var(--ground)"}" data-do="measure" data-to="${m[0]}" aria-pressed="${m === now}">${m[1]}</button>`).join("")}</div>` : ""}${lineChart(pts, now[2], now[1])}` : '<p class="soft small" style="margin-top:10px">Ab dem zweiten Training siehst du hier eine Kurve.</p>'}
    ${now[0] === "e" ? '<p class="soft small" style="margin-top:8px">Rechnerisch aus Gewicht und Wiederholungen, für eine einzelne Wiederholung. Nur eine Schätzung, kein Ziel.</p>' : ""}</div>`;
}
const logSeg = () => `<div class="seg four" style="flex:none">${[["log", "Einheiten"], ["best", "Bestwerte"], ["week", "Woche"], ["wins", "Erfolge"]].map(([v, t]) => `<button data-do="logview" data-to="${v}" aria-pressed="${ui.logview === v}">${t}</button>`).join("")}</div>`;
function bestPage() {
  const ids = [...new Map(S.log.flatMap(x => (x.ex || []).filter(e => e.sets.length).map(e => [e.id, e]))).values()], month = bestsIn(Date.now() - 30 * 86400000, Date.now() + 1), rows = ids.map(e => { const past = pastOf(e.id), m = MEASURES[kindOfLift(e.k, past)][0], v = past.map(x => m[3](x.sets)), top = Math.max(...v); return { e, m, top, diff: top - v[0], n: past.length, at: past.at(-1).at }; }).filter(r => r.top > 0).sort((a, b) => b.at - a.at);
  return `<div class="page"><h2>Verlauf</h2>${logSeg()}${!rows.length ? `<div class="empty">${icon("weight")}<div>Noch keine Sätze gespeichert.<br>Bestwerte entstehen, wenn du Übungen einträgst.</div></div>` : `<div class="card" style="display:block"><b>${month.length ? count(month.length, "neuer Bestwert", "neue Bestwerte") : "Kein neuer Bestwert"} in 30 Tagen</b>${month.length ? `<ul class="points">${month.slice(-5).reverse().map(b => `<li><b>${esc(b.n)}</b>, ${dateOf(b.at)}: ${esc(b.text.replace("Neuer Bestwert: ", ""))}</li>`).join("")}</ul>` : ""}</div>
    <div>${rows.map(r => `<button class="row" data-do="ex" data-id="${esc(r.e.id)}"><span class="grow"><b>${esc(r.e.n)}</b><div class="soft">${r.n} ×, zuletzt ${dateOf(r.at)}</div></span><span style="text-align:right"><b>${inUnit(r.top, r.m[2])}</b>${r.diff > 0 ? `<div class="accent small">+${inUnit(r.diff, r.m[2])} seit Beginn</div>` : ""}</span><span class="soft">${icon("next")}</span></button>`).join("")}</div>`}</div>${tabs()}`;
}
const bestActs = { measure(d) { ui.measure = d.to; render(); }, logview(d) { ui.logview = d.to; ui.week = 0; render(); document.querySelector(".page").scrollTop = 0; } };
