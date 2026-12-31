// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
// PHOTOS FOR THE PERSON'S OWN AI: those of one day together, with the ones before to compare. What the person asked for waits until the AI can be reached, and the answer stays with the photos.
// planOf().looks = [{ key, ids, old }], the first one goes first. Nothing is sent without a tap, or the switch for new photos.
let L = {}, lookTried = 0; const looks = () => planOf().looks || [], readLook = () => { L = JSON.parse(Phone.errand("look")); }, lookCan = () => !!agent() && C.ready;
const lookKinds = ["haltung", "gewicht"], byView = l => SERIES.map(v => l.find(p => p.view === v)).filter(Boolean);
// The photos of the same day and kind, one of each side; without sides just this one. The ones before: at least 13 days older if there are such, else the last day before.
function lookSet(p) {
  const same = P.list.filter(x => x.kind === p.kind && x.day === p.day), now = p.view ? byView([p, ...same]) : [p], days = [...new Set(P.list.filter(x => x.kind === p.kind && x.day < p.day && x.view).map(x => x.day))].sort().reverse(), day = days.find(d => d <= shift(p.day, -13)) || days[0];
  return { ids: now.map(x => x.id), old: day ? byView(P.list.filter(x => x.kind === p.kind && x.day === day)).filter(x => !p.view || now.some(y => y.view === x.view)).map(x => x.id) : [] };
}
const lookAdd = p => { const s = lookSet(p), key = s.ids.join("-") + "/" + Date.now(); savePlan({ looks: [...looks().filter(l => !l.ids.some(id => s.ids.includes(id))), { key, ...s }].slice(-10) }); };
//<de
function lookText(now, old) {
  const side = { side: "von der Seite", front: "von vorne", back: "von hinten" }, name = (p, i) => `Foto ${i + 1} ${side[p.view] || "ohne Angabe der Seite"}`, day = p => dateOf(dayMs(p.day), true);
  return `[Automatische Anfrage aus meiner App Muskel Figur: Fotos einordnen]
Am ${day(now[0])} aufgenommen: ${now.map(name).join(", ")}.${old.length ? ` Zum Vergleich vom ${day(old[0])}: ${old.map((p, i) => name(p, i + now.length)).join(", ")}.` : ""}
Schreib auf ${EN ? "Englisch" : "Deutsch, per Du"}, sachlich und in höchstens 8 Sätzen:
1. Was du an der Haltung siehst: Kopf, Schultern, Wirbelsäule, Becken, Knie.
2. ${old.length ? "Was sich an Haltung und Muskulatur gegenüber den früheren Fotos erkennbar verändert hat. Siehst du keinen klaren Unterschied, sag das." : "Es gibt noch keine früheren Fotos. Sag, worauf ich beim nächsten Mal achten soll, damit man vergleichen kann: Abstand, Licht, Stand."}
3. Eine oder zwei passende Kraftübungen.
Sag, was wegen Licht, Blickwinkel oder Kleidung unsicher ist. Stell keine Diagnose, bewerte weder Aussehen noch Gewicht und schätze kein Körperfett. Benutze keine Werkzeuge, schreib keine Datei und hänge keine Blöcke an.`;
}
//de>
// The answer goes to its photos. Called each time the page is drawn, before it.
function lookTake() {
  const l = looks()[0]; if (!l) return; readLook(); if (L.busy || L.key !== l.key || !L.text) return;
  const text = pieces(L.text).filter(x => x.words).map(x => x.words).join("\n").trim().slice(0, 4000) || L.text.slice(0, 4000); savePhotos(P.list.map(p => (l.ids.includes(p.id) ? { ...p, note: text, noted: Date.now() } : p))); savePlan({ looks: looks().filter(x => x.key !== l.key) });
}
// Tried again by itself: every 3 minutes while the app is open, and when it is opened.
function lookGo(now) {
  const l = looks()[0]; if (!l || !lookCan()) return; readLook(); if (L.busy) return;
  const of = ids => ids.map(id => P.list.find(p => p.id === id)).filter(Boolean), mine = of(l.ids), old = of(l.old); if (!mine.length) return savePlan({ looks: looks().slice(1) });
  if (!now && L.key === l.key && L.error && Date.now() - Math.max(L.at, lookTried) < 180000) return; lookTried = Date.now();
  Phone.errandGo("look", JSON.stringify({ model: C.model || (C.kind === "claw" ? "openclaw/default" : ""), ...(C.kind === "claw" ? { user: "muskel-figur-fotos-" + H.day } : {}), messages: [{ role: "user", content: [{ type: "text", text: lookText(mine, old) }, ...[...mine, ...old].map(p => ({ type: "image_url", image_url: { url: "data:image/jpeg;base64," + Phone.photo(p.id, 1000) } }))] }] }), l.key); readLook();
}
setInterval(() => { if (document.hidden || !S || !looks().length || ui.cam || !lookCan()) return; const was = L.busy; lookGo(); if (L.busy !== was && ui.photo) render(); }, 60000);

