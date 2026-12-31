// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
// REMEDIES AND WEIGHT, apart from the training. A tick says "taken today", with no time. The times only give the order, and remind: the page shows no clock times, only which come first.
let H;
// Weights that come from Health Connect fill the days with no entry of the person; they are never saved as such.
const readHealth = () => { H = JSON.parse(Phone.health()); const own = new Set(H.weights.map(w => w.day)); H.weights = [...H.weights, ...Object.entries(F.days).filter(([d, v]) => v.kg && !own.has(d) && !NO_WEIGHT.includes(d) && !(planOf().noweight || []).includes(d)).map(([day, v]) => ({ day, kg: v.kg, hc: true }))].sort((a, b) => b.day.localeCompare(a.day)); };
const save = (key, value) => { Phone.put(key, JSON.stringify(key === "weights" ? value.filter(w => !w.hc) : value)); };
const tipOf = m => TIPS[m.id] || TIPS[Object.keys(SAME).find(k => SAME[k].test(m.name))];
const med = id => H.meds.find(m => m.id === id), took = (id, day) => H.log.some(e => e.id === id && e.day === day), hm = t => two(Math.floor(t / 60)) + ":" + two(t % 60);
const dayMs = day => { const [y, m, d] = day.split("-").map(Number); return new Date(y, m - 1, d, 12).getTime(); }, shift = (day, n) => { const d = new Date(dayMs(day)); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };
// Due on some weekdays (days, bit 0 is Monday), or every so many days from a first one on (every, first). MedPlan.java counts the same way for the reminders.
const dueOn = (m, day) => (m.every > 1 && m.first ? day >= m.first && Math.round((dayMs(day) - dayMs(m.first)) / 86400000) % m.every === 0 : ((m.days ?? 127) >> ((new Date(dayMs(day)).getDay() + 6) % 7)) & 1);
const planned = day => H.meds.filter(m => (!m.from || m.from <= day) && dueOn(m, day)).sort((a, b) => a.time - b.time);
const nextDue = (m, from = H.day) => { for (let i = 0; i <= 400; i++) { const d = shift(from, i); if (dueOn(m, d)) return d; } return from; };
const dayName = day => (day === H.day ? "heute" : day === shift(H.day, 1) ? "morgen" : dateOf(dayMs(day))), rhythm = m => (m.every > 1 ? `alle ${m.every} Tage, ${took(m.id, H.day) || !dueOn(m, H.day) ? "wieder " + dayName(nextDue(m, shift(H.day, 1))) : "heute"}` : "");
const tickMeds = (ids, day, on) => { readHealth(); H.log = H.log.filter(e => !(ids.includes(e.id) && e.day === day)); if (on) for (const id of ids) { const m = med(id); if (m) H.log.push({ id, day, name: m.name, amount: m.amount || "" }); } save("medlog", H.log); };
const WEEKDAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"], backTop = (title, right = "") => `<div class="top"><button class="disc" data-do="close" aria-label="Zurück">${icon("back")}</button><h2 class="grow">${title}</h2>${right}</div>`;
const medRow = (m, day, act) => { const on = took(m.id, day); return `<div class="medline"><button class="row" role="checkbox" aria-checked="${on}" data-do="${act}" data-id="${m.id}"><span class="check">${icon("check")}</span><span class="grow"><b>${esc(m.name)}</b></span></button>${med(m.id) ? `<button class="disc" data-do="medinfo" data-id="${m.id}" aria-label="Mehr zu ${esc(m.name)}">${icon("info")}</button>` : ""}</div>`; };
const kilo = n => n.toFixed(1).replace(".", DOT), signed = n => (Math.abs(n) < 0.05 ? "±0" : (n > 0 ? "+" : "−") + kilo(Math.abs(n)));
// Before today, the last weight at least n days old.
const before = n => H.weights.find(w => w.day <= shift(H.day, -n));

