// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
// THE CAMERA for posture and progress: a body shape to stand in, the last photo shining through, a check of tilt and light, a timer and a voice that says what to do.
// The picture never leaves the app by itself.
let cam = null; // { stream, back, timer, watch, tilt, light }
const CAM_KINDS = ["haltung", "gewicht"], VIEWS_OF = { side: "Seite", front: "Vorne", back: "Hinten" }, SERIES = ["side", "front", "back"];
const SIDE_BODY = "M51 4 C47.8 3.7 44.3 5.2 42 7 C39.7 8.8 38.0 12.7 37 15 C36.0 17.3 36.6 19.2 36 21 C35.4 22.8 33.3 24.8 33.5 26 C33.7 27.2 36.3 26.7 37 28 C37.7 29.3 36.8 32.5 37.5 34 C38.2 35.5 39.8 36.2 41 37 C42.2 37.8 44.4 37.5 45 39 C45.6 40.5 45.5 43.3 44.5 46 C43.5 48.7 40.8 51.0 39 55 C37.2 59.0 34.7 65.2 34 70 C33.3 74.8 34.3 79.0 35 84 C35.7 89.0 37.7 94.3 38 100 C38.3 105.7 37.0 112.3 37 118 C37.0 123.7 38.1 128.3 38 134 C37.9 139.7 36.8 145.2 36.5 152 C36.2 158.8 35.6 167.0 36 175 C36.4 183.0 38.6 194.0 39 200 C39.4 206.0 38.2 207.0 38.5 211 C38.8 215.0 40.4 218.2 41 224 C41.6 229.8 41.5 238.3 42 246 C42.5 253.7 44.0 264.7 44 270 C44.0 275.3 44.3 275.2 42 278 C39.7 280.8 32.5 284.5 30 287 C27.5 289.5 26.7 291.7 27 293 C27.3 294.3 28.5 294.8 32 295 C35.5 295.2 43.3 294.0 48 294 C52.7 294.0 57.7 296.0 60 295 C62.3 294.0 62.3 290.8 62 288 C61.7 285.2 59.0 282.0 58 278 C57.0 274.0 55.7 269.3 56 264 C56.3 258.7 58.8 251.7 60 246 C61.2 240.3 63.2 235.7 63 230 C62.8 224.3 59.7 217.3 59 212 C58.3 206.7 58.2 204.0 59 198 C59.8 192.0 62.7 182.3 64 176 C65.3 169.7 66.2 164.8 67 160 C67.8 155.2 69.3 151.5 69 147 C68.7 142.5 66.5 137.7 65 133 C63.5 128.3 60.5 124.2 60 119 C59.5 113.8 60.8 107.8 62 102 C63.2 96.2 66.2 89.7 67 84 C67.8 78.3 67.8 72.8 67 68 C66.2 63.2 63.7 58.7 62 55 C60.3 51.3 57.7 48.8 57 46 C56.3 43.2 56.8 40.5 58 38 C59.2 35.5 62.7 34.0 64 31 C65.3 28.0 66.5 23.7 66 20 C65.5 16.3 63.5 11.7 61 9 C58.5 6.3 54.2 4.3 51 4 Z", SIDE_ARM = "M52 55 C50.0 54.7 47.0 57.8 46 62 C45.0 66.2 45.7 73.3 46 80 C46.3 86.7 48.0 95.0 48 102 C48.0 109.0 46.7 115.3 46 122 C45.3 128.7 44.7 136.3 44 142 C43.3 147.7 42.0 152.3 42 156 C42.0 159.7 43.0 162.8 44 164 C45.0 165.2 47.0 164.5 48 163 C49.0 161.5 49.2 158.8 50 155 C50.8 151.2 52.0 145.8 53 140 C54.0 134.2 55.3 126.3 56 120 C56.7 113.7 56.7 108.3 57 102 C57.3 95.7 57.8 88.3 58 82 C58.2 75.7 59.0 68.5 58 64 C57.0 59.5 54.0 55.3 52 55 Z";
// THE SHAPE in the frame, 75 by 100. y: where the crown is, z: how high the whole body would be, both in percent of the frame. Close is for a small room: from the head to the shins.
// Both can be moved in small steps (planOf().camform), until they fit the place where the phone stands.
const CLOSE = { y: 13.5, z: 96 }, WHOLE = { y: 9, z: 84 }, camForm = () => ({ ...CLOSE, ...planOf().camform }), sameForm = (a, b) => a.y === b.y && a.z === b.z;
const kneeOf = f => f.y + f.z * 0.715, soleOf = f => f.y + f.z, lowLine = f => (soleOf(f) <= 97 ? [soleOf(f), "Füße"] : kneeOf(f) <= 97 ? [kneeOf(f), "Knie"] : null);
const SHAPE_OF = { side: `<path d="${SIDE_BODY}"/><path d="${SIDE_ARM}"/>`, front: (h => `<ellipse cx="50" cy="20" rx="11.500" ry="16"/><path d="${h}"/><path d="${h}" transform="translate(100 0) scale(-1 1)"/>`)(HALF.replace(" Z", "")) };
const formOf = (view, f = camForm()) => { const s = f.z / 291, wide = s * (view === "side" ? 1.15 : 1.08); return `<g transform="translate(${(37.5 - 50 * wide).toFixed(2)} ${(f.y - 4 * s).toFixed(2)}) scale(${wide.toFixed(4)} ${s.toFixed(4)})">${SHAPE_OF[view === "side" ? "side" : "front"]}</g>`; };
const linesOf = f => { const low = lowLine(f); return `<path class="plumb" d="M37.500 0V100"/><path d="M8 ${f.y}H67"/><text x="9" y="${f.y - 1.5}">Scheitel</text>${low ? `<path d="M8 ${low[0].toFixed(1)}H67"/><text x="9" y="${(low[0] + 4 > 99 ? low[0] - 1.5 : low[0] + 4).toFixed(1)}">${low[1]}</text>` : ""}`; };
const POSES = {
  side: { do: "Linke Schulter zum Handy", more: "Füße hüftbreit, Arme locker hängen, Blick geradeaus.", say: "Stell dich seitlich hin. Die linke Schulter zeigt zum Handy. Arme locker, Blick geradeaus." },
  front: { do: "Gesicht zum Handy", more: "Füße hüftbreit, Zehen nach vorn, Arme locker neben dem Körper.", say: "Dreh dich mit dem Gesicht zum Handy. Füße hüftbreit, Arme locker neben dem Körper." },
  back: { do: "Rücken zum Handy", more: "Füße hüftbreit, Arme locker, Kopf gerade.", say: "Dreh dich mit dem Rücken zum Handy. Füße hüftbreit, Arme locker, Kopf gerade." },
};
const ghostOf = () => P.list.find(p => p.kind === ui.cam.kind && p.view === ui.cam.view) || null, speak = text => { if (ui.camQuiet !== true) Phone.speak(text); };
const camStop = () => { if (!cam) return; clearInterval(cam.timer); clearInterval(cam.watch); cam.stream?.getTracks().forEach(t => t.stop()); cam = null; };
// The button works as soon as there is a picture to take.
const camShow = then => { const v = document.getElementById("cam"); if (!v) return; v.onloadeddata = () => { document.getElementById("camgo")?.removeAttribute("disabled"); then?.(); }; v.srcObject = cam.stream; v.play().catch(() => {}); };
async function camStart() {
  const back = !!ui.cam.rear; camStop(); const mine = cam = { back };
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: back ? "environment" : "user", width: { ideal: 1280 }, height: { ideal: 960 } } });
    if (cam !== mine || !ui.cam) return stream.getTracks().forEach(t => t.stop());
    cam.stream = stream; cam.watch = setInterval(camLight, 800); camShow();
  } catch (e) { if (cam !== mine) return; camStop(); ui.cam.wrong = e?.name === "NotAllowedError" ? "Die App darf die Kamera nicht nutzen. Erlaube sie in den App-Einstellungen, oder nimm die Kamera-App." : "Die Kamera lässt sich hier nicht öffnen. Nimm die Kamera-App."; render(); }
}
// The part of the video that stands in the frame, 3 to 4, no longer than 1280.
function camPart(high) {
  const v = document.getElementById("cam"), w = v?.videoWidth, h = v?.videoHeight; if (!w || !h) return null;
  const cw = Math.min(w, h * 3 / 4), ch = cw * 4 / 3, z = Math.min(1, high / ch), c = document.createElement("canvas"); c.width = Math.round(cw * z); c.height = Math.round(ch * z);
  c.getContext("2d", { willReadFrequently: high < 100 }).drawImage(v, (w - cw) / 2, (h - ch) / 2, cw, ch, 0, 0, c.width, c.height); return c;
}
function camShoot() {
  const c = camPart(1280), k = ui.cam; if (!c) return;
  const id = Phone.photoSave(c.toDataURL("image/jpeg", 0.88).split(",")[1]); if (!id) { k.wrong = "Das Foto ließ sich nicht speichern."; camStop(); return render(); }
  P = JSON.parse(Phone.photos()); savePhotos([{ id, day: H.day, kind: k.kind, view: k.view }, ...P.list]); (k.taken ||= []).push(id);
  const next = k.series && SERIES[SERIES.indexOf(k.view) + 1];
  if (next) { k.view = next; render(); camShow(() => camGo()); return; }
  camStop(); speak(k.series ? "Fertig. Alle drei Fotos sind gespeichert." : "Fertig."); const first = P.list.find(p => p.id === k.taken[0]), old = P.list.find(p => !k.taken.includes(p.id) && p.kind === k.kind && p.view === first.view);
  lookNew(first); Object.assign(ui, { cam: null, tab: "fit", fit: "photos", photo: first.id, beside: old?.id || null, plumb: null }); render();
}
const beep = (hz, ms) => { try { const a = beep.a ||= new AudioContext(), o = a.createOscillator(), g = a.createGain(); o.frequency.value = hz; g.gain.value = 0.2; o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + ms / 1000); } catch { /* silent then */ } };
const camBusy = on => { document.querySelector(".page")?.classList.toggle("shooting", on); const go = document.getElementById("camgo"); if (go) go.textContent = on ? "Abbrechen" : "Auslösen"; };
function camGo() {
  if (!cam?.stream) return; const out = document.getElementById("camleft"), k = ui.cam;
  if (cam.timer) { clearInterval(cam.timer); cam.timer = 0; out.textContent = ""; Phone.speak(""); return camBusy(false); }
  // One photo after the other always leaves time to turn around.
  let left = k.series ? Math.max(8, k.wait ?? 10) : k.wait ?? 10; if (!left) return camShoot();
  camBusy(true); speak(POSES[k.view].say); out.textContent = left;
  cam.timer = setInterval(() => { left--; out.textContent = left || ""; if (left > 0) { if (left <= 3) beep(700, 90); return; } clearInterval(cam.timer); cam.timer = 0; beep(1100, 250); camShoot(); }, 1000);
}
// How upright the phone stands, from the pull of gravity: x to the side, z forward and back.
const levelOf = g => { const { x, y, z } = g; if (x == null || y == null || z == null) return null; return { side: Math.atan2(x, Math.abs(y)) * 57.3, lean: Math.atan2(z, Math.hypot(x, y)) * 57.3 }; };
const camSay = () => { const el = document.getElementById("camlevel"); if (!el || !cam) return; const bad = cam.tilt || cam.light; el.className = "level" + (bad ? "" : " ok"); el.textContent = bad || [cam.tilt === "" ? "Handy steht gerade" : "", cam.light === "" ? "Licht passt" : ""].filter(Boolean).join(", "); };
addEventListener("devicemotion", e => { const l = cam && e.accelerationIncludingGravity && levelOf(e.accelerationIncludingGravity); if (!l) return; cam.tilt = Math.abs(l.side) >= 2.5 ? "Handy ist zur Seite gekippt" : Math.abs(l.lean) >= 4 ? "Handy ist nach " + (l.lean > 0 ? "hinten" : "vorn") + " geneigt" : ""; camSay(); });
// Too dark, or the light comes from behind: the middle, where the body stands, against the rim.
const lightOf = (px, w, h) => { let mid = 0, rim = 0, m = 0, r = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, v = px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11; if (x > w * 0.3 && x < w * 0.7 && y > h * 0.1) { mid += v; m++; } else { rim += v; r++; } } mid /= m; rim /= r; return mid < 45 && rim < 90 ? "Zu dunkel, mehr Licht an" : rim - mid > 75 && mid < 95 ? "Gegenlicht: besser Licht von vorn" : ""; };
function camLight() { const c = cam?.stream && camPart(40); if (!c) return; cam.light = lightOf(c.getContext("2d").getImageData(0, 0, c.width, c.height).data, c.width, c.height); camSay(); }
document.addEventListener("visibilitychange", () => { if (document.hidden) camStop(); else if (ui.cam && !ui.cam.wrong && !ui.cam.help) { render(); camStart(); } });

