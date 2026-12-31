// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
// ENTRIES FROM THE CHAT: "3 × 10 Rudern mit 40 kg" becomes a card, and only a tap on it writes anything. The phone reads plain phrases itself; for all else the agent may add a block
// ```eintrag with JSON. Whatever a block says, it can only propose sets, a weight, a tick for something that is already in the plan, or a new exercise (teach.part.js).
const flat = t => String(t).toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").replace(/[^a-z0-9]+/g, " ").trim();
//<de
// Both languages, whatever the page speaks.
const STOP = new Set(["mit", "und", "die", "der", "das", "auf", "heute", "gestern", "vorgestern", "kilo", "satz", "saetze", "wdh", "wiederholungen", "gemacht", "habe", "noch", "sekunden", "minuten", "trage", "bitte", "training", "uebung", "press", "heben", "strecken", "with", "today", "yesterday", "kilos", "sets", "reps", "seconds", "minutes", "please", "exercise", "raises", "extension"]);
//de>
// Other names for an exercise, where a shorter name of another one is part of them.
//<de
const ALSO = { "griff-halten": ["Statischer Griff isometrisch", "Isometrischer Griff", "Griff halten"], "farmer-walk": ["Farmers Walk", "Farmer's Walk", "Farmers Carry"], "wrist-curls": ["Handgelenk Curls", "Wrist Curl"], "reverse-wrist-curls": ["Reverse Wrist Curl"], "trizeps-ueberkopf": ["Trizeps überkopf", "Überkopf Trizeps", "Trizepsstrecken"], beinheben: ["Beinheben", "Leg Raises"], "fahrrad-crunch": ["Fahrrad Crunch", "Bicycle Crunches"], fersentippen: ["Fersentippen", "Heel Touches"], vierfuessler: ["Vierfüßler", "Bird Dog"], ausfallschritt: ["Ausfallschritt", "Lunges"], "side-plank": ["Side Planks", "Seitstütz"] };
//de>
// The exercise that a phrase names: the longest full name in it, else the only one that shares a long word with it.
function namedExercise(text) {
  const t = " " + flat(text) + " ", all = [...new Map(Object.values(catalog()).flat().map(e => [e.id, e])).values()], full = all.flatMap(e => [e.n, ...(ALSO[e.id] || [])].map(n => ({ e, n: flat(n) }))).filter(({ n }) => t.includes(" " + n + " ") || t.replace(/ /g, "").includes(n.replace(/ /g, "")) && n.length > 6).sort((a, b) => b.n.length - a.n.length);
  if (full.length) return full[0].e;
  const words = t.trim().split(" ").filter(x => x.length > 4 && !STOP.has(x)), near = all.filter(e => { const n = flat(e.n); return words.some(x => n.split(" ").some(y => y.length > 4 && !STOP.has(y) && (y === x || y.endsWith(x) || x.endsWith(y) || y.startsWith(x)))); });
  return near.length === 1 ? near[0] : null;
}
// "Today" is the day on which it was written, not the one on which it is read.
function namedDay(text, base) {
  const t = text.toLowerCase(), m = t.match(/\b(\d{1,2})\.\s?(\d{1,2})\.(\d{4})?/); if (/vorgestern|day before yesterday/.test(t)) return shift(base, -2); if (/gestern|yesterday/.test(t)) return shift(base, -1);
  if (m) { const y = +base.slice(0, 4), of = n => `${n}-${two(+m[2])}-${two(+m[1])}`; return m[3] ? of(m[3]) : of(y) > base ? of(y - 1) : of(y); }
  const i = ["am sonntag|on sunday", "am montag|on monday", "am dienstag|on tuesday", "am mittwoch|on wednesday", "am donnerstag|on thursday", "am freitag|on friday", "am samstag|on saturday"].findIndex(d => new RegExp("\\b(?:" + d + ")").test(t)); if (i >= 0) { const back = (new Date(dayMs(base)).getDay() - i + 7) % 7; return shift(base, -(back || 7)); }
  return base;
}
const dec = s => parseFloat(String(s).replace(",", ".")), goodDay = d => /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(dayMs(d)) && shift(d, 0) === d && d <= H.day && d >= shift(H.day, -366);
const goodSets = (e, l) => { const out = (Array.isArray(l) ? l : []).slice(0, 12).map(s => (e.k === "s" ? { s: Math.round(+s.s) } : e.k === "h" ? { s: Math.round(+s.s), w: Math.round((+s.w || 0) * 100) / 100 } : e.k === "m" ? { m: Math.round(+s.m * 10) / 10 } : { r: Math.round(+s.r), ...(e.k === "w" ? { w: Math.round((+s.w || 0) * 100) / 100 } : {}) })); return out.length && out.every(s => (s.r == null || s.r >= 1 && s.r <= 200) && (s.w == null || s.w >= 0 && s.w <= 600) && (s.s == null || s.s >= 1 && s.s <= 3600) && (s.m == null || s.m > 0 && s.m <= 300) && Object.values(s).every(Number.isFinite)) ? out : null; };

