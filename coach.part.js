// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
// THE GUIDED TRAINING: the plan of the day, one exercise after the other, with sets and breaks on one page.
// What is left of it also goes to the phone as a list of single sets (syncCoach), so that a tap in the notification can note the next one, even while the page sleeps (Coach.java).
const BREAKS = [0, 30, 45, 60, 90, 120, 180], minSec = s => `${Math.floor(s / 60)}:${two(s % 60)}`;
const autoRest = () => !planOf().norest;
const restOf = e => planOf().rests?.[e.id] ?? (!e.m?.length ? 0 : HEAVY.includes(e.id) ? 120 : REST); // stretching and the like need none, heavy lifts a longer one
const wantSets = e => planOf().today?.sets?.[e.id] ?? (e.k === "m" ? 1 : 3);
const doneSets = e => S.ex.find(x => x.id === e.id)?.sets.length || 0;
const coachOn = () => !!S.start && !planOf().today?.free && !!taken()?.length;
const coachList = () => taken().map(e => ({ e, want: wantSets(e), done: doneSets(e), skip: (planOf().today.skip || []).includes(e.id) }));
const coachOpen = () => { const cur = planOf().today?.cur, l = coachList().filter(x => x.done < x.want && !x.skip); return [...l.filter(x => x.e.id === cur), ...l.filter(x => x.e.id !== cur)]; };
const saveToday = what => savePlan({ today: { ...planOf().today, ...what } });
// What is set on the page belongs to one set of one exercise; the next one starts anew.
const coachDraft = e => draftOf("coachSet", e.id + "/" + doneSets(e), e);
const cleanSet = (e, set) => Object.fromEntries(FIELDS[e.k].map(f => [f, Number.isFinite(+set[f]) ? +set[f] : 0]));

function coachSteps() {
  const out = [], put = (e, n, want, set, again) => out.push({ id: e.id, n: e.n, g: e.g, k: e.k, m: e.m || [], set: cleanSet(e, set), rest: autoRest() ? restOf(e) : 0, label: want ? `Satz ${n} von ${want}` : "Noch ein Satz", ...(want ? { no: n, of: want } : {}), text: setText(cleanSet(e, set)) + perSide(e), ...(perSide(e) ? { each: true } : {}), ...(again ? { again: true } : {}), ...(W.on && !again && n === doneSets(e) + 1 ? { best: newBest(e, cleanSet(e, set)).replace("Neuer Bestwert: ", "") } : {}) });
  if (taken()?.length && !planOf().today.free) { for (const [i, x] of coachOpen().entries()) { const set = !i && coachOn() ? coachDraft(x.e) : nextSet(x.e); for (let n = x.done + 1; n <= x.want; n++) put(x.e, n, x.want, set); } }
  else if (S.start) { const e = planOf().last && S.ex.some(x => x.id === planOf().last) && exercise(planOf().last); if (e && e.k !== "m") put(e, 0, 0, S.ex.find(x => x.id === e.id).sets.at(-1), true); }
  return out;
}
let coachSent = null;
const syncCoach = () => { if (ui.past) return; const j = JSON.stringify(coachSteps()); if (j !== coachSent) { coachSent = j; Phone.coach(j); } syncWatch(); };

// One more set, from whatever page. Returns nothing; ui.cheer says when it is the best so far.
function addSet(e, set) {
  const list = doing().map(x => ({ ...x })), now = list.find(x => x.id === e.id), one = cleanSet(e, set);
  ui.cheer = ui.past ? "" : newBest(e, one);
  if (now) now.sets = [...now.sets, one]; else list.push({ id: e.id, n: e.n, g: e.g, k: e.k, sets: [one] });
  setDoing(list);
  if (!now && e.m && e.m.length) { if (ui.past) change(ui.past, { sel: ALL.filter(id => session(ui.past).sel.includes(id) || e.m.includes(id)) }); else { S.picks = ALL.filter(id => S.picks.includes(id) || e.m.includes(id)); Phone.picks(JSON.stringify(S.picks)); } }
  if (ui.past) return;
  if (!S.start) Phone.begin();
  savePlan({ last: e.id });
  if (ui.cheer) winOnce({ id: `best-${e.id}-${S.start}`, at: Date.now(), icon: "weight", title: "Neuer Bestwert", text: `${e.n}: ${ui.cheer.replace("Neuer Bestwert: ", "")}` });
  if (autoRest() && restOf(e)) { Phone.restStart(restOf(e)); restOver = restEnd = 0; restSeen = ""; syncRest(); }
}

const breakChips = e => `<h3>Pause nach dem Satz</h3><div class="chips wrap">${BREAKS.map(s => `<button data-do="breakset" data-id="${e.id}" data-to="${s}" aria-pressed="${autoRest() && restOf(e) === s}">${s ? minSec(s) : "Aus"}</button>`).join("")}</div>`;
const cheer = () => (ui.cheer ? `<div class="card" role="status"><span class="accent">${icon("check")}</span><b class="grow">${esc(ui.cheer)}</b></div>` : "");