const camHelp = () => { const near = lowLine(camForm())?.[1] !== "Füße"; return `<div class="page">${backTop("So fotografierst du")}
  <div class="card" style="display:block"><svg viewBox="0 0 320 170" style="display:block;width:100%" role="img" aria-label="Handy auf ${near ? "Bauchhöhe, etwa 1,5 Meter" : "Hüfthöhe, etwa 2 Meter"} vor dir"><path d="M8 158H312" stroke="var(--soft)" stroke-width="2"/><path d="M22 158V98H62V158M22 128H62" fill="none" stroke="var(--soft)" stroke-width="3" stroke-linejoin="round"/><rect x="50" y="68" width="8" height="30" rx="2" fill="var(--ink)"/><path d="M60 80L232 ${near ? 2 : 14}M60 80L232 ${near ? 134 : 156}" stroke="var(--accent)" stroke-width="1.500" stroke-dasharray="4 5"/><g transform="translate(218 6) scale(.51)" fill="var(--muscle)"><ellipse cx="50" cy="20" rx="11.500" ry="16"/><path d="${mirrored(HALF)}"/></g><path d="M66 148H226M72 144l-6 4 6 4M220 144l6 4-6 4" fill="none" stroke="var(--ink)" stroke-width="1.500"/><text x="146" y="142" text-anchor="middle" font-size="13" fill="var(--ink)">etwa ${near ? num(1.5) : 2} m</text><text x="10" y="60" font-size="13" fill="var(--ink)">${near ? "Bauchhöhe" : "Hüfthöhe"}</text></svg></div>
  <ol><li><b>Handy hinstellen.</b> Auf ${near ? "Bauchhöhe" : "Hüfthöhe"}, zum Beispiel ins Regal, aufrecht und nicht gekippt. Die App zeigt an, wenn es schief steht.</li><li><b>Licht von vorn.</b> Kein Fenster hinter dir, am besten eine freie Wand.</li><li><b>Gleiche Bedingungen.</b> Barfuß, enge Kleidung, immer derselbe Platz und etwa dieselbe Uhrzeit.</li><li><b>In die Form stellen.</b> Geh so weit zurück, dass dein Scheitel und deine ${near ? "Knie" : "Füße"} an den Linien stehen. Passt das bei dir nicht, tippe im Bild auf den Stift und verschiebe die Form. Die Form ist nur für Abstand und Richtung da, dein Körper muss nicht hineinpassen.</li><li><b>Steh wie immer.</b> Einmal ausatmen und locker lassen. Halte dich nicht extra gerade, sonst siehst du später keine Veränderung.</li></ol>
  <p class="soft">Beim Auslösen sagt die Stimme, wie du stehen sollst. Dann zählt die App herunter, die letzten 3 Sekunden hörst du als Ton.</p>
  <button class="main" data-do="camready">Zur Kamera</button></div>`; };
