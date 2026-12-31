// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
// EXERCISES OF ONE'S OWN, typed in or proposed by the AI in the chat, with steps. They lie in S.own: { id, n, g, k, hint, m, sided, steps: [], care, like, by }.
// like: an exercise of the app that looks nearly the same. Its drawing stands in, and the page says so.
const COUNTS = { wdh_kg: "w", wdh: "r", sekunden: "s", sekunden_kg: "h", minuten: "m" }, COUNTED = { w: "Wdh. und kg", r: "Wiederholungen", s: "Sekunden", h: "Sekunden und kg", m: "Minuten" };
const drawId = id => { if (DRAW[id]) return id; const l = exercise(id)?.like; return l && DRAW[l] ? l : null; };
const stepsOf = e => (HOW[e.id] ? HOW[e.id].slice(0, 3) : e.steps || []), careOf = e => (HOW[e.id] ? HOW[e.id][3] : e.care || "");
const isOwn = id => S.own.some(o => o.id === id);
const saveOwn = list => { S.own = list; Phone.own(JSON.stringify(list)); };

// A block ```uebung of the agent. What does not fit is left out: a wrong muscle, a link, a text that is too long. Null where not even the name is good.
const musclesFrom = x => { const f = flat(x); return NAMES[x] ? [x] : ALL.filter(id => flat(id) === f || flat(NAMES[id]) === f || f.length > 5 && flat(NAMES[id]).startsWith(f)).concat(Object.keys(GROUPS).filter(g => [g, shown(g)].some(y => flat(y) === f)).flatMap(g => GROUPS[g])); };
const groupFor = (name, m) => Object.keys(CATALOG).find(g => [g, shown(g)].some(x => flat(x) === flat(name || ""))) || Object.keys(GROUP_MUSCLES).find(g => GROUP_MUSCLES[g][0] === m) || Object.keys(GROUP_MUSCLES).find(g => GROUP_MUSCLES[g].includes(m)) || Object.keys(CATALOG).at(-1);
const twinOf = n => Object.values(catalog()).flat().find(e => [e.n, ...(ALSO[e.id] || [])].some(x => flat(x) === flat(n)));
function readNew(o) {
  const n = bare(o.name, 60), list = v => (Array.isArray(v) ? v : typeof v === "string" ? v.split(/[,;]/) : []).slice(0, 12).filter(x => typeof x === "string"); if (flat(n).length < 2) return null;
  const m = [...new Set(list(o.muskeln).flatMap(x => musclesFrom(x.trim())))].slice(0, 6), like = o.aehnlich && twinOf(String(o.aehnlich)), steps = list(Array.isArray(o.schritte) ? o.schritte : []).map(t => bare(t, 240)).filter(Boolean).slice(0, 6), care = bare(o.achte, 240), hint = bare(o.hinweis, 80);
  return { art: "uebung", day: H.day, n, g: groupFor(o.gruppe, m[0]), k: COUNTS[o.zaehlt] || "w", m, ...(hint ? { hint } : {}), ...(o.je_seite === true ? { sided: true } : {}), ...(steps.length ? { steps } : {}), ...(care ? { care } : {}), ...(like && drawId(like.id) ? { like: drawId(like.id) } : {}) };
}
//<de
const TEACH_RULES = () => `Möchte die Person eine neue Übung in die App aufnehmen oder eine Anleitung dazu, hänge für jede Übung einen eigenen Block an, der mit \`\`\`uebung beginnt, mit JSON darin: {"name":"Wandsitz","gruppe":"Beine","zaehlt":"sekunden","je_seite":false,"muskeln":["quads","gesaess"],"hinweis":"höchstens 60 Zeichen","schritte":["Ausgangsstellung","Bewegung","Rückweg"],"achte":"häufigster Fehler oder wann man aufhört","aehnlich":"Kniebeugen"}. zaehlt ist ${Object.keys(COUNTS).join(", ")}. gruppe ist eine von: ${Object.keys(CATALOG).join(", ")}. muskeln, der wichtigste zuerst, nur aus: ${ALL.map(m => `${m} (${NAMES[m]})`).join(", ")}. aehnlich ist eine der möglichen Übungen, deren Bewegung fast gleich aussieht, sonst lass es weg. Schreib neue Übungen nicht in eine Datei: Die App liest nur diesen Block, und erst wenn die Person ihn bestätigt, steht die Übung in der App.`;
//de>
// An exercise that the person added before gets the new words; what they counted in it stays.
function writeNew(p) {
  read(); const old = S.own, twin = twinOf(p.n), { art, day, ...e } = p;
  if (twin && !isOwn(twin.id)) return () => {};
  saveOwn(twin ? old.map(o => (o.id === twin.id ? { ...o, ...e, n: o.n, g: o.g, k: o.k, by: "ki" } : o)) : [...old, { id: "own-" + Date.now(), ...e, m: e.m.length ? e.m : GROUP_MUSCLES[e.g] || [], by: "ki" }]);
  return () => saveOwn(old);
}
function newCard(p, did, at, n) {
  const twin = twinOf(p.n), there = twin && !isOwn(twin.id), open = twin ? `<button class="second" style="width:100%;margin-top:10px;background:var(--track)" data-do="ex" data-id="${twin.id}">Ansehen</button>` : "";
  if (there) return `<div class="card entry" style="display:block"><b>${esc(twin.n)}</b><div class="soft small">Diese Übung gibt es schon in der App.</div>${open}</div>`;
  return `<div class="card entry" style="display:block"><span class="small label">${twin && !did ? "Neue Anleitung für deine Übung" : "Neue Übung"}</span><br><b>${esc(p.n)}</b><div class="soft small">${esc([shown(p.g), COUNTED[p.k] + perSide(p), p.m.length ? namesOf(p.m) : ""].filter(Boolean).join(", "))}</div>
    ${p.steps ? `<ol class="points">${p.steps.map(t => `<li>${esc(t)}</li>`).join("")}</ol>` : '<p class="soft small" style="margin-top:6px">Ohne Anleitung.</p>'}${p.care ? `<p class="small" style="margin-top:6px"><b class="accent">Achte darauf</b> ${esc(p.care)}</p>` : ""}
    ${did ? `<div class="${did === "ja" ? "accent" : "soft"}" style="margin-top:6px">${did === "ja" ? "Hinzugefügt" : "Nicht hinzugefügt"}</div>${did === "ja" ? open : ""}` : `<div class="top" style="margin-top:10px"><button class="second grow" style="background:var(--accent);color:var(--onAccent)" data-do="entryyes" data-at="${at}" data-n="${n}">${icon("check")}${twin ? "Übernehmen" : "Hinzufügen"}</button><button class="second" style="background:var(--track)" data-do="entryno" data-at="${at}" data-n="${n}">Nein</button></div>`}</div>`;
}