function coachPage() {
  const l = coachList(), x = coachOpen()[0], next = coachOpen()[1], sets = S.ex.flatMap(e => e.sets).length, kg = S.ex.reduce((t, e) => t + e.sets.reduce((a, s) => a + (s.r || 0) * (s.w || 0), 0), 0);
  const head = `<div class="top"><div class="grow"><div class="soft">${x ? `Übung ${l.indexOf(l.find(y => y.e.id === x.e.id)) + 1} von ${l.length}` : "Plan geschafft"}</div><h1 id="time">${running(Date.now() - S.start)}</h1></div>${x ? `<button class="second" data-do="end">${icon("stop")}Stopp</button>` : ""}</div>
    <div class="steps" aria-hidden="true">${l.map(y => `<i style="--part:${Math.min(1, y.done / y.want)}" class="${x && y.e.id === x.e.id ? "now" : ""}"></i>`).join("")}</div>`;
  const rows = `<div class="plan"><h3 style="padding:8px 0">Dein Plan</h3>${l.map(y => `<button class="row" data-do="coachto" data-id="${y.e.id}" ${x && y.e.id === x.e.id ? 'aria-current="step"' : ""}>${thumb(y.e)}<span class="grow"><b>${esc(y.e.n)}</b><div class="soft">${y.done ? esc(setsText(S.ex.find(z => z.id === y.e.id))) : y.skip ? "Übersprungen" : esc(setText(cleanSet(y.e, nextSet(y.e))) + perSide(y.e))}</div></span><span class="${y.done >= y.want ? "accent" : "soft"}">${y.done >= y.want ? icon("check") : `${y.done}/${y.want}`}</span></button>`).join("")}</div><button class="second" data-do="coachfree">Frei trainieren</button>`;
  if (!x) return `<div class="page">${head}${cheer()}<div class="card" style="display:block"><b>Alles erledigt</b><p class="soft" style="margin-top:4px">${count(sets, "Satz", "Sätze")}${kg ? `, zusammen ${Math.round(kg).toLocaleString(LOC)} kg bewegt` : ""}.</p></div><button class="main" data-do="end">${icon("stop")}Training beenden</button>${rows}</div>${tabs()}`;
  const e = x.e, d = coachDraft(e), old = lastOf(e.id), t = target(e);
  return `<div class="page">${head}<div><h2 style="font-size:24px">${esc(e.n)}</h2><div class="soft">Satz ${x.done + 1} von ${x.want}${e.hint ? ". " + esc(e.hint) : ""}</div></div>
    ${cheer()}${DRAW[e.id] ? `<button class="show low" data-do="coachhow" data-id="${e.id}" id="show" aria-label="Anleitung zu ${esc(e.n)}"></button>` : e.steps || e.care ? `<button class="card" data-do="coachhow" data-id="${e.id}"><span class="grow"><b>So geht es</b></span>${icon("next")}</button>` : ""}
    ${FIELDS[e.k].map(f => stepperOf(f, d, e)).join("")}
    <button class="main" data-do="coachset">Satz fertig</button>
    <div class="soft">${[old ? `Zuletzt ${dateOf(old.at)}: ${esc(setsText(old))}` : "", t?.why && !x.done ? esc(t.why) : "", next ? `Danach: ${esc(next.e.n)}` : "Das ist die letzte Übung"].filter(Boolean).join("<br>")}</div>
    <div class="top"><button class="second grow" data-do="coachskip" data-id="${e.id}">Überspringen</button><button class="disc" data-do="coachsets" data-id="${e.id}" data-by="-1" aria-label="Ein Satz weniger">${icon("minus")}</button><span>${x.want === 1 ? "1 Satz" : x.want + " Sätze"}</span><button class="disc" data-do="coachsets" data-id="${e.id}" data-by="1" aria-label="Ein Satz mehr">${icon("add")}</button></div>
    ${breakChips(e)}${rows}</div>${tabs()}`;
}
const stepperOf = (f, d, e) => `<div class="stepper"><button class="disc" data-do="step" data-f="${f}" data-by="-1" aria-label="${UNIT[f][0]} weniger">${icon("minus")}</button><label><input data-f="${f}" inputmode="decimal" value="${num(d[f])}">${UNIT[f][0]}${f === "w" ? "" : perSide(e)}</label><button class="disc" data-do="step" data-f="${f}" data-by="1" aria-label="${UNIT[f][0]} mehr">${icon("add")}</button></div>`;
const coachActs = {
  coachset() { read(); const x = coachOpen()[0]; if (!x) return render(); addSet(x.e, coachDraft(x.e)); saveToday({ cur: x.done + 1 < x.want ? x.e.id : null }); render(); if (coachOpen()[0]?.e.id !== x.e.id) document.querySelector(".page").scrollTop = 0; },
  coachto(d) { const t = planOf().today, x = coachList().find(y => y.e.id === d.id); if (x.done >= x.want) { Object.assign(ui, { ex: d.id, draft: null, how: false }); return render(); } ui.cheer = ""; saveToday({ cur: d.id, skip: (t.skip || []).filter(i => i !== d.id) }); render(); document.querySelector(".page").scrollTop = 0; },
  coachskip(d) { ui.cheer = ""; saveToday({ skip: [...(planOf().today.skip || []), d.id], cur: null }); render(); document.querySelector(".page").scrollTop = 0; },
  coachsets(d) { const e = exercise(d.id), n = Math.max(1, Math.min(10, wantSets(e) + +d.by)); saveToday({ sets: { ...planOf().today.sets, [d.id]: n } }); render(); },
  coachfree() { saveToday({ free: true }); render(); }, coachback() { saveToday({ free: false }); ui.tab = "train"; render(); document.querySelector(".page").scrollTop = 0; },
  coachhow(d) { Object.assign(ui, { ex: d.id, draft: null, how: true }); moveAt = 0; render(); },
  breakset(d) { savePlan({ rests: { ...planOf().rests, [d.id]: +d.to }, norest: false }); render(); }, norest() { savePlan({ norest: autoRest() }); render(); },
};
