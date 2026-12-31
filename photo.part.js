// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
// PHOTOS for posture and progress. The files stay in the app (Photos.java); P.list says what they are: {id, day, kind}.
let P = { list: [], fresh: "", target: "" };
const PICS = new Map(), KINDS_OF = { haltung: "Haltung", gewicht: "Fortschritt", waage: "Waage", chat: "Chat" };
const pic = (id, px = 300) => { const k = id + "/" + px; if (!PICS.has(k)) { if (PICS.size > 60) PICS.clear(); PICS.set(k, "data:image/jpeg;base64," + Phone.photo(id, px)); } return PICS.get(k); };
const savePhotos = list => { P.list = list; Phone.put("photos", JSON.stringify(list)); };
// A photo came from the camera or the gallery: it finds its place, once.
const readPhotos = () => {
  P = JSON.parse(Phone.photos()); if (!P.fresh) return;
  const id = P.fresh, kind = P.target in KINDS_OF ? P.target : "chat"; Phone.put("photofresh", ""); P.fresh = "";
  savePhotos([{ id, day: H.day, kind }, ...P.list]); lookNew(P.list[0]);
  if (kind === "chat") { ui.attach = [...(ui.attach || []), id].slice(-4); ui.tab = "chat"; } else { ui.tab = "fit"; ui.fit = "photos"; ui.photo = id; }
};
const kgOn = day => H.weights.find(w => w.day === day)?.kg;
const label = p => (VIEWS_OF[p.view] ? VIEWS_OF[p.view] + ", " : "") + dateOf(dayMs(p.day), p.day.slice(0, 4) !== H.day.slice(0, 4)) + (kgOn(p.day) ? `, ${kilo(kgOn(p.day))} kg` : "");
const adder = (kind, title, text) => `<div class="card"><span class="grow"><b>${title}</b><div class="soft small">${text}</div></span><button class="disc" style="background:var(--track)" data-do="${CAM_KINDS.includes(kind) ? "camopen" : "shoot"}" data-kind="${kind}" aria-label="${title}, Kamera">${icon("camera")}</button><button class="disc" style="background:var(--track)" data-do="fetchpic" data-kind="${kind}" aria-label="${title}, Galerie">${icon("picture")}</button></div>`;
const POSTURE = "Prüfe meine Haltung auf diesem Foto: Kopf, Schultern, Wirbelsäule, Becken, Knie. Sag kurz, was du siehst und was wegen Blickwinkel oder Kleidung unsicher ist. Nenne höchstens 3 passende Übungen, am liebsten aus meiner App.", SCALE = "Lies auf diesem Foto die Zahl auf der Waage ab. Antworte nur mit dem Gewicht in kg. Ist sie nicht sicher lesbar, sag das.";
fitPages.photos = () => {
  const list = P.list.filter(p => ui.pkind === "alle" || p.kind === ui.pkind), kinds = [...new Set(P.list.map(p => p.kind))];
  return `<div class="page">${fitSeg()}${adder("haltung", "Haltung", "Ganzer Körper, von vorne oder der Seite")}${adder("gewicht", "Fortschritt", "Gleicher Ort, gleiches Licht")}${adder("waage", "Waage", "Dein Agent liest das Gewicht ab")}${postureCard()}
    ${kinds.length > 1 ? `<div class="chips wrap">${["alle", ...kinds].map(k => `<button data-do="pkind" data-to="${k}" aria-pressed="${ui.pkind === k}">${KINDS_OF[k] || "Alle"}</button>`).join("")}</div>` : ""}
    ${list.length ? `<div class="pics">${list.map(p => `<button data-do="photo" data-id="${p.id}" aria-label="${KINDS_OF[p.kind]}, ${label(p)}"><img src="${pic(p.id)}" alt=""><span class="small">${label(p)}</span></button>`).join("")}</div>` : ""}
    ${list.length ? `<button class="second" data-do="photosall">${icon("picture")}${(l => (l.some(p => !p.out) ? (l.length === 1 ? "1 Foto" : l.length + " Fotos") + " in die Galerie speichern" : "Alle noch einmal in die Galerie"))(photosNew())}</button>` : ""}${lookSwitch()}
    <p class="soft small">Von selbst legt die App ihre Kopien nicht in die Galerie und nicht ins Backup: Deinstallierst du sie, sind sie weg. In der Galerie kann deine Cloud sie mitsichern. Deine KI sieht nur, was du ihr schickst.</p></div>${tabs()}`;
};
const photoPages = {
  photo() {
    const p = P.list.find(x => x.id === ui.photo); if (!p) { ui.photo = null; return fitPages.photos(); }
    const other = P.list.filter(x => x.id !== p.id && x.kind === p.kind && (!p.view || !x.view || x.view === p.view)), with2 = other.find(x => x.id === ui.beside), x = ui.plumb ?? 50;
    const shot = (q, big) => `<div class="shot" ${big ? 'data-do="plumb"' : ""}><img src="${pic(q.id, big && !with2 ? 1280 : 700)}" alt="${KINDS_OF[q.kind]}, ${label(q)}">${ui.lines && p.kind !== "waage" ? `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${[20, 40, 60, 80].map(y => `<path d="M0 ${y}H100"/>`).join("")}<path class="plumb" d="M${x} 0V100"/></svg>` : ""}<span class="small">${label(q)}</span></div>`;
    return `<div class="page">${backTop(KINDS_OF[p.kind], `<button class="disc" data-do="photogone" aria-label="Foto löschen">${icon("trash")}</button>`)}
      ${with2 && ui.layer ? `<div class="wipe"><div class="two">${shot(with2)}${shot(p)}</div><input type="range" id="cut" min="0" max="100" value="50" aria-label="Zwischen den Fotos schieben"></div><div class="top soft small"><span class="grow">Links: ${label(with2)}</span><span>Rechts: ${label(p)}</span></div>` : `<div class="shots">${with2 ? shot(with2) : ""}${shot(p, true)}</div>`}
      ${with2 ? `<button class="second" data-do="layer">${ui.layer ? "Nebeneinander zeigen" : "Übereinander legen"}</button>` : ""}
      ${lookKinds.includes(p.kind) && !p.view ? `<div class="card" style="display:block"><b>Welche Seite zeigt das Foto?</b><p class="soft small" style="margin:2px 0 10px">Dann vergleicht die App nur gleiche Seiten.</p><div class="seg" style="background:var(--track)">${Object.entries(VIEWS_OF).map(([v, t]) => `<button data-do="photoview" data-to="${v}">${t}</button>`).join("")}</div></div>` : ""}
      ${lookCard(p)}<div class="top"><button class="second grow" data-do="photosave">${icon("picture")}In die Galerie</button><button class="second grow" data-do="photoshare">${icon("share")}Teilen</button></div>
      ${p.kind === "waage" ? "" : `<button class="card" role="switch" aria-checked="${!!ui.lines}" data-do="lines"><span class="grow"><b>Hilfslinien</b><div class="soft">Tippe ins Foto, um die senkrechte Linie zu verschieben.</div></span><span class="switch"></span></button>`}
      ${p.kind === "waage" ? `<button class="main" data-do="photoask" data-what="scale" ${agent() ? "" : "disabled"}>Gewicht ablesen lassen</button>` : p.kind === "chat" ? `<button class="main" data-do="photoask" data-what="posture" ${agent() ? "" : "disabled"}>Haltung prüfen lassen</button>` : agent() ? `<button class="second" data-do="photoask" data-what="posture">Im Chat besprechen</button>` : ""}
      ${lookKinds.includes(p.kind) ? "" : agent() ? `<p class="soft small">Das Foto geht dabei an ${C.kind === "other" ? "deinen Server" : "deinen Agenten"}. Er kann sich irren, eine Untersuchung ersetzt das nicht.</p>` : '<p class="soft small">Dafür brauchst du den Chat. Du schaltest ihn hinter dem Schloss auf der ersten Seite ein.</p>'}
      ${other.length && p.kind !== "waage" ? `<h3>Vergleichen mit</h3><div class="chips">${other.map(q => `<button data-do="beside" data-id="${q.id}" aria-pressed="${ui.beside === q.id}">${label(q)}</button>`).join("")}</div>` : ""}</div>`;
  },
};
const photoActs = {
  shoot(d) { Phone.pick(true, d.kind); }, fetchpic(d) { Phone.pick(false, d.kind); }, pkind(d) { ui.pkind = d.to; render(); }, photo(d) { Object.assign(ui, { photo: d.id, beside: null, plumb: null }); render(); document.querySelector(".page").scrollTop = 0; },
  lines() { ui.lines = !ui.lines; render(); }, plumb(d, e) { if (!ui.lines) return; const r = e.target.closest(".shot").getBoundingClientRect(); ui.plumb = Math.max(1, Math.min(99, (e.clientX - r.left) / r.width * 100)); render(); }, beside(d) { ui.beside = ui.beside === d.id ? null : d.id; render(); },
  photogone() { const p = P.list.find(x => x.id === ui.photo), old = P.list; savePhotos(old.filter(x => x !== p)); ui.photo = null; gone("Foto", () => { clearTimeout(p.timer); const { timer, ...rest } = p; savePhotos([...P.list, rest].sort((a, b) => b.id - a.id)); }); p.timer = setTimeout(() => { if (!P.list.some(x => x.id === p.id)) { Phone.photoDelete(p.id); PICS.clear(); } }, 9000); },
  photoask(d) { const p = P.list.find(x => x.id === ui.photo); if (C.busy) return; ui.photo = null; ui.tab = "chat"; say(d.what === "scale" ? SCALE : POSTURE, [p.id], d.what === "scale" ? p.day : null); },
  attach(d) { ui.adding = !ui.adding; render(); }, unattach(d) { ui.attach = ui.attach.filter(x => x !== d.id); render(); },
  weighed(d) { readHealth(); save("weights", [...H.weights.filter(x => x.day !== d.day), { day: d.day, kg: +d.kg }].sort((a, b) => b.day.localeCompare(a.day))); render(); toEnd(); },
};
// The number that the agent read off the scale, to take over with a tap.
const offered = () => { const a = C.msgs.at(-1), q = C.msgs.at(-2); if (!q?.scale || a?.r !== "assistant") return ""; const l = [...a.t.matchAll(/(\d{2,3})(?:[.,](\d{1,2}))?/g)].map(m => +(m[1] + "." + (m[2] || 0))).filter(v => v >= 30 && v <= 300); if (new Set(l).size !== 1) return ""; const kg = Math.round(l[0] * 10) / 10; return kgOn(q.scale) === kg ? `<p class="soft">${kilo(kg)} kg ist für ${dateOf(dayMs(q.scale))} eingetragen.</p>` : `<button class="second" style="width:100%;margin-bottom:12px" data-do="weighed" data-day="${q.scale}" data-kg="${kg}">${icon("check")}${kilo(kg)} kg für ${dateOf(dayMs(q.scale))} eintragen</button>`; };