const teachPages = {
  how() {
    const e = exercise(ui.ex), id = drawId(ui.ex), x = id && DRAW[id], steps = stepsOf(e), care = careOf(e);
    return `<div class="page"><div class="top"><button class="disc" data-do="close" aria-label="Zurück">${icon("back")}</button><div class="grow"><h2>${esc(e.n)}</h2><div class="soft">So geht es</div></div></div>
      ${x ? `<button class="show" data-do="pause" id="show" aria-label="Bewegung anhalten oder abspielen"></button>${id === e.id ? "" : `<p class="soft small">Das Bild zeigt eine ähnliche Übung: ${esc(exercise(id)?.n || "")}. Es gilt die Anleitung darunter.</p>`}
      ${id === e.id && (x.stills || x.frames.length === 2 && !x.loop) ? `<div class="stills">${(x.stills || [[0, "Start"], [1, "Ende"]]).map(([i, t]) => `<div class="show">${still(id, i)}<span class="small soft">${t}</span></div>`).join("")}</div>` : ""}` : e.m.length ? `<div class="body2" aria-hidden="true">${["front", "back"].map(s => toned(s, [e.m[0]], e.m.slice(1))).join("")}</div>` : ""}
      ${steps.length ? `<ol>${steps.map(t => `<li>${esc(t)}</li>`).join("")}</ol>` : ""}
      ${care ? `<div class="card" style="display:block"><b class="accent">Achte darauf</b><p style="margin-top:4px">${esc(care)}</p></div>` : ""}
      <p class="soft small">${e.by === "ki" ? "Diese Anleitung kommt von deiner KI und kann Fehler haben. Lass dir die Übung im Zweifel zeigen." : isOwn(e.id) ? "Diese Anleitung hast du selbst eingetragen." : "Allgemeine Anleitung."} Bei Schmerz, Kribbeln oder Taubheit abbrechen. Vorgaben deiner Behandler gehen vor.</p></div>`;
  },
  own() {
    const o = ui.own, used = o.id && (S.log.some(x => (x.ex || []).some(e => e.id === o.id)) || S.ex.some(e => e.id === o.id)), pick = (key, all) => `<div class="chips wrap">${all.map(([v, t]) => `<button data-do="ownset" data-key="${key}" data-to="${v}" aria-pressed="${o[key] === v}">${t}</button>`).join("")}</div>`;
    return `<div class="page">${backTop(o.id ? "Übung bearbeiten" : "Eigene Übung")}
      <input class="field" id="name" data-o="n" maxlength="60" placeholder="Name" aria-label="Name" value="${esc(o.n)}">
      ${agent() && C.ready ? `<button class="card" data-do="ownask"><span class="accent">${icon("chat")}</span><span class="grow"><b>Von deiner KI beschreiben lassen</b><div class="soft">Gruppe, Muskeln und Anleitung kommen im Chat als Vorschlag.</div></span>${icon("next")}</button>` : ""}
      <h3>Gruppe</h3>${pick("g", Object.keys(CATALOG).map(g => [g, shown(g)]))}${used ? `<p class="soft small">Gezählt werden ${COUNTED[o.k]}. Das bleibt so, weil schon Sätze eingetragen sind.</p>` : `<h3>Was du zählst</h3>${pick("k", Object.entries(COUNTED))}`}
      <label class="soft">Anleitung, ein Schritt pro Zeile<textarea class="field" style="margin-top:6px;height:auto;padding:12px 14px" rows="4" data-o="how" maxlength="1500" placeholder="Muss nicht sein">${esc(o.how || "")}</textarea></label>
      <label class="soft">Achte darauf<input class="field" style="margin-top:6px" data-o="care" maxlength="240" placeholder="Muss nicht sein" value="${esc(o.care || "")}"></label>
      <button class="main" data-do="ownsave">${o.id ? "Speichern" : "Hinzufügen"}</button>${o.id ? '<button class="second" data-do="owndrop">Übung löschen</button>' : ""}</div>`;
  },
};
const teachActs = {
  own() { ui.own = { n: "", g: ui.group === EVERY ? Object.keys(CATALOG)[0] : ui.group, k: "w" }; render(); }, ownset(d) { ui.own[d.key] = d.to; render(); },
  ownedit(d) { const o = S.own.find(x => x.id === d.id); ui.own = { ...o, how: (o.steps || []).join("\n") }; render(); },
  ownsave() {
    const { how, ...o } = ui.own, n = o.n.trim(); if (!n) { document.getElementById("name").focus(); return; } read();
    const was = S.own.find(x => x.id === o.id), steps = (how || "").split("\n").map(t => t.replace(/^\s*(?:\d+[.)]|[-*•])\s*/, "").trim()).filter(Boolean).slice(0, 8), care = (o.care || "").trim(), id = o.id || "own-" + Date.now(), e = { ...o, id, n, steps, care };
    if (!steps.length) delete e.steps; if (!care) delete e.care; if (was && was.g !== o.g) delete e.m; if (was?.by && (JSON.stringify(was.steps || []) !== JSON.stringify(steps) || (was.care || "") !== care)) delete e.by;
    saveOwn(was ? S.own.map(x => (x.id === id ? e : x)) : [...S.own, e]); Object.assign(ui, { own: null, ex: id, draft: null, how: false }); render();
  },
  owndrop() { read(); const old = S.own, o = ui.own; saveOwn(old.filter(x => x.id !== o.id)); Object.assign(ui, { own: null, ex: null, how: false }); gone(o.n, () => saveOwn(old)); },
  ownask() { const n = ui.own.n.trim(); if (!n) { document.getElementById("name").focus(); return; } Object.assign(ui, { own: null, ex: null, tab: "chat" }); render(); say(`Schlag mir die Übung „${n}“ zum Eintragen vor, mit kurzer Anleitung.`, []); },
};
