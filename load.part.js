// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
// WEIGHTS TO START WITH, for an exercise with no set of its own yet. Where there are sets, target() in plan.part.js goes on from those.
// [share of the body weight for 3 sets of 10 with about 2 left, kind: h a dumbbell in each hand, o one dumbbell in both, b a bar, m cable or machine]. Own cautious estimates for somebody
// who trains now and then; order of size as in common tables for beginners. Where the person has done something alike, that counts more than these.
const START = {
  "incline-bank": [0.35, "b"], "incline-kh": [0.13, "h"], "floor-press": [0.15, "h"], butterfly: [0.3, "m"], "reverse-butterfly": [0.2, "m"], schulterdruecken: [0.25, "m"], seitheben: [0.06, "h"], "face-pulls": [0.15, "m"], schulterheben: [0.2, "h"],
  rudern: [0.45, "m"], rueckenstrecker: [0, "m"], rdl: [0.45, "b"], kabelzug: [0.5, "m"], bizeps: [0.1, "h"], trizeps: [0.2, "m"], "trizeps-ueberkopf": [0.13, "o"], kniebeugen: [0.45, "b"], kreuzheben: [0.6, "b"], "hip-thrust": [0.5, "b"], "glute-bridge": [0.3, "b"], beinpresse: [0.8, "m"], ausfallschritt: [0.08, "h"], beinbeuger: [0.25, "m"], "wrist-curls": [0.035, "h"], "reverse-wrist-curls": [0.02, "h"], "griff-halten": [0.06, "h"], "farmer-walk": [0.1, "h"], pallof: [0.1, "m"],
};
const LEVELS = { low: [0.5, "Vorsichtig", "Neu dabei oder lange nicht trainiert"], mid: [1, "Mittel", "Du trainierst schon"], high: [1.3, "Kräftig", "Seit Jahren regelmäßig"] }, BAR = 20;
const youth = age => age < 18, ageing = age => (age < 40 ? 1 : age < 50 ? 0.95 : age < 60 ? 0.9 : age < 70 ? 0.8 : 0.7);
// {age, kg, level}. A weight that was noted in the last half year goes before the one from the form.
const bodyOf = () => { const b = planOf().body; if (!b) return null; const w = H?.weights[0]; const kg = w && w.day > shift(H.day, -183) && w.kg > 0 ? w.kg : +b.kg; return kg > 0 && b.age > 0 ? { ...b, kg } : null; };
// What the person moves, against the table: 1 is as in the table. From the best set of the last 4 months, as if 10 were done with 2 left (formula of Epley).
function strengths(b) {
  const best = {}; for (const x of S.log) { if (daysAgo(x.start) > 120) break; for (const e of x.ex || []) if (START[e.id]?.[0]) for (const s of e.sets) if (s.w > 0 && s.r > 0) best[e.id] = Math.max(best[e.id] || 0, s.w * (1 + Math.min(s.r, 15) / 30) / 1.4); }
  return Object.entries(best).map(([id, w]) => ({ id, of: w / (START[id][0] * b.kg * ageing(b.age)) })).filter(x => x.of < 3); // beyond that it is the machine that counts differently
}
// Known exercises tell about a new one as far as they use the same muscles; the same kind of equipment tells more. The own estimate stays in as a counterweight.
function guess(e) {
  const b = bodyOf(), own = START[e.id]; if (!b || youth(b.age) || !own || e.k !== "w" && e.k !== "h") return null; if (!own[0]) return { w: 0, from: [] };
  const by = byId(), level = LEVELS[b.level] || LEVELS.low; let all = 0.5, sum = 0.5 * Math.log(level[0]); const from = [];
  for (const x of strengths(b)) {
    const m = by[x.id]?.m || []; let near = 0; e.m.forEach((a, i) => { const j = m.indexOf(a); if (j >= 0) near += !i && !j ? 1 : !i || !j ? 0.4 : 0.15; });
    if (!near) continue; near *= START[x.id][1] === own[1] ? 1 : 0.5; all += near; sum += near * Math.log(x.of); from.push([near, x.id]);
  }
  const step = own[1] === "h" && LIGHT.includes(e.id) ? 1 : 2.5, w = own[0] * b.kg * ageing(b.age) * Math.max(0.4, Math.min(HAND.includes(e.id) ? 1 : 1.8, Math.exp(sum / all)));
  return { w: Math.max(step, Math.floor(w / step + 0.15) * step), from: from.sort((p, q) => q[0] - p[0]).slice(0, 2).map(([, id]) => by[id].n) };
}
const guessWhy = (e, g) => (!g.w ? "Beginne ohne Zusatzgewicht." : `Geschätzt aus deinem Körpergewicht${g.from.length ? " und deinen Sätzen bei " + g.from.join(" und ") : ""}.${START[e.id][1] === "h" ? " Gemeint ist eine Hantel, also je Hand." : START[e.id][1] === "o" ? " Gemeint ist eine Hantel in beiden Händen." : START[e.id][1] === "b" ? (g.w < BAR ? " Das ist weniger als eine leere Langhantel (20 kg): Nimm eine leichtere Stange oder Hanteln." : " Mit Stange gerechnet.") : " Maschinen und Kabelzüge zeigen verschieden an."} Der erste Satz ist zum Testen: Am Ende sollten noch etwa 2 saubere Wiederholungen gehen.`);

