// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
// FITNESS: what Health Connect gives (F), next to the weight. days: {"2026-12-28": {s: steps, ...}}, sport: the workouts.
let F = { supported: false, connected: false, days: {}, sport: [] };
const readFit = () => { F = JSON.parse(Phone.fit()); const days = {}; for (const [d, v] of [...Object.entries(PAST_DAYS), ...Object.entries(F.days)]) days[d] = { ...days[d], ...v }; F.days = days; F.sport = clean([...F.sport, ...PAST_SPORT]).map(onSpot); };
// On a bike, cross trainer or rower that stands still nobody covers a distance: what the watch writes is made up from the movement. It is left out, also of the distance of the day.
const MACHINES = [5, 59, 60, 61], onMachine = x => MACHINES.includes(x.t) || /ellips|cross.?trainer|ergometer|heimtrainer|ruderger|rudermasch|elliptical|stationary|rowing.?machine/i.test(x.n || "");
const onSpot = x => { if (!x.d || !onMachine(x)) return x; const { d, ...rest } = x, day = F.days[dayKey(x.at)]; if (day?.d) day.d = Math.max(0, day.d - d); return rest; };
// Two apps can write the same workout: of those that overlap by more than half, the one with more details stays, else the one of Samsung Health.
const clean = list => { const rank = x => (x.d ? 2 : 0) + (x.p ? 1 : 0) + (x.o === "com.sec.android.app.shealth" ? 0.5 : 0), out = []; for (const x of [...list].sort((a, b) => rank(b) - rank(a))) if (!out.some(y => Math.min(x.end, y.end) - Math.max(x.at, y.at) > Math.min(x.end - x.at, y.end - y.at) / 2)) out.push(x); return out.sort((a, b) => b.at - a.at); };
const KINDS = { Laufen: [33, 34], Radfahren: [4, 5], Gehen: [53], Wandern: [21], Schwimmen: [48, 49], Ellipsentrainer: [60], Rudern: [31, 61], Krafttraining: [45, 55, 8], Klettern: [29], Yoga: [57, 46, 27], HIIT: [20] };
//<de
const OTHER = "Sonstiges";
//de>
const kindOf = x => Object.keys(KINDS).find(k => KINDS[k].includes(x.t)) || x.n || OTHER;
const METRICS = { // name, unit, digits, bars or a line
  s: ["Schritte", "", 0, true], r: ["Ruhepuls", "bpm", 0], n: ["Nachtpuls, 0 bis 6 Uhr", "bpm", 0], sl: ["Schlaf", "Std.", 1, true], d: ["Strecke am Tag", "km", 1, true], a: ["Aktive Energie", "kcal", 0, true], f: ["Etagen", "", 0, true],
  h: ["Herzfrequenzvariabilität", "ms", 0], o: ["Sauerstoffsättigung", "%", 0], b: ["Atemfrequenz", "/min", 1], v: ["VO2max", "ml/kg/min", 1], bf: ["Körperfett", "%", 1],
};
const metric = (key, day) => { const v = F.days[day]?.[key]; return v == null ? null : key === "sl" ? v / 60 : key === "d" ? v / 1000 : v; };
const show1 = (key, v) => (METRICS[key][2] ? v.toFixed(METRICS[key][2]).replace(".", DOT) : Math.round(v).toLocaleString(LOC)) + (METRICS[key][1] ? " " + METRICS[key][1] : "");
const avg = l => l.reduce((a, b) => a + b, 0) / l.length;
const span = (key, from, n) => Array.from({ length: n }, (_, i) => metric(key, shift(from, i))).filter(v => v != null);