// What the person wrote, without any model. Questions and plans are no entries.
function readPhrase(text, base = H.day) {
  if (!text || text.length > 600 || /\?|\b(soll|sollte|kann ich|könnte|wie viel|warum|möchte|will|plan|morgen|vorschlag|ziel|zum beispiel|statt|nicht|should|could|can i|how much|how many|why|want|tomorrow|suggest|goal|for example|instead|not|don't)\b/i.test(text)) return [];
  const day = namedDay(text, base), out = [], n = "(\\d{1,3}(?:[.,]\\d{1,2})?)", x = "\\s*[x×*]\\s*";
  if (!goodDay(day)) return [];
  const kg = text.match(new RegExp(`(?:wiege|gewicht|waage|gewogen|weigh|weight|weighed|scale)\\D{0,25}${n}\\s*(?:kg|kilo)`, "i")); if (kg && dec(kg[1]) >= 30 && dec(kg[1]) <= 300 && !namedExercise(text)) return [{ art: "gewicht", day, kg: Math.round(dec(kg[1]) * 10) / 10 }];
  if (/\b(genommen|eingenommen|took|taken)\b/i.test(text)) { const t = " " + flat(text) + " ", ids = H.meds.filter(m => t.includes(" " + flat(m.name) + " ")).map(m => m.id); if (ids.length) return [{ art: "einnahme", day, ids }]; }
  for (const part of text.split(/[\n;]+|\.\s+|,?\s+(?:und |and )?(?:dann|danach|then|after that)\s+|,\s+(?=\d{1,2}\s*[x×*]\s*\d{1,3}(?![\d.,]*\s*(?:kg|kilo)))/i)) {
    const e = namedExercise(part); if (!e) continue; let sets = [], m;
    const all = [...part.matchAll(new RegExp(`(\\d{1,3})${x}${n}\\s*(?:kg|kilo)`, "gi"))], three = part.match(new RegExp(`(\\d{1,2})${x}(\\d{1,3})${x}${n}\\s*(?:kg|kilo)?`, "i")), weight = part.match(new RegExp(`${n}\\s*(?:kg|kilo)`, "i"));
    if (three) sets = Array(+three[1]).fill({ r: +three[2], w: dec(three[3]), s: +three[2] });
    else if (all.length && !/s(?:ä|ae)tze|sets/i.test(part)) sets = all.map(a => ({ r: +a[1], w: dec(a[2]) }));
    else if ((m = part.match(new RegExp(`(\\d{1,2})\\s*(?:[x×*]|mal|times|s(?:ä|ae)tze?(?:\\s*(?:à|a|mit|zu|von|je))?|sets?(?:\\s*(?:of|with))?)\\s*(\\d{1,3})\\s*(min)?`, "i")))) sets = Array(Math.min(12, +m[1])).fill({ r: +m[2], s: +m[2] * (m[3] ? 60 : 1), m: +m[2], w: weight ? dec(weight[1]) : 0 });
    else if ((m = part.match(/(\d{1,3})\s*(wdh|wiederholungen|reps?|sek|sec|s\b|min)/i))) sets = [{ r: +m[1], s: +m[1] * (/min/i.test(m[2]) ? 60 : 1), m: +m[1], w: weight ? dec(weight[1]) : 0 }];
    sets = goodSets(e, sets); if (sets) out.push({ art: "training", day, id: e.id, sets });
  }
  return out;
}
// What the agent proposes. Anything that does not fit is left out, not repaired.
function readBlock(json, base = H.day) {
  let l; try { l = JSON.parse(json); } catch { return []; }
  return (Array.isArray(l) ? l : [l]).slice(0, 10).map(o => {
    if (!o || typeof o !== "object") return null; if (o.art === "uebung" || !o.art && o.name) return readNew(o); const day = o.tag == null ? base : String(o.tag); if (!goodDay(day)) return null;
    if (o.art === "gewicht") { const kg = Math.round(+o.kg * 10) / 10; return kg >= 30 && kg <= 300 ? { art: "gewicht", day, kg } : null; }
    if (o.art === "einnahme") { const m = H.meds.find(m => flat(m.name) === flat(o.mittel || "")); return m ? { art: "einnahme", day, ids: [m.id] } : null; }
    if (o.art !== "training") return null; const e = namedExercise(String(o.uebung || "")), sets = e && goodSets(e, (Array.isArray(o.saetze) ? o.saetze : []).map(s => ({ r: s?.wdh, w: s?.kg, s: s?.sekunden, m: s?.minuten }))); return sets ? { art: "training", day, id: e.id, sets } : null;
  }).filter(Boolean);
}
//<de
const ENTRY_RULES = () => `Nennt die Person etwas, das sie gemacht hat und eintragen will (Sätze einer Übung, ihr Gewicht oder eine Einnahme), hänge ans Ende deiner Antwort einen Block an, der mit \`\`\`eintrag beginnt, mit JSON darin. Beispiele: {"art":"training","tag":"${H.day}","uebung":"Rudern","saetze":[{"wdh":10,"kg":40}]} oder {"art":"gewicht","tag":"${H.day}","kg":80.5} oder {"art":"einnahme","tag":"${H.day}","mittel":"Zink"}. Die App zeigt daraus einen Vorschlag, den die Person selbst bestätigt. Sag deshalb nie, du hättest etwas eingetragen. Erfinde keine Werte, frag nach, wenn etwas fehlt. Mögliche Übungen: ${[...new Set(Object.values(catalog()).flat().map(e => e.n))].join(", ")}.
${TEACH_RULES()}`;
//de>

// The cards. m.in keeps what the person decided: {"0": "ja" | "nein"}.
// What nobody answered within 2 days is no longer offered. The same words are only read once.
const READ = new Map(), saidOn = m => dayKey((m.at || 0) - 3 * 3600000);
const phraseOf = m => { const k = [m.t, saidOn(m), S.own.length, H.meds.map(x => x.name)].join("|"); if (!READ.has(k)) { if (READ.size > 400) READ.clear(); READ.set(k, readPhrase(m.t, saidOn(m))); } return READ.get(k); };
const proposalsOf = (m, i) => { if (!m.in && saidOn(m) < shift(H.day, -2)) return []; if (m.r === "user") return phraseOf(m); const q = C.msgs[i - 1]; return q?.r === "user" && phraseOf(q).length ? [] : pieces(m.t).filter(x => x.entry != null).flatMap(x => readBlock(x.entry, saidOn(m))); };
const entryText = p => (p.art === "uebung" ? [p.n] : p.art === "gewicht" ? [`Gewicht ${kilo(p.kg)} kg`] : p.art === "einnahme" ? p.ids.map(id => `${med(id)?.name || "Mittel"} genommen`) : [exercise(p.id)?.n || "", p.sets.map(setText).join(", ")]);
const targetOf = p => { if (p.art !== "training") return ""; if (p.day === H.day && S.start) return "Kommt zum laufenden Training."; const s = S.log.find(x => dayKey(x.start) === p.day); return s ? `Kommt zum Training um ${clock(s.start)}.` : `Neues Training, etwa ${lengthOf(p)} min.`; };
const lengthOf = p => Math.max(10, p.sets.length * 3);
const entryCards = (m, i) => proposalsOf(m, i).map((p, n) => { const did = m.in?.[n]; if (p.art === "uebung") return newCard(p, did, m.at, n); const [a, b] = entryText(p); return `<div class="card entry" style="display:block"><b>${esc(a)}</b>${b ? `<div>${esc(b)}</div>` : ""}<div class="soft small">${dateOf(dayMs(p.day))} ${did ? "" : targetOf(p)}</div>${did ? `<div class="${did === "ja" ? "accent" : "soft"}" style="margin-top:6px">${did === "ja" ? "Eingetragen" : "Nicht eingetragen"}</div>` : `<div class="top" style="margin-top:10px"><button class="second grow" style="background:var(--accent);color:var(--onAccent)" data-do="entryyes" data-at="${m.at}" data-n="${n}">${icon("check")}Eintragen</button><button class="second" style="background:var(--track)" data-do="entryno" data-at="${m.at}" data-n="${n}">Nein</button></div>`}</div>`; }).join("");
const entryMark = (at, n, what) => { readChat(); Phone.chatPut("msgs", JSON.stringify(C.msgs.map(m => { if (String(m.at) !== String(at)) return m; const now = { ...m.in }; if (what) now[n] = what; else delete now[n]; return { ...m, in: now }; }))); };
function writeEntry(p) {
  if (p.art === "uebung") return writeNew(p); read(); readHealth(); const old = { ex: S.ex, picks: S.picks, log: S.log, weights: H.weights, med: H.log };
  if (p.art === "gewicht") { save("weights", [...H.weights.filter(w => w.day !== p.day), { day: p.day, kg: p.kg }].sort((a, b) => b.day.localeCompare(a.day))); return () => save("weights", old.weights); }
  if (p.art === "einnahme") { tickMeds(p.ids, p.day, true); return () => save("medlog", old.med); }
  const e = exercise(p.id), merge = ex => { const l = (ex || []).map(x => ({ ...x })), now = l.find(x => x.id === e.id); if (now) now.sets = [...now.sets, ...p.sets]; else l.push({ id: e.id, n: e.n, g: e.g, k: e.k, sets: p.sets }); return l; }, sel = s => ALL.filter(m => s.includes(m) || e.m.includes(m));
  if (p.day === H.day && S.start) { Phone.ex(JSON.stringify(merge(S.ex))); Phone.picks(JSON.stringify(sel(S.picks))); return () => { Phone.ex(JSON.stringify(old.ex)); Phone.picks(JSON.stringify(old.picks)); }; }
  const s = S.log.find(x => dayKey(x.start) === p.day), min = lengthOf(p);
  Phone.log(JSON.stringify(s ? S.log.map(x => (x === s ? { ...x, ex: merge(x.ex), sel: sel(x.sel) } : x)) : [...S.log, { start: p.day === H.day ? Date.now() - min * 60000 : new Date(dayMs(p.day)).setHours(18, 0, 0, 0), min, sel: sel([]), ex: merge([]) }].sort((a, b) => b.start - a.start)));
  return () => Phone.log(JSON.stringify(old.log));
}
const entryActs = {
  entryyes(d) { const i = C.msgs.findIndex(m => String(m.at) === d.at), p = i >= 0 && !C.msgs[i].in?.[d.n] && proposalsOf(C.msgs[i], i)[+d.n]; if (!p) return; const back = writeEntry(p); entryMark(d.at, d.n, "ja"); gone(entryText(p)[0] + (p.art === "uebung" ? " hinzugefügt" : " eingetragen"), () => { back(); entryMark(d.at, d.n, ""); }, true); },
  entryno(d) { entryMark(d.at, d.n, "nein"); render(); },
};