// Asked for once, on the page of the exercises, and changed from there.
const bodyLine = () => { const b = bodyOf(); return b ? `<button class="link small" style="width:100%;text-align:center" data-do="body">Startgewichte für ${b.age} Jahre, ${num(b.kg)} kg, ${(LEVELS[b.level] || LEVELS.low)[1].toLowerCase()}. Ändern</button>` : `<button class="card" data-do="body" style="background:var(--track);margin:8px 0"><span class="grow"><b>Gewichte vorschlagen lassen</b><div class="soft">Trag Alter und Körpergewicht ein.</div></span>${icon("next")}</button>`; };
const bodyPages = {
  body() {
    const f = ui.body, noted = H.weights[0] && H.weights[0].day > shift(H.day, -183);
    return `<div class="page">${backTop("Startgewichte")}<p class="soft">Für Übungen, die du noch nie eingetragen hast. Bei allen anderen geht die App von deinen letzten Sätzen aus.</p>
      <label class="soft">Alter in Jahren<input class="field" style="margin-top:6px" data-y="age" inputmode="numeric" maxlength="3" value="${esc(f.age ?? "")}"></label>
      <label class="soft">Körpergewicht in kg<input class="field" style="margin-top:6px" data-y="kg" inputmode="decimal" maxlength="5" ${noted ? "disabled" : ""} value="${esc(String(f.kg ?? "").replace(".", DOT))}"></label>${noted ? '<p class="soft small">Aus deinem letzten Eintrag unter Fitness, Gewicht.</p>' : ""}
      <h3>Wie viel traust du dir zu?</h3>${Object.entries(LEVELS).map(([k, [, n, t]]) => `<button class="card" role="radio" aria-checked="${f.level === k}" data-do="bodylevel" data-to="${k}"><span class="check">${icon("check")}</span><span class="grow"><b>${n}</b><div class="soft">${t}</div></span></button>`).join("")}
      ${f.wrong ? `<div class="card alert" role="alert">${f.wrong}</div>` : ""}<button class="main" data-do="bodysave">Speichern</button>${planOf().body ? '<button class="second" data-do="bodyoff">Keine Gewichte schätzen</button>' : ""}
      <p class="soft small">Die Angaben bleiben auf diesem Handy und in deinem Backup, falls du eins nutzt. Die Werte sind Schätzungen und ersetzen keine Einweisung. Bei Schmerzen oder Vorerkrankungen frag vorher Arzt oder Physiotherapeut.</p></div>`;
  },
};
const bodyActs = {
  body() { const b = bodyOf(); ui.body = b ? { ...b } : { level: "low", kg: H.weights[0]?.kg }; render(); document.querySelector(".page").scrollTop = 0; }, bodylevel(d) { ui.body.level = d.to; render(); },
  bodysave() { const f = ui.body, age = Math.round(+f.age), kg = parseFloat(String(f.kg).replace(",", ".")); f.wrong = !(age >= 10 && age <= 100) ? "Trag dein Alter ein, zwischen 10 und 100." : !(kg >= 30 && kg <= 250) ? "Trag dein Gewicht ein, zwischen 30 und 250 kg." : ""; if (!f.wrong) { savePlan({ body: { age, kg, level: f.level } }); ui.body = null; } render(); },
  bodyoff() { savePlan({ body: null }); ui.body = null; render(); },
};