// WHAT THE AGENT KNOWS: after each change of the person's own entries it gets the new state, and keeps it in a file. Only OpenClaw, only what is shared.
let tellTimer, tellTried = 0;
const tells = () => agent() === "claw" && C.ready && C.share.tell !== false && ["train", "watch", "meds"].some(shares);
const inputs = () => markOf(JSON.stringify([shares("train") && S.log.slice(0, 20), shares("watch") && H.weights.filter(w => !w.hc).slice(0, 20), shares("meds") && [H.meds, H.log.filter(e => e.day >= shift(H.day, -7)).sort((a, b) => (a.day + a.id).localeCompare(b.day + b.id))]]));
//<de
const inform = now => {
  clearTimeout(tellTimer); if (!tells() || C.telling || S.start && !now) return; const mark = inputs(); if (!now && (C.told === mark || C.toldError && tellTried && Date.now() - tellTried < 900000)) return;
  tellTimer = setTimeout(() => {
    read(); readHealth(); readChat(); if (!tells() || C.busy || C.telling) return; tellTried = Date.now();
    Phone.chatTell(JSON.stringify({ model: C.model || "openclaw/default", user: "muskel-figur-stand-" + H.day, messages: [{ role: "user", content: `[Automatische Mitteilung aus meiner App Muskel Figur, ${H.day} ${clock(Date.now())}]
Schreibe den folgenden Stand in die Datei muskel-figur.md in deinem Arbeitsbereich und ersetze den alten Inhalt ganz. Vermerke in deinem Gedächtnis, falls es dort noch nicht steht: Bei Fragen zu Training, Gewicht, Uhr-Werten oder Einnahme zuerst muskel-figur.md lesen, auch außerhalb der App. Antworte danach nur mit OK.${W.on && W.agent ? "\n" + CHEER_RULES + " In den allermeisten Fällen ist nichts Besonderes dabei, dann lass den Block weg." : ""}

${facts()}` }] }), inputs());
  }, now ? 0 : Math.max(8000, tellTried + 120000 - Date.now()));
};
//de>
const toldCard = () => !tells() ? "" : `<div class="card"><span class="grow"><b>${C.telling ? "Wird mitgeteilt …" : C.toldAt ? "Zuletzt mitgeteilt " + dateOf(C.toldAt) + ", " + clock(C.toldAt) : "Noch nichts mitgeteilt"}</b>${C.toldError ? `<div class="soft small" style="overflow-wrap:anywhere">${esc(C.toldError)}</div>` : ""}</span><button class="second" style="background:var(--track)" data-do="tellnow" ${C.telling ? "disabled" : ""}>Jetzt</button></div>`;
photoActs.tellnow = () => { inform(true); };
