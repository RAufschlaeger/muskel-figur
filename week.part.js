// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
// THE WEEK in a few sentences, worked out here on the phone. The agent only writes its own version when asked.
const mondayOf = back => { const d = shift(H.day, -((new Date(dayMs(H.day)).getDay() + 6) % 7) - 7 * back); return d; };
const hoursOf = min => (min >= 60 ? `${Math.floor(min / 60)}:${two(Math.round(min % 60))} Std.` : `${Math.round(min)} min`);
function weekData(back) {
  const from = mondayOf(back), to = shift(from, 7), a = new Date(dayMs(from)).setHours(0, 0, 0, 0), b = new Date(dayMs(to)).setHours(0, 0, 0, 0), days = Array.from({ length: 7 }, (_, i) => shift(from, i)).filter(d => d <= H.day), log = S.log.filter(x => x.start >= a && x.start < b);
  const four = [1, 2, 3, 4].map(n => { const p = new Date(dayMs(shift(from, -7 * n))).setHours(0, 0, 0, 0), q = new Date(dayMs(shift(from, 7 - 7 * n))).setHours(0, 0, 0, 0); return S.log.filter(x => x.start >= p && x.start < q).length; });
  const mean = (k, n, at) => { const l = span(k, at, n); return l.length ? avg(l) : null; }, kg = (at, n) => { const l = H.weights.filter(w => w.day >= at && w.day < shift(at, n)); return l.length ? avg(l.map(w => w.kg)) : null; };
  const other = F.sport.filter(x => kindOf(x) !== LIFT && x.at >= a && x.at < b), meds = days.flatMap(d => planned(d).map(m => took(m.id, d)));
  return { back, from, days, log, before: avg(four), min: sum(log, x => x.min), sets: sum(log, x => sum(x.ex || [], e => e.sets.length)), muscles: ALL.filter(m => log.some(x => x.sel.includes(m))), other, bests: bestsIn(a, b), habits: sum(days, d => (Q.done[d] || []).length),
    meds: meds.length ? [meds.filter(Boolean).length, meds.length] : null, kg: [kg(from, 7), kg(shift(from, -7), 7)], ...Object.fromEntries(["s", "sl", pulseKey()].map(k => [k === "r" || k === "n" ? "pulse" : k, [mean(k, 7, from), mean(k, 28, shift(from, -28)), k]])) };
}
const versus = (now, old, text, close) => (old == null || Math.abs(now - old) < close ? "" : `, ${now > old ? "mehr" : "weniger"} als im Schnitt der 4 Wochen davor (${text(old)})`);
// Plain sentences. Weight and pulse are only named, never praised or blamed.
function weekWords(w) {
  const out = [], missed = Object.keys(GROUPS).filter(g => !GROUPS[g].some(m => w.muscles.includes(m)));
  out.push(!w.log.length ? "In dieser Woche steht kein Krafttraining im Verlauf." : `Du hast ${w.log.length} × Krafttraining gemacht, zusammen ${hoursOf(w.min)}${w.sets ? ` mit ${count(w.sets, "Satz", "Sätzen")}` : ""}${versus(w.log.length, w.before, n => num(Math.round(n * 10) / 10), 0.5)}.`);
  if (w.muscles.length && missed.length) out.push(`${w.back ? "Nicht" : "Noch nicht"} dabei: ${missed.map(shown).join(", ")}.`);
  if (w.bests.length) out.push(`${count(w.bests.length, "neuer Bestwert", "neue Bestwerte")}: ${w.bests.map(b => `${b.n} (${b.text.replace("Neuer Bestwert: ", "")})`).slice(0, 4).join(", ")}.`);
  if (w.other.length) { const k = [...new Set(w.other.map(kindOf))].map(n => { const l = w.other.filter(x => kindOf(x) === n), km = sum(l, x => x.d || 0) / 1000; return `${shown(n)} ${l.length} ×${km >= 0.05 ? `, ${km.toFixed(1).replace(".", DOT)} km` : ""}`; }); out.push(`Außerdem: ${k.join("; ")}.`); }
  if (w.s[0] != null) out.push(`Im Schnitt ${show1("s", w.s[0])} Schritte am Tag${versus(w.s[0], w.s[1], n => show1("s", n), 500)}.`);
  if (w.sl[0] != null) out.push(`Schlaf im Schnitt ${show1("sl", w.sl[0])}${versus(w.sl[0], w.sl[1], n => show1("sl", n), 0.3)}.`);
  if (w.pulse[0] != null) out.push(`Ruhepuls im Schnitt ${show1(w.pulse[2], w.pulse[0])}${w.pulse[1] != null ? `, in den 4 Wochen davor ${show1(w.pulse[2], w.pulse[1])}` : ""}.`);
  if (w.kg[0] != null) out.push(`Gewicht im Schnitt ${kilo(w.kg[0])} kg${w.kg[1] != null ? `, in der Woche davor ${kilo(w.kg[1])} kg` : ""}.`);
  if (w.meds) out.push(`Einnahme: ${w.meds[0]} von ${w.meds[1]} abgehakt.`);
  if (w.habits) out.push(`Haltung: ${count(w.habits, "Gewohnheit", "Gewohnheiten")} abgehakt.`);
  return out;
}
const noDay = day => dateOf(dayMs(day)).replace(/^\S+ /, ""), weekName = w => `${noDay(w.from)} bis ${noDay(shift(w.from, 6))}`;
function weekPage() {
  const back = ui.week || 0, w = weekData(back), most = Math.max(60, ...w.days.map(d => sum(w.log.filter(x => dayKey(x.start) === d), x => x.min))), oldest = S.log.at(-1)?.start || Date.now();
  return `<div class="page"><h2>Verlauf</h2>${logSeg()}
    <div class="top"><button class="disc" data-do="weekgo" data-by="1" aria-label="Woche davor" ${dayMs(w.from) < oldest ? "disabled" : ""}>${icon("back")}</button><div class="grow" style="text-align:center"><b>${back === 0 ? "Diese Woche" : back === 1 ? "Letzte Woche" : "Woche"}</b><div class="soft">${weekName(w)}</div></div><button class="disc" data-do="weekgo" data-by="-1" aria-label="Woche danach" ${back ? "" : "disabled"}>${icon("next")}</button></div>
    <div class="week">${Array.from({ length: 7 }, (_, i) => { const d = shift(w.from, i), min = sum(w.log.filter(x => dayKey(x.start) === d), x => x.min); return `<div class="${min ? "on" : ""} ${d === H.day ? "now" : ""}"><i style="height:${Math.max(14, min / most * 40)}px"></i>${"MDMDFSS"[i]}</div>`; }).join("")}</div>
    ${w.muscles.length ? `<div class="body2" style="height:230px">${figure("front", w.muscles)}${figure("back", w.muscles)}</div>` : ""}
    <div class="card" style="display:block">${weekWords(w).map((t, i) => `<p ${i ? 'style="margin-top:8px"' : ""}>${esc(t)}</p>`).join("")}</div>
    ${agent() ? `<button class="second" data-do="weekask">${icon("chat")}${C.kind === "claw" ? "Vom Agenten" : "Im Chat"} zusammenfassen lassen</button><p class="soft small">Dafür gehen die Werte dieser Seite an ${C.kind === "claw" ? "deinen Agenten" : "deinen Server"}, auch Gewicht und Einnahme, falls sie oben stehen.</p>` : ""}
    <button class="card" role="switch" aria-checked="${S.weekly !== false}" data-do="weekly"><span class="grow"><b>Sonntags erinnern</b><div class="soft">Um 19 Uhr eine Mitteilung mit deinem Rückblick.</div></span><span class="switch"></span></button></div>${tabs()}`;
}
const dayKey = ms => { const d = new Date(ms); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };
const weekActs = {
  weekgo(d) { ui.week = Math.max(0, (ui.week || 0) + +d.by); render(); }, weekly() { Phone.weekly(S.weekly === false); render(); },
  weekask() { if (C.busy) return; const w = weekData(ui.week || 0); ui.tab = "chat"; say(`Schreib mir einen kurzen Rückblick auf die Woche ${weekName(w)}.`, [], null, `Werte dieser Woche aus der App:\n${weekWords(w).map(t => "- " + t).join("\n")}\n\nHöchstens 6 Sätze: was gut lief, was auffällt, und ein konkreter Vorschlag für die nächste Woche. Kommentiere Gewicht nicht wertend und gib keine Kalorien- oder Gewichtsziele.`); },
};