// The place in the order: remedies with the same time are taken together. Two chips lead before the first and behind the last.
const stepOf = time => [...new Set(H.meds.map(m => m.time))].filter(t => t < time).length + 1;
function orderChips(m) {
  const others = H.meds.filter(x => x.id !== m.id), times = [...new Set(others.map(x => x.time))].sort((a, b) => a - b); if (!times.length) return '<p class="soft small">Noch steht nichts anderes im Plan.</p>';
  const chip = (t, text, on) => `<button data-do="medorder" data-to="${t}" aria-pressed="${on}">${esc(text)}</button>`;
  return `<div class="chips wrap" role="group" aria-label="Reihenfolge">${chip(Math.max(0, times[0] - 60), "Zuerst", m.time < times[0])}${times.map((t, i) => chip(t, `${i + 1}. mit ${others.filter(x => x.time === t).map(x => x.name).join(", ")}`, m.time === t)).join("")}${chip(Math.min(1439, times.at(-1) + 60), "Zum Schluss", m.time > times.at(-1))}</div>`;
}

const healthPages = {
  meds() {
    const all = planned(H.day), done = all.filter(m => took(m.id, H.day)).length, slots = new Map();
    for (const m of all) slots.set(m.time, [...(slots.get(m.time) || []), m]);
    const first = shift(H.day, -((new Date(dayMs(H.day)).getDay() + 6) % 7) - 21);
    return `<div class="page"><div class="top"><div class="grow"><div class="soft">Einnahme, ${dateOf(dayMs(H.day))}</div><h1>${!all.length ? "Nichts geplant" : done === all.length ? "Alles genommen" : `${done} von ${all.length}`}</h1></div><button class="disc" data-do="medplan" aria-label="Plan ändern">${icon("edit")}</button></div>
      ${S.allowed ? "" : `<button class="card" data-do="allow"><span class="grow"><b>Erinnerungen sind aus</b><div class="soft">Antippen und Mitteilungen erlauben</div></span>${icon("next")}</button>`}
      ${[...slots.values()].map((l, i) => { const open = l.filter(m => !took(m.id, H.day)); return `<div class="plan"><div class="top" style="min-height:44px"><h3 class="grow">${slots.size > 1 ? `${i + 1}. Einnahme` : "Heute"}</h3>${open.length > 1 ? `<button class="link small label" data-do="medall" data-id="${open.map(m => m.id).join()}">Alle genommen</button>` : ""}</div>${l.map(m => medRow(m, H.day, "medtick")).join("")}</div>`; }).join("")}
      ${(l => (l.length ? `<div class="plan"><h3 style="padding:8px 0">Heute nicht dran</h3>${l.map(m => `<div class="row"><span class="grow"><b>${esc(m.name)}</b><div class="soft">${esc(upper(rhythm(m)))}</div></span></div>`).join("")}</div>` : ""))(H.meds.filter(m => m.every > 1 && !dueOn(m, H.day)))}
      <h3>Letzte 4 Wochen</h3><div class="month">${WEEKDAYS.map(d => `<span class="soft small">${d}</span>`).join("")}${Array.from({ length: 28 }, (_, n) => shift(first, n)).map(day => { const p = planned(day), n = p.filter(m => took(m.id, day)).length, full = p.length && n === p.length; return `<button data-do="medday" data-id="${day}" class="${full ? "full" : ""}" ${day > H.day || !p.length && !H.log.some(e => e.day === day) ? "disabled" : ""} aria-label="${dateOf(dayMs(day))}, ${n} von ${p.length}"><i style="height:${p.length && !full ? n / p.length * 100 : 0}%"></i><span>${+day.slice(8)}</span></button>`; }).join("")}</div>
      ${H.log.length ? `<button class="second" data-do="medcsv">${icon("table")}CSV teilen</button>` : ""}
      <p class="soft small">Die Seite erinnert und hakt ab, sie prüft keine Wechselwirkungen. Maßgeblich sind Verordnung und Packungsbeilage. Etwas vergessen? Nimm nicht die doppelte Menge.</p></div>${tabs()}`;
  },
  medday() {
    const p = planned(ui.medday), more = H.log.filter(e => e.day === ui.medday && !p.some(m => m.id === e.id)).map(e => ({ id: e.id, name: e.name, amount: e.amount }));
    return `<div class="page">${backTop(dateOf(dayMs(ui.medday)))}<div class="plan">${[...p, ...more].map(m => medRow(m, ui.medday, "medpast")).join("")}</div></div>`;
  },
  medplan() {
    return `<div class="page">${backTop("Dein Plan", `<button class="second" data-do="medform" data-id="">${icon("add")}Neu</button>`)}
      <div>${[...H.meds].sort((a, b) => a.time - b.time).map(m => `<button class="row" data-do="medform" data-id="${m.id}"><span class="soft" style="width:24px">${stepOf(m.time)}.</span><span class="grow"><b>${esc(m.name)}</b><div class="soft">${esc(m.amount || "Menge eintragen")}${rhythm(m) ? ", " + rhythm(m) : ""}${m.remind === false ? ", ohne Erinnerung" : ""}</div></span><span class="soft">${icon("next")}</span></button>`).join("") || '<p class="soft">Noch nichts im Plan.</p>'}</div>
      <button class="card" role="switch" aria-checked="${H.names}" data-do="mednames"><span class="grow"><b>Namen am Sperrbildschirm</b><div class="soft">Sonst steht dort nur „Erinnerung“.</div></span><span class="switch"></span></button>
      <button class="card" data-do="battery"><span class="grow"><b>Erinnerungen kommen nicht?</b><div class="soft">Öffne die App-Info, dann Akku, und wähle „Nicht eingeschränkt“.</div></span>${icon("next")}</button></div>`;
  },
  medform() {
    const m = ui.medform, field = (key, label, more) => `<label class="soft">${label}<input class="field" style="margin-top:6px" data-m="${key}" ${more}></label>`;
    return `<div class="page">${backTop(m.id ? "Ändern" : "Hinzufügen", m.id ? `<button class="disc" data-do="medremove" aria-label="Löschen">${icon("trash")}</button>` : "")}
      ${field("name", "Name", `maxlength="60" value="${esc(m.name)}"`)}${field("amount", "Menge laut Verordnung oder Packung", `maxlength="60" value="${esc(m.amount || "")}"`)}${amountHint(m) ? `<p class="soft small">${esc(amountHint(m))}</p>` : ""}${field("hint", "Hinweis", `maxlength="100" value="${esc(m.hint || "")}"`)}
      <h3>Reihenfolge</h3>${orderChips(m)}
      <div class="seg" role="group" aria-label="Wie oft"><button data-do="medrhythm" data-to="" aria-pressed="${!(m.every > 1)}">Wochentage</button><button data-do="medrhythm" data-to="1" aria-pressed="${m.every > 1}">Alle paar Tage</button></div>
      ${m.every > 1 ? `<div class="card" style="display:block"><div class="top"><button class="disc" style="background:var(--track)" data-do="medevery" data-by="-1" aria-label="Öfter">${icon("minus")}</button><b class="grow" style="text-align:center">Alle ${m.every} Tage</b><button class="disc" style="background:var(--track)" data-do="medevery" data-by="1" aria-label="Seltener">${icon("add")}</button></div>
        <label class="soft" style="display:block;margin-top:12px">Nächste Einnahme<input class="field" style="margin-top:6px;background:var(--track)" type="date" data-m="first" min="${H.day}" value="${m.first}"></label><p class="soft small" style="margin-top:8px">Danach: ${[1, 2, 3].map(i => dateOf(dayMs(shift(m.first, m.every * i)))).join(", ")} An den Tagen dazwischen erinnert die App nicht.</p></div>`
      : `<div class="chips wrap" role="group" aria-label="Tage">${WEEKDAYS.map((d, n) => `<button data-do="medset" data-n="${n}" aria-pressed="${!!((m.days >> n) & 1)}">${d}</button>`).join("")}</div>`}
      <button class="card" role="switch" aria-checked="${m.remind !== false}" data-do="medremind"><span class="grow">Erinnern</span><span class="switch"></span></button>${m.remind !== false ? field("time", "Uhrzeit der Erinnerung", `type="time" value="${hm(m.time)}"`) : ""}
      <button class="main" data-do="medsave">Speichern</button></div>`;
  },
  weight() {
    const w = H.weights, now = w[0], today = w.find(x => x.day === (ui.wday || H.day)), week = before(7), month = before(30), value = ui.kg ?? today?.kg ?? now?.kg ?? "";
    return `<div class="page">${fitSeg()}<div class="top"><div class="grow"><div class="soft">Gewicht${now ? ", " + dateOf(dayMs(now.day)) : ""}</div><h1>${now ? kilo(now.kg) + " kg" : "Noch kein Eintrag"}</h1></div>${w.length ? `<button class="second" data-do="wcsv">${icon("table")}CSV</button>` : ""}</div>
      ${now && (week && week !== now || month && month !== now) ? `<p class="soft">${[week && week !== now ? `${signed(now.kg - week.kg)} kg seit ${dateOf(dayMs(week.day))}` : "", month && month !== now && month !== week ? `${signed(now.kg - month.kg)} kg seit ${dateOf(dayMs(month.day))}` : ""].filter(Boolean).join(", ")}</p>` : ""}
      <div class="card" style="display:block"><div class="stepper"><button class="disc" style="background:var(--track)" data-do="wstep" data-by="-0.1" aria-label="100 Gramm weniger">${icon("minus")}</button><label><input data-w="kg" inputmode="decimal" placeholder="0,0" value="${value === "" ? "" : kilo(+value)}">kg</label><button class="disc" style="background:var(--track)" data-do="wstep" data-by="0.1" aria-label="100 Gramm mehr">${icon("add")}</button></div>
        <input class="field" type="date" data-w="day" style="margin:12px 0;background:var(--track)" aria-label="Tag" max="${H.day}" value="${ui.wday || H.day}"><button class="main" data-do="wsave">${today ? "Ändern" : "Eintragen"}</button></div>
      ${weightChart()}
      ${w.length ? `<div>${w.slice(0, ui.wall ? 9999 : 10).map(x => `<div class="row" style="min-height:52px;padding:0"><span class="grow">${dateOf(dayMs(x.day), x.day.slice(0, 4) !== H.day.slice(0, 4))}</span>${x.hc ? '<span class="soft small">Uhr</span>' : ""}<b>${kilo(x.kg)} kg</b><button class="disc" style="background:none" data-do="${x.hc ? "whide" : "wremove"}" data-id="${x.day}" aria-label="${dateOf(dayMs(x.day))} löschen">${icon("close")}</button></div>`).join("")}</div>${w.length > 10 && !ui.wall ? '<button class="second" data-do="wall">Alle zeigen</button>' : ""}` : ""}</div>${tabs()}`;
  },
};
function weightChart() {
  const spans = [[30, "1 Monat"], [90, "3 Monate"], [365, "1 Jahr"]], from = shift(H.day, -(ui.wspan || 90)), all = H.weights.filter(w => w.day >= from).reverse();
  if (H.weights.length < 2) return "";
  const seg = `<div class="seg">${spans.map(([n, t]) => `<button data-do="wspan" data-n="${n}" aria-pressed="${(ui.wspan || 90) === n}">${t}</button>`).join("")}</div>`;
  if (all.length < 2) return seg + '<p class="soft">Zu wenige Einträge in diesem Zeitraum.</p>';
  // The line is the mean of the 7 days up to each entry: single days go up and down.
  const mean = w => { const l = H.weights.filter(x => x.day <= w.day && x.day > shift(w.day, -7)); return l.reduce((t, x) => t + x.kg, 0) / l.length; }, t0 = dayMs(all[0].day), t1 = dayMs(all.at(-1).day), kg = all.map(w => w.kg), mid = (Math.min(...kg) + Math.max(...kg)) / 2, half = Math.max(1, (Math.max(...kg) - Math.min(...kg)) / 2 * 1.1);
  const X = w => 42 + (dayMs(w.day) - t0) / (t1 - t0) * 268, Y = v => 60 - (v - mid) / half * 50;
  return `${seg}<div class="card" style="display:block"><svg viewBox="0 0 320 120" style="display:block;width:100%" role="img" aria-label="Gewicht von ${kilo(all[0].kg)} auf ${kilo(all.at(-1).kg)} kg">${[mid + half, mid, mid - half].map(v => `<path d="M42 ${Y(v)}H314" stroke="var(--track)" stroke-width="1"/><text x="0" y="${Y(v) + 4}" fill="var(--soft)" font-size="12">${kilo(v)}</text>`).join("")}
    ${all.map(w => `<circle cx="${X(w).toFixed(1)}" cy="${Y(w.kg).toFixed(1)}" r="2.500" fill="var(--soft)"/>`).join("")}<path d="M${all.map(w => X(w).toFixed(1) + " " + Y(mean(w)).toFixed(1)).join("L")}" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/></svg><div class="top soft small" style="padding-top:6px"><span class="grow">${dateOf(dayMs(all[0].day))}</span><span>Linie: Schnitt über 7 Tage</span><span class="grow" style="text-align:right">${dateOf(dayMs(all.at(-1).day))}</span></div></div>`;
}
const shareCsv = (rows, name) => { const cell = v => { v = String(v ?? ""); if (/^[=+@-]/.test(v)) v = "'" + v; return v.includes(CELL) || /["\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }; Phone.share(btoa(unescape(encodeURIComponent("\ufeff" + rows.map(r => r.map(cell).join(CELL)).join("\r\n") + "\r\n"))), name, "text/csv"); };
const german = day => (EN ? day : day.split("-").reverse().join("."));
const healthActs = {
  medtick(d) { tickMeds([d.id], H.day, !took(d.id, H.day)); render(); }, medall(d) { tickMeds(d.id.split(","), H.day, true); render(); }, medday(d) { ui.medday = d.id; render(); },
  medpast(d) { tickMeds([d.id], ui.medday, !took(d.id, ui.medday)); render(); }, medplan() { ui.medplan = true; render(); },
  medform(d) { ui.medform = d.id ? { days: 127, ...med(d.id), ...(med(d.id).every > 1 ? { first: nextDue(med(d.id), took(d.id, H.day) ? shift(H.day, 1) : H.day) } : {}) } : { name: "", amount: "", hint: "", time: 480, days: 127, from: H.day }; render(); },
  medrhythm(d) { const m = ui.medform; if (d.to) { m.every = m.every > 1 ? m.every : 5; m.first = m.first >= H.day ? m.first : H.day; } else { delete m.every; delete m.first; } render(); },
  medevery(d) { const m = ui.medform; m.every = Math.max(2, Math.min(90, m.every + +d.by)); render(); },
  medset(d) { ui.medform.days = (ui.medform.days ^ (1 << +d.n)) || ui.medform.days; render(); }, medorder(d) { ui.medform.time = +d.to; render(); }, medremind() { ui.medform.remind = ui.medform.remind === false; render(); },
  medsave() { const m = ui.medform; m.name = m.name.trim(); if (m.every > 1 && !(m.first >= H.day)) m.first = H.day; { const o = med(m.id); if (o?.every > 1 && o.every === m.every && dueOn(o, m.first)) m.first = o.first; } if (!m.name) { document.querySelector("[data-m=name]").focus(); return; } readHealth(); save("meds", m.id ? H.meds.map(x => (x.id === m.id ? m : x)) : [...H.meds, { ...m, id: "m" + Date.now() }]); ui.medform = null; render(); },
  medremove() { const m = med(ui.medform.id); save("meds", H.meds.filter(x => x.id !== m.id)); ui.medform = null; gone(m.name, () => save("meds", [...H.meds, m])); },
  mednames() { Phone.names(!H.names); render(); }, battery() { Phone.battery(); },
  medcsv() { shareCsv([["Datum", "Mittel", "Menge"], ...[...H.log].sort((a, b) => a.day.localeCompare(b.day)).map(e => [german(e.day), e.name, e.amount])], "Einnahme.csv"); },
  wstep(d) { const v = ui.kg ?? H.weights.find(x => x.day === (ui.wday || H.day))?.kg ?? H.weights[0]?.kg; if (v == null) { document.querySelector("[data-w=kg]").focus(); return; } ui.kg = Math.round((v + +d.by) * 10) / 10; render(); },
  wsave() { const day = ui.wday || H.day, v = ui.kg ?? H.weights.find(x => x.day === day)?.kg ?? H.weights[0]?.kg; if (!(v >= 20 && v <= 400)) { document.querySelector("[data-w=kg]").focus(); return; } readHealth(); save("weights", [...H.weights.filter(x => x.day !== day), { day, kg: Math.round(v * 10) / 10 }].sort((a, b) => b.day.localeCompare(a.day))); ui.kg = ui.wday = null; document.activeElement?.blur(); render(); },
  // What Health Connect holds stays there: the app only leaves that day out.
  whide(d) { const old = planOf().noweight || []; savePlan({ noweight: [...old, d.id] }); gone("Gewicht", () => savePlan({ noweight: old })); },
  wremove(d) { const w = H.weights.find(x => x.day === d.id); save("weights", H.weights.filter(x => x !== w)); gone(`${kilo(w.kg)} kg`, () => save("weights", [...H.weights, w].sort((a, b) => b.day.localeCompare(a.day)))); },
  wspan(d) { ui.wspan = +d.n; render(); }, wall() { ui.wall = true; render(); }, wcsv() { shareCsv([["Datum", "Gewicht in kg"], ...[...H.weights].reverse().map(w => [german(w.day), kilo(w.kg)])], "Gewicht.csv"); },
};