// Sessions of strength by month: those from before the app (PAST_MONTHS), and from COUNT_FROM on what the app counts itself.
const strong = () => F.sport.filter(x => kindOf(x) === LIFT), logged = x => S.log.some(y => Math.min(x.end, y.start + y.min * 60000) - Math.max(x.at, y.start) > 0);
const strengthIn = (y, m) => { const at = ms => { const d = new Date(ms); return d.getFullYear() === y && d.getMonth() === m; }; return (PAST_MONTHS[y]?.[m] || 0) + S.log.filter(x => x.start >= COUNT_FROM && at(x.start)).length + strong().filter(x => x.at >= COUNT_FROM && at(x.at) && !logged(x)).length; };
const MONTHS = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
function strengthChart() {
  const [y, m] = H.day.split("-").map(Number), year = Array.from({ length: 12 }, (_, i) => new Date(y, m - 12 + i, 1)).map(d => ({ n: MONTHS[d.getMonth()], v: strengthIn(d.getFullYear(), d.getMonth()) })), first = year.findIndex(x => x.v), all = year.slice(first < 0 ? 6 : Math.min(first, 6)), most = Math.max(4, ...all.map(x => x.v));
  return `<div class="card" style="display:block"><div class="top"><b class="grow">Krafttraining pro Monat</b><span class="soft">${all.reduce((t, x) => t + x.v, 0)} Einheiten</span></div><div class="months">${all.map((x, i) => `<div class="${i === all.length - 1 ? "now" : ""}"><span>${x.v}</span><i style="height:${Math.max(3, x.v / most * 70)}px"></i><span>${x.n}</span></div>`).join("")}</div></div>`;
}
const fitSeg = () => `<div class="seg four" style="flex:none">${[["values", "Überblick"], ["sport", "Aktivitäten"], ["weight", "Gewicht"], ["photos", "Fotos"]].map(([v, t]) => `<button data-do="fit" data-to="${v}" aria-pressed="${ui.fit === v}">${t}</button>`).join("")}</div>`;
const connect = () => (!F.supported ? `<div class="card">Uhr-Daten brauchen Android 14 oder neuer.</div>` : `<div class="card" style="display:block"><b>Mit Samsung Health verbinden</b><ol class="soft" style="margin:8px 0 14px"><li>Öffne Samsung Health, dann Einstellungen, Health Connect. Erlaube dort alle Daten.</li><li>Tippe hier auf Verbinden und erlaube alles, auch ältere Daten.</li></ol><button class="main" data-do="connect">Verbinden</button><button class="second" style="width:100%;margin-top:8px;background:var(--track)" data-do="hcopen">Health Connect öffnen</button></div>`);