const cameraPages = {
  cam() {
    const k = ui.cam; if (k.help) return camHelp();
    const f = camForm(), has = !!ghostOf(), ghost = k.ghost !== false && ghostOf(), pose = POSES[k.view], chip = (key, to, on, text) => `<button data-do="camset" data-key="${key}" data-to="${to}" aria-pressed="${on}">${text}</button>`;
    return `<div class="page">${backTop(KINDS_OF[k.kind], `<button class="second" data-do="camguide">Anleitung</button>`)}
      ${k.wrong ? `<div class="card alert" role="alert">${esc(k.wrong)}</div><button class="main" data-do="camapp">Kamera-App öffnen</button></div>` : `<div class="seg hide" style="flex:none">${Object.entries(VIEWS_OF).map(([v, t]) => chip("view", v, k.view === v, t)).join("")}</div>
      <div class="frame"><video id="cam" autoplay playsinline muted></video>${ghost ? `<img src="${pic(ghost.id, 1280)}" alt="">` : ""}
        <svg viewBox="0 0 75 100" aria-hidden="true">${k.form !== false ? `<g class="form">${formOf(k.view)}</g>` : ""}${linesOf(f)}</svg><b id="camleft" role="timer"></b><span id="camlevel" class="level"></span>${k.form === false ? "" : `<div class="fit hide"><button class="disc" data-do="camset" data-key="fit" data-to="${k.fit ? "" : 1}" aria-expanded="${!!k.fit}" aria-label="Form anpassen">${icon(k.fit ? "check" : "edit")}</button>${k.fit ? [["y", -1, "up2", "Form höher"], ["y", 1, "down2", "Form tiefer"], ["z", 2, "add", "Form größer"], ["z", -2, "minus", "Form kleiner"]].map(([key, by, i, t]) => `<button class="disc" data-do="camform" data-key="${key}" data-by="${by}" aria-label="${t}">${icon(i)}</button>`).join("") : ""}</div>`}</div>
      ${k.fit && k.form !== false ? `<div class="hide"><div class="seg" role="group" aria-label="Ausschnitt">${[["close", CLOSE, "Bis zum Schienbein"], ["whole", WHOLE, "Ganzer Körper"]].map(([id, p, t]) => `<button data-do="camform" data-to="${id}" aria-pressed="${sameForm(f, p)}">${t}</button>`).join("")}</div><p class="soft small" style="margin-top:8px">Stell dich hin wie immer und schieb die Form mit den Pfeilen, bis sie passt. Die App merkt sie sich.</p></div>` : ""}
      <div class="pose"><b>${pose.do}</b><div>${pose.more}</div></div>
      <button class="main" id="camgo" data-do="camgo" disabled>Auslösen</button>
      <button class="card hide" role="switch" aria-checked="${!!k.series}" data-do="camset" data-key="series" data-to="${k.series ? "" : 1}"><span class="grow"><b>Alle 3 nacheinander</b><div class="soft">Seite, vorne, hinten. Die Stimme sagt, wann du dich drehst.</div></span><span class="switch"></span></button>
      <div class="chips wrap hide">${[[0, "Sofort"], [5, "5 s"], [10, "10 s"], [20, "20 s"]].map(([n, t]) => chip("wait", n, (k.wait ?? 10) === n, t)).join("")}</div>
      <div class="chips wrap hide">${chip("form", k.form === false ? 1 : "", k.form !== false, "Form")}${has ? chip("ghost", ghost ? "" : 1, !!ghost, "Letztes Foto") : ""}${chip("voice", "", ui.camQuiet !== true, "Ansage")}${chip("rear", k.rear ? "" : 1, !!k.rear, "Rückkamera")}<button data-do="camapp">Kamera-App</button></div>
      <p class="soft small hide">${has && ghost ? "Deck dich mit deinem letzten Foto. Dann passen Abstand und Winkel." : "Die Form zeigt Abstand und Richtung. Sie ist kein Vorbild für deinen Körper."}</p></div>`}`;
  },
};
const cameraActs = {
  camopen(d) { ui.cam = { kind: d.kind, view: ui.camView || "side", help: !planOf().camhelp }; render(); if (!ui.cam.help) camStart(); }, camgo() { camGo(); },
  camready() { savePlan({ camhelp: 1 }); ui.cam.help = false; render(); camStart(); }, camguide() { camStop(); ui.cam.help = true; render(); },
  camset(d) { const k = ui.cam; if (cam?.timer) return; if (d.key === "wait") k.wait = +d.to; else if (d.key === "view") k.view = ui.camView = d.to; else if (d.key === "voice") ui.camQuiet = ui.camQuiet !== true; else k[d.key] = !!d.to; if (d.key === "series" && k.series) k.view = "side"; const live = cam?.stream; render(); if (d.key === "rear" || !live) { if (!k.wrong) camStart(); } else camShow(); },
  camform(d) { if (cam?.timer) return; const f = camForm(), to = d.to === "close" ? CLOSE : d.to === "whole" ? WHOLE : { ...f, [d.key]: Math.max(d.key === "y" ? 2 : 60, Math.min(d.key === "y" ? 40 : 130, f[d.key] + +d.by)) }; savePlan({ camform: { ...to } }); const live = cam?.stream; render(); if (live) camShow(); else if (!ui.cam.wrong) camStart(); },
  camapp() { const kind = ui.cam.kind; camStop(); ui.cam = null; render(); Phone.pick(true, kind); },
  layer() { ui.layer = !ui.layer; render(); },
};
