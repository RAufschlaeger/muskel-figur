// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
// WHAT THE WATCH DRAWS: the moving figure of each exercise that is planned, taken apart into lines and circles, because the watch has no page to show an SVG.
// The phone keeps them (pics) and hands one over when the watch asks for it (Peer.java). It also keeps which muscles an exercise is for (musclesOf), to color the body after a training that ended on the watch.
// What the app on the watch said last (Peer.java).
const WATCH_SAID = { sending: "Wird an die Uhr geschickt …", sent: "Bei der Uhr angekommen. Bestätige dort die Installation und öffne die App danach wieder.", allow: "Erlaube auf der Uhr „Unbekannte Apps installieren“ für Muskel Figur. Tippe danach hier noch einmal.", nopage: "Deine Uhr zeigt die nötige Einstellung nicht. Die Anleitung für die Uhr auf GitHub nennt den Befehl dafür.", closed: "Öffne zuerst Muskel Figur auf der Uhr.", stopped: "Die Installation wurde abgebrochen.", alone: "Uhr nicht erreichbar", missing: "Google Play-Dienste antworten nicht", silent: "Google Play-Dienste antworten nicht" };
const watchSaid = t => WATCH_SAID[t] || t;
const watchWords = w => (!w.at ? "Satz speichern und Pause am Handgelenk. Dafür gibt es eine zweite App, siehe Anleitung auf GitHub." : (w.open ? "Gerade verbunden" : `Zuletzt verbunden ${dateOf(w.at)}, ${clock(w.at)}`) + (w.app ? `. Version ${esc(w.app)} auf der Uhr` : "") + (w.error ? `. Letzter Fehler: ${esc(watchSaid(w.error))}` : "") + (w.app ? "" : ". Die App auf der Uhr ist älter als 4.0: Installiere sie einmal neu. Danach geht es von hier aus."));
// The app for the watch is part of this app (assets/uhr.apk), so that one update brings both.
const watchUp = w => (w.old ? `<p class="soft" style="margin:8px 0 12px">${w.said ? esc(watchSaid(w.said)) : `Version ${esc(w.mine)} liegt bereit. Öffne Muskel Figur auf der Uhr und tippe dann hier.`}</p><button class="second" style="width:100%;background:var(--accent);color:var(--onAccent)" data-do="watchup">Uhr aktualisieren</button>` : "");
const watchCard = () => { const w = JSON.parse(Phone.watch()); return `<div class="card" style="display:block"><b>Galaxy Watch</b><div class="soft">${watchWords(w)}</div>${watchUp(w)}</div>`; };
const watchNews = () => { const w = JSON.parse(Phone.watch()); return w.old ? `<div class="card" style="display:block"><b>Neue Version für die Uhr</b>${watchUp(w)}</div>` : ""; };
const watchActs = { watchup() { Phone.watchUpdate(); render(); } };