// Few phones hand over a resting pulse for each day. Then the mean pulse of the night stands for it: the one of the two that has more days counts, everywhere the same.
const pulseKey = () => { const n = (k, days) => span(k, shift(H.day, 1 - days), days).length, days = n("r", 91) + n("n", 91) ? 91 : 364; return n("r", days) >= n("n", days) ? "r" : "n"; };
const hiddenValues = () => planOf().hide || ["f"];
// TREND AND HIGHLIGHT. Which way is the better one: 1 up, -1 down, 0 no verdict (oxygen, breathing, body fat). Sleep: towards 7 to 9 hours.
const BETTER = { s: 1, r: -1, n: -1, d: 1, a: 1, f: 1, h: 1, v: 1 }, SUMS = ["s", "d", "a", "f"]; // sums grow until midnight: today does not count yet
const better = (key, mean) => (key === "sl" ? (mean < 7 ? 1 : mean > 9 ? -1 : 0) : BETTER[key] || 0);
// A straight line through all days (least squares). Clear only if it stands out from the ups and downs (t of the slope) and makes at least 3 percent.
function trendOf(key, from, n) {
  const p = []; for (let i = 0; i < n; i++) { const day = shift(from, i), v = day === H.day && SUMS.includes(key) ? null : metric(key, day); if (v != null) p.push([i, v]); }
  if (p.length < (n > 7 ? 8 : 4) || p.at(-1)[0] - p[0][0] < n / 2) return null;
  const mx = avg(p.map(q => q[0])), my = avg(p.map(q => q[1])); let xx = 0, xy = 0, yy = 0; for (const [x, y] of p) { xx += (x - mx) ** 2; xy += (x - mx) * (y - my); yy += (y - my) ** 2; }
  const slope = xy / xx, r2 = yy ? xy * xy / (xx * yy) : 0, t = r2 >= 1 ? 99 : Math.sqrt(r2 * (p.length - 2) / (1 - r2)), a = p[0][0], b = p.at(-1)[0], change = slope * (b - a), start = my + slope * (a - mx), part = change / Math.max(Math.abs(start), Math.abs(my) / 2, 1e-9);
  const dir = t >= 2 && Math.abs(part) >= 0.03 ? Math.sign(change) : 0, side = dir * better(key, my); return { a, b, at: i => my + slope * (i - mx), change, part, dir, tone: side > 0 ? "good" : side < 0 ? "bad" : "soft" };
}
// The last 7 days, and the 4 weeks before them. Sums without today, which is not over.
const lately = key => { const end = SUMS.includes(key) ? 1 : 0; return [span(key, shift(H.day, -6 - end), 7), span(key, shift(H.day, -34 - end), 28)]; };
// The same as a change: clear from 3 percent on, and more than chance would make of 7 days.
function weekChange(key) {
  const [week, before] = lately(key); if (week.length < 4 || before.length < 10) return null; const m = avg(before), change = avg(week) - m, part = change / m, sd = Math.sqrt(avg(before.map(v => (v - m) ** 2))), dir = Math.abs(part) >= 0.03 && Math.abs(change) > 1.5 * sd / Math.sqrt(week.length) ? Math.sign(change) : 0, side = dir * better(key, m);
  return { change, part, dir, tone: side > 0 ? "good" : side < 0 ? "bad" : "soft" };
}
const changeOf = (key, t) => (t.change > 0 ? "+" : "−") + (["s", "d", "a", "f"].includes(key) ? Math.round(Math.abs(t.part) * 100) + " %" : show1(key, Math.abs(t.change)));
const trendChip = (key, t) => (t ? `<span class="trend ${t.tone}">${icon(t.dir > 0 ? "up" : t.dir < 0 ? "down" : "flat")}${t.dir ? changeOf(key, t) : "stabil"}</span>` : "");
const toneOf = tone => `var(--${tone})`;
// All clear trends together, on top.
function glance(keys, days) {
  const from = shift(H.day, -days + 1), l = keys.map(k => ({ k, t: days === 7 ? weekChange(k) : trendOf(k, from, days) })).filter(x => x.t?.dir).sort((a, b) => (b.t.tone !== "soft") - (a.t.tone !== "soft") || Math.abs(b.t.part) - Math.abs(a.t.part)).slice(0, 6); if (!keys.some(k => span(k, from, days).length)) return "";
  return `<div class="card" style="display:block"><b>${days === 7 ? "Diese Woche gegen die 4 davor" : "Auf einen Blick"}</b>${l.length ? `<div class="glance">${l.map(({ k, t }) => `<button class="${t.tone}" data-do="tometric" data-to="${k}"><span class="soft small">${k === "r" || k === "n" ? "Ruhepuls" : METRICS[k][0]}</span><br>${trendChip(k, t)}</button>`).join("")}</div><p class="soft small" style="margin-top:10px"><span class="good">Grün</span> geht in die günstige Richtung, <span class="bad">Orange</span> in die andere. Grau ist ohne Wertung.</p>` : `<p class="soft" style="margin-top:4px">${days === 7 ? "Alles etwa wie in den Wochen davor." : "In diesem Zeitraum gibt es keine klare Veränderung."}</p>`}</div>`;
}
// One value over time: each day up to a month, else the mean of each week. Gaps in a line are bridged with dots.
function metricCard(key, days) {
  const pulse = key === "r" || key === "n", step = days > 31 ? 7 : 1, n = Math.floor(days / step), from = shift(H.day, -n * step + 1), pts = Array.from({ length: n }, (_, i) => { const l = span(key, shift(from, i * step), step); return l.length ? avg(l) : null; }), have = pts.filter(v => v != null);
  const [label, , , bars] = METRICS[key], name = pulse ? "Ruhepuls" : label, last = Array.from({ length: pulse ? 364 : 30 }, (_, i) => shift(H.day, -i)).find(d => metric(key, d) != null), when = d => (d === H.day ? "Heute" : dateOf(dayMs(d)));
  if (!have.length && !(pulse && last)) return "";
  const [week, before] = lately(key), all = span(key, from, n * step), hi = Math.max(...have), lo = bars ? 0 : Math.min(...have), pad = bars ? 0 : Math.max(2, (hi - lo) * 0.15), W = bars ? 312 : 280, X = i => 4 + (i + 0.5) * W / n, Y = v => 66 - (v - lo + pad) / (hi - lo + 2 * pad || 1) * 60, at = i => `${X(i).toFixed(1)} ${Y(pts[i]).toFixed(1)}`;
  let line = "", gaps = "", prev = null;
  if (!bars) pts.forEach((v, i) => { if (v == null) return; if (prev === i - 1 && i) line += "L" + at(i); else { if (prev != null) gaps += `M${at(prev)}L${at(i)}`; line += "M" + at(i); } prev = i; });
  const trend = trendOf(key, from, n * step), low = BETTER[key] === -1, top = have.length > 2 && ![0, undefined].includes(BETTER[key] ?? (key === "sl" ? 1 : 0)) ? pts.indexOf(low ? lo : hi) : -1, topDay = top < 0 ? "" : shift(from, top * step), tx = trend && [trend.a, trend.b].map(d => (d - (step - 1) / 2) / step), fit = v => Math.max(4, Math.min(66, Y(v)));
  const diff = week.length && before.length ? (avg(week) - avg(before)) * better(key, avg(before)) : 0, close = !before.length || Math.abs(avg(week) / avg(before) - 1) < 0.03;
  const mark = v => `<text x="318" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="var(--soft)">${v.toFixed(METRICS[key][2]).replace(".", DOT)}</text>`;
  return `<div class="card" style="display:block" id="${pulse ? "pulse" : "m-" + key}"><div class="top"><span class="grow soft">${name}</span>${trendChip(key, trend)}${last ? `<span class="soft small">${when(last)}</span>` : ""}</div>${last ? `<div style="font-size:24px;font-weight:700">${show1(key, metric(key, last))}</div>` : ""}${key === "n" ? '<div class="soft small">Durchschnitt von 0 bis 6 Uhr</div>' : ""}
    ${have.length ? `<svg viewBox="0 ${bars ? -13 : 0} 320 ${bars ? 83 : 70}" style="display:block;width:100%;margin:8px 0 2px" role="img" aria-label="${name}, von ${show1(key, Math.min(...have))} bis ${show1(key, hi)}">${bars ? pts.map((v, i) => (v == null ? "" : `<rect x="${(X(i) - Math.min(28, W / n * 0.72) / 2).toFixed(1)}" y="${Y(v).toFixed(1)}" width="${Math.min(28, W / n * 0.72).toFixed(1)}" height="${Math.max(1, 66 - Y(v)).toFixed(1)}" rx="${Math.min(3, W / n * 0.3).toFixed(1)}" fill="var(--${i === top ? "good" : i === n - 1 ? "accent" : "muscle"})"/>`)).join("") + (top < 0 ? "" : `<text x="${Math.max(18, Math.min(302, X(top))).toFixed(1)}" y="${(Y(hi) - 4).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="var(--good)">${METRICS[key][2] ? hi.toFixed(METRICS[key][2]).replace(".", DOT) : Math.round(hi).toLocaleString(LOC)}</text>`) : `<path d="${gaps}" fill="none" stroke="var(--muscle)" stroke-width="1.500" stroke-dasharray="1 5" stroke-linecap="round"/><path d="${line}" fill="none" stroke="var(--accent)" stroke-width="2.500" stroke-linejoin="round" stroke-linecap="round"/>${pts.map((v, i) => (v == null ? "" : `<circle cx="${X(i).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="${i === top ? 4.5 : 2}" fill="var(--${i === top ? "good" : "accent"})"/>`)).join("")}${mark(hi)}${Y(lo) - Y(hi) > 12 ? mark(lo) : ""}`}${trend ? `<path class="line" d="M${X(tx[0]).toFixed(1)} ${fit(trend.at(trend.a)).toFixed(1)}L${X(tx[1]).toFixed(1)} ${fit(trend.at(trend.b)).toFixed(1)}" fill="none" stroke="var(--box)" stroke-opacity="${bars ? 0.6 : 0}" stroke-width="4.500" stroke-linecap="round"/><path class="line" d="M${X(tx[0]).toFixed(1)} ${fit(trend.at(trend.a)).toFixed(1)}L${X(tx[1]).toFixed(1)} ${fit(trend.at(trend.b)).toFixed(1)}" fill="none" stroke="${toneOf(trend.tone)}" stroke-width="2.500" stroke-linecap="round" stroke-dasharray="${trend.dir ? "none" : "6 6"}"/>` : ""}</svg>
    <div class="top soft small" style="margin-bottom:6px"><span class="grow">${dateOf(dayMs(from), days > 91)}</span><span ${bars ? "" : 'style="margin-right:12%"'}>Heute</span></div>` : '<p class="soft" style="margin:8px 0">In diesem Zeitraum gibt es keine Werte.</p>'}
    ${top < 0 ? "" : `<div class="small good">${low ? (step === 7 ? "Niedrigste Woche" : "Niedrigster Wert") : key === "sl" ? (step === 7 ? "Woche mit dem meisten Schlaf" : "Längste Nacht") : step === 7 ? "Beste Woche" : "Bester Tag"}: ${show1(key, pts[top])}, ${step === 7 ? "ab " : ""}${dateOf(dayMs(topDay), days > 91)}</div>`}
    <div class="soft small">${step === 7 && have.length ? "Wochenschnitt. " : ""}${week.length ? `7 Tage: <span class="${close || !diff ? "" : diff > 0 ? "good" : "bad"}">${show1(key, avg(week))}</span>` : ""}${week.length && before.length ? `, 4 Wochen davor: ${show1(key, avg(before))}` : ""}${pulse && all.length < n * step * 0.8 ? `${week.length ? ". " : ""}Werte an ${all.length} von ${n * step} Tagen.${key === "n" ? " Trägst du die Uhr nachts, füllen sich die Lücken." : ""}` : ""}</div></div>`;
}
const fitPages = {
  values() {
    const days = ui.fspan, pulse = pulseKey(), has = Object.keys(METRICS).filter(k => k !== (pulse === "r" ? "n" : "r") && !hiddenValues().includes(k)), cards = has.map(k => metricCard(k, days)).join("");
    return `<div class="page">${fitSeg()}${postureCard()}${F.connected ? "" : connect()}<div class="seg four" style="flex:none">${[[7, "1 Woche"], [30, "1 Monat"], [91, "3 Monate"], [364, "1 Jahr"]].map(([n, t]) => `<button data-do="fspan" data-n="${n}" aria-pressed="${days === n}">${t}</button>`).join("")}</div>${cards && glance(has, days)}${cards || (F.connected ? `<div class="card">Noch keine Werte in Health Connect gefunden. Prüfe in Samsung Health unter Einstellungen, Health Connect, ob alles freigegeben ist.</div>` : "")}
      <button class="second" data-do="choose" aria-expanded="${!!ui.choose}">Werte auswählen</button>${ui.choose ? `<div class="chips wrap">${Object.keys(METRICS).filter(k => k !== (pulse === "r" ? "n" : "r")).map(k => `<button data-do="value" data-to="${k}" aria-pressed="${!hiddenValues().includes(k)}">${k === "n" ? "Ruhepuls" : METRICS[k][0]}</button>`).join("")}</div>` : ""}
      ${F.connected ? `<button class="second" data-do="hcsync">${icon("history")}Jetzt aktualisieren</button>${F.history ? "" : `<button class="card" data-do="connect"><span class="grow"><b>Ältere Daten erlauben</b><div class="soft">Sonst sieht die App nur die letzten 30 Tage vor dem Verbinden.</div></span>${icon("next")}</button>`}<button class="second" data-do="fitcsv">${icon("table")}CSV teilen</button><p class="soft small">${Object.keys(PAST_DAYS).length ? "Ältere Werte stammen aus deinen eigenen Dateien. " : ""}${F.at ? "Zuletzt gelesen " + dateOf(F.at) + ", " + clock(F.at) + ". " : ""}${F.error ? "Ein Teil konnte nicht gelesen werden: " + esc(F.error) : ""}</p>` : ""}</div>${tabs()}`;
  },
  sport() {
    const all = F.sport, kinds = [...new Set(all.map(kindOf))], list = all.filter(x => ui.kind === EVERY || kindOf(x) === ui.kind), [y, m] = H.day.split("-").map(Number), month = all.filter(x => { const d = new Date(x.at); return d.getFullYear() === y && d.getMonth() === m - 1 && kindOf(x) !== LIFT; }), fresh = strong().filter(x => !logged(x) && !(planOf().noted || []).includes(x.id));
    const sums = [...new Set(month.map(kindOf))].map(k => { const l = month.filter(x => kindOf(x) === k); return { k, n: l.length, min: l.reduce((t, x) => t + (x.end - x.at) / 60000, 0), d: l.reduce((t, x) => t + (x.d || 0), 0) / 1000 }; }).sort((a, b) => b.min - a.min), km = d => (d >= 0.05 ? d.toFixed(1).replace(".", DOT) + " km" : ""), long = min => (min >= 60 ? `${Math.floor(min / 60)}:${two(Math.round(min % 60) % 60)} Std.` : Math.round(min) + " min");
    return `<div class="page">${fitSeg()}${strengthChart()}${F.connected ? "" : connect()}
      ${fresh.length ? `<button class="card" data-do="adopt"><span class="grow"><b>${fresh.length === 1 ? "1 Krafttraining" : fresh.length + " Krafttrainings"} aus Samsung Health</b><div class="soft">In den Verlauf übernehmen, Muskeln kannst du dort ergänzen.</div></span>${icon("add")}</button>` : ""}
      ${sums.length ? `<div class="plan"><h3 style="padding:8px 0">Ausdauer im ${MONTHS[m - 1]}</h3>${sums.map(s => `<div class="row" style="min-height:48px"><span class="grow"><b>${esc(shown(s.k))}</b></span><span class="soft">${[s.n + " ×", km(s.d), long(s.min)].filter(Boolean).join(", ")}</span></div>`).join("")}</div>` : ""}
      ${kinds.length ? `<div class="chips">${[EVERY, ...kinds].map(k => `<button data-do="kind" data-to="${esc(k)}" aria-pressed="${ui.kind === k}">${esc(shown(k))}</button>`).join("")}</div><div>${list.slice(0, ui.many).map(x => `<div class="row"><span class="grow"><b>${esc(shown(kindOf(x)))}</b><div class="soft">${[dateOf(x.at, new Date(x.at).getFullYear() !== y) + ", " + clock(x.at), x.p ? "Puls " + x.p + (x.x ? ", max. " + x.x : "") : ""].filter(Boolean).join(". ")}</div></span><span style="text-align:right"><b>${km((x.d || 0) / 1000) || long((x.end - x.at) / 60000)}</b>${x.d ? `<div class="soft">${long((x.end - x.at) / 60000)}</div>` : ""}</span></div>`).join("")}</div>${list.length > ui.many ? '<button class="second" data-do="many">Mehr zeigen</button>' : ""}${all.some(onMachine) ? '<p class="soft small">Bei Ellipsentrainer, Heimtrainer und Rudergerät stehen keine Kilometer: Die Uhr schätzt sie dort nur.</p>' : ""}<button class="second" data-do="sportcsv">${icon("table")}CSV teilen</button>` : F.connected ? '<p class="soft">Noch keine Aktivitäten gefunden.</p>' : ""}</div>${tabs()}`;
  },
  weight: () => healthPages.weight(),
};
// The strength sessions of an imported file go into the log once each. What is deleted there later stays deleted.
const keepPast = () => {
  const noted = planOf().noted || [], l = PAST_SPORT.filter(x => x.t === 45 && !noted.includes(x.id)), fresh = l.filter(x => !logged(x));
  if (!l.length) return;
  if (fresh.length) Phone.log(JSON.stringify([...S.log, ...fresh.map(x => ({ start: x.at, min: Math.max(1, Math.round((x.end - x.at) / 60000)), sel: (x.sel || []).filter(m => ALL.includes(m)), ex: [] }))].sort((a, b) => b.start - a.start)));
  savePlan({ noted: [...noted, ...l.map(x => x.id)] });
};
const fitActs = {
  choose() { ui.choose = !ui.choose; render(); }, value(d) { const l = hiddenValues(); savePlan({ hide: l.includes(d.to) ? l.filter(k => k !== d.to) : [...l, d.to] }); render(); },
  fit(d) { ui.fit = d.to; ui.many = 30; render(); document.querySelector(".page").scrollTop = 0; }, fspan(d) { ui.fspan = +d.n; render(); }, kind(d) { ui.kind = d.to; ui.many = 30; const at = document.querySelector(".chips:not(.wrap)").scrollLeft; render(); document.querySelector(".chips:not(.wrap)").scrollLeft = at; }, many() { ui.many += 50; render(); },
  tometric(d) { document.getElementById(d.to === "r" || d.to === "n" ? "pulse" : "m-" + d.to)?.scrollIntoView({ block: "start", behavior: "smooth" }); },
  connect() { Phone.connect(); }, hcopen() { Phone.hcOpen(); }, hcsync() { Phone.hcSync(); },
  adopt() { read(); const l = strong().filter(x => !logged(x) && !(planOf().noted || []).includes(x.id)); Phone.log(JSON.stringify([...S.log, ...l.map(x => ({ start: x.at, min: Math.max(1, Math.round((x.end - x.at) / 60000)), sel: [], ex: [] }))].sort((a, b) => b.start - a.start))); savePlan({ noted: [...(planOf().noted || []), ...l.map(x => x.id)] }); render(); },
  fitcsv() { const keys = Object.keys(METRICS); shareCsv([["Datum", ...keys.map(k => METRICS[k][0] + (METRICS[k][1] ? " (" + METRICS[k][1] + ")" : ""))], ...Object.keys(F.days).sort().map(d => [german(d), ...keys.map(k => { const v = metric(k, d); return v == null ? "" : v.toFixed(METRICS[k][2]).replace(".", DOT); })])], "Fitness.csv"); },
  sportcsv() { shareCsv([["Datum", "Uhrzeit", "Art", "Minuten", "Kilometer", "Puls", "Puls max.", "kcal aktiv"], ...[...F.sport].reverse().map(x => [german(new Date(x.at - new Date(x.at).getTimezoneOffset() * 60000).toISOString().slice(0, 10)), clock(x.at), shown(kindOf(x)), Math.round((x.end - x.at) / 60000), x.d ? (x.d / 1000).toFixed(2).replace(".", DOT) : "", x.p || "", x.x || "", x.a || ""])], "Aktivitaeten.csv"); },
};