// On the page of a photo: the answer, or where the question stands.
function lookCard(p) {
  if (!lookKinds.includes(p.kind)) return ""; const l = looks().find(x => x.ids.includes(p.id)), n = lookSet(p).ids.length, who = C.kind === "other" ? "deinem Server" : "deinem Agenten", first = l && looks()[0].key === l.key;
  const note = p.note ? `<div class="card" style="display:block"><b>Von deiner KI, ${dateOf(p.noted)}</b><div class="rich" style="margin-top:4px">${rich(p.note)}</div><p class="soft small" style="margin-top:8px">Sie kann sich irren. Eine Untersuchung ersetzt das nicht.</p></div>` : "";
  if (l) return `<div class="card" style="display:block" role="status"><b>${first && L.busy ? "Deine KI schaut sich die Fotos an" : "Wartet auf deine KI"}</b><div class="soft" style="overflow-wrap:anywhere">${first && L.busy ? "Das kann ein paar Minuten dauern." : `${!lookCan() ? "Der Chat ist aus." : first && L.key === l.key && L.error ? esc(L.error) : ""} Die App versucht es von selbst wieder, solange sie offen ist und beim nächsten Öffnen.`}</div>${first && L.busy ? "" : `<div class="top" style="margin-top:12px"><button class="second grow" style="background:var(--track)" data-do="looknow">Jetzt versuchen</button><button class="second" style="background:var(--track)" data-do="lookstop" data-key="${l.key}">Abbrechen</button></div>`}</div>${note}`;
  return note + (lookCan() ? `<button class="${p.note ? "second" : "main"}" data-do="look">${p.note ? "Noch einmal einordnen" : n > 1 ? `Alle ${n} Fotos einordnen lassen` : "Foto einordnen lassen"}</button><p class="soft small">${n > 1 ? "Die Fotos dieses Tages gehen" : "Das Foto geht"} dabei zu ${who}, zum Vergleich auch die vom letzten Mal. Ist er gerade nicht erreichbar, wartet die Anfrage.</p>` : '<p class="soft small">Zum Einordnen brauchst du den Chat. Du schaltest ihn hinter dem Schloss auf der ersten Seite ein.</p>');
}
const lookSwitch = () => (lookCan() ? `<button class="card" role="switch" aria-checked="${!!planOf().lookAuto}" data-do="lookauto"><span class="grow"><b>Neue Fotos von selbst einordnen lassen</b><div class="soft small">Haltung und Fortschritt gehen dann nach der Aufnahme an ${C.kind === "other" ? "deinen Server" : "deinen Agenten"}.</div></span><span class="switch"></span></button>` : "");
const lookNew = p => { if (planOf().lookAuto && lookCan() && p && lookKinds.includes(p.kind)) lookAdd(p); };

// OUT OF THE APP: into the gallery, or on to another app. Only when the person taps.
const photoName = p => `${KINDS_OF[p.kind]}${VIEWS_OF[p.view] ? " " + VIEWS_OF[p.view] : ""} ${p.day}.jpg`, photoOut = (l, share) => { const n = Phone.photoOut(JSON.stringify(l.map(p => ({ id: p.id, name: photoName(p) }))), !!share); if (n) savePhotos(P.list.map(p => (l.some(x => x.id === p.id) ? { ...p, out: 1 } : p))); render(); };
const photosShown = () => P.list.filter(p => ui.pkind === "alle" || p.kind === ui.pkind), photosNew = () => { const l = photosShown(), fresh = l.filter(p => !p.out); return fresh.length ? fresh : l; };
const lookActs = {
  look() { const p = P.list.find(x => x.id === ui.photo); if (p) lookAdd(p); render(); }, looknow() { lookGo(true); render(); }, lookstop(d) { savePlan({ looks: looks().filter(l => l.key !== d.key) }); render(); }, lookauto() { savePlan({ lookAuto: !planOf().lookAuto }); render(); },
  photoview(d) { savePhotos(P.list.map(p => (p.id === ui.photo ? { ...p, view: d.to } : p))); render(); },
  photosave() { photoOut(P.list.filter(p => p.id === ui.photo)); }, photoshare() { photoOut(P.list.filter(p => p.id === ui.photo), true); }, photosall() { photoOut(photosNew()); },
};