const WATCH_INK = ["box", "accent", "muscle", "soft", "track", "ink"], WATCH_STEPS = 6;
// One SVG as shapes: { c: color, w: width of the line or 0 for a filled one, r: radius or 0, z: closed, o: strength, p: [x, y, ...] }
function shapesOf(svg) {
  const box = document.createElementNS("http://www.w3.org/2000/svg", "svg"), out = []; box.innerHTML = svg;
  for (const el of box.querySelectorAll("path,circle,rect")) {
    const at = k => el.getAttribute(k), ink = v => WATCH_INK.indexOf((/var\(--(\w+)\)/.exec(v || "") || [])[1]), add = (r, z, p) => {
      const o = parseFloat(at("opacity") || 1), fill = at("fill") === "none" ? -1 : ink(at("fill")), line = ink(at("stroke")), w = parseFloat(at("stroke-width") || 1);
      if (fill >= 0) out.push({ c: fill, w: 0, r, z: true, o, p }); if (line >= 0) out.push({ c: line, w, r, z, o, p });
    };
    if (el.tagName === "circle") add(+at("r"), true, [+at("cx"), +at("cy")]);
    else if (el.tagName === "rect") { const x = +at("x"), y = +at("y"), w = +at("width"), h = +at("height"); add(0, true, [x, y, x + w, y, x + w, y + h, x, y + h]); }
    else for (const part of at("d").split(/(?=M)/)) {
      if (/^[MLZ\d\s.-]+$/.test(part)) { const n = part.match(/-?[\d.]+/g).map(Number); if (n.length > 2) add(0, /Z/.test(part), n); continue; }
      const p = document.createElementNS("http://www.w3.org/2000/svg", "path"); p.setAttribute("d", part); const all = p.getTotalLength(), pts = []; for (let i = 0; i <= 10; i++) { const q = p.getPointAtLength(all * i / 10); pts.push(q.x, q.y); } add(0, false, pts);
    }
  }
  return out;
}
// { box, loop, back, s: [[color, width, radius, closed, strength, how many numbers], ...], f: [[all numbers of one pose], ...] }, lengths times 10. Between two poses the watch goes in a straight line.
function watchPic(id) {
  const x = DRAW[id]; if (!x) return null; const n = x.frames.length, turns = n < 2 ? 0 : x.loop ? n : 1, poses = [];
  for (let i = 0; i < turns; i++) for (let k = 0; k < WATCH_STEPS; k++) poses.push(mix(x.frames[i], x.frames[(i + 1) % n], k / WATCH_STEPS)); if (!x.loop || n < 2) poses.push(x.frames.at(-1));
  const all = poses.map(p => shapesOf((x.view === topView || x.zoom ? "" : FLOOR) + x.view(p, x))), first = all[0], ten = v => Math.round(v * 10); if (all.some(l => l.length !== first.length || l.some((s, i) => s.p.length !== first[i].p.length))) return null;
  // On the small screen without the empty room around it; the floor only as wide as what stands on it.
  let box = x.zoom?.split(" ").map(Number); if (!box) { const own = x.view === topView ? 0 : 1, all4 = [1e9, 1e9, -1e9, -1e9]; for (const l of all) for (const s of l.slice(own)) for (let i = 0; i < s.p.length; i += 2) { const g = (s.r || 0) + s.w / 2; all4[0] = Math.min(all4[0], s.p[i] - g); all4[1] = Math.min(all4[1], s.p[i + 1] - g); all4[2] = Math.max(all4[2], s.p[i] + g); all4[3] = Math.max(all4[3], s.p[i + 1] + g); }
    if (own) { for (const l of all) l[0].p = [all4[0] - 4, 172, all4[2] + 4, 172]; all4[0] -= 6; all4[2] += 6; all4[3] = 174; } box = [all4[0], all4[1], all4[2] - all4[0], all4[3] - all4[1]].map(v => Math.round(v * 10) / 10); }
  return { box, loop: !!x.loop, steps: WATCH_STEPS, s: first.map(s => [s.c, ten(s.w), ten(s.r), s.z ? 1 : 0, ten(s.o), s.p.length]), f: all.map(l => l.flatMap(s => s.p.map(ten))) };
}
let picsFor = null, musclesSent = null;
function syncWatch() {
  const ids = [...new Set(coachSteps().map(x => x.id))], key = ids.join(); if (key === picsFor) return; picsFor = key;
  // Not while the page is being drawn.
  setTimeout(() => {
    if (picsFor !== key) return; const m = JSON.stringify(Object.fromEntries(Object.values(catalog()).flat().map(e => [e.id, e.m || []]))); if (m !== musclesSent) { musclesSent = m; Phone.put("musclesOf", m); }
    if (ids.length) Phone.put("pics", JSON.stringify(Object.fromEntries(ids.map(id => [id, watchPic(id)]).filter(([, p]) => p))));
  }, 300);
}
