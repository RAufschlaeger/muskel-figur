// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
// THE PICTURE OF A TRAINING, kept by itself when it is over: in the gallery of the phone, and for the person's own OpenClaw agent where entries are told anyway.
// planOf().pic = { of: start of the session, saved: when }. A session with nothing noted waits until there is something to show, for two days at most.
const keepOn = () => planOf().keep !== false, picOf = () => JSON.parse(Phone.errand("pic")), picName = x => { const d = new Date(x.start); return `Training ${dayKey(x.start)} ${two(d.getHours())}${two(d.getMinutes())}.png`; };
const picTo = () => tells() && shares("train"); let picTried = 0;
function keepPic() {
  if (S.fresh && planOf().pic?.of !== S.fresh) savePlan({ pic: { of: S.fresh } });
  const p = planOf().pic, x = p && session(p.of); if (!x || Date.now() - x.start - x.min * 60000 > 2 * 86400000 || !(x.ex || []).length && !x.sel.length || ui.edit === x.start || ui.past === x.start) return;
  if (keepOn() && !p.saved && Phone.keep(picture(x).toDataURL("image/png").split(",")[1], picName(x))) savePlan({ pic: { of: p.of, saved: Date.now() } });
  if (!picTo()) return; const sent = picOf(); if (sent.busy || sent.key === String(x.start) && (!sent.error || Date.now() - Math.max(picTried, sent.at) < 15 * 60000)) return; picTried = Date.now();
  Phone.errandGo("pic", JSON.stringify({ model: C.model || "openclaw/default", user: "muskel-figur-stand-" + H.day, messages: [{ role: "user", content: [{ type: "text", text: picWords(x) }, { type: "image_url", image_url: { url: smallPic(x) } }] }] }), String(x.start));
}
//<de
const picWords = x => `[Automatische Mitteilung aus meiner App Muskel Figur, ${H.day} ${clock(Date.now())}]
Ich habe ein Krafttraining beendet: ${dateOf(x.start, true)}, ${clock(x.start)} bis ${clock(x.start + x.min * 60000)}, ${x.min} min.${x.sel.length ? `\nMuskeln: ${namesOf(x.sel)}.` : ""}${(x.ex || []).length ? `\n${x.ex.map(e => `- ${e.n}: ${setsText(e)}${e.note ? ` (${e.note})` : ""}`).join("\n")}` : ""}
Das Bild zeigt dieselbe Zusammenfassung, je dunkler ein Muskel, desto mehr hatte er zu tun. Merke dir das Training. Antworte nur mit OK.${W.on && W.agent ? "\n" + CHEER_RULES : ""}`;
//de>
// Small enough to send: no side longer than 1280.
function smallPic(x) { const big = picture(x), z = Math.min(1, 1280 / Math.max(big.width, big.height)), c = document.createElement("canvas"); c.width = Math.round(big.width * z); c.height = Math.round(big.height * z); c.getContext("2d").drawImage(big, 0, 0, c.width, c.height); return c.toDataURL("image/jpeg", 0.88); }
// What became of it, on the page of the session.
const picLine = x => { const p = planOf().pic?.of === x.start && planOf().pic, s = picTo() && picOf(), mine = s && s.key === String(x.start), out = [p && p.saved ? "Bild gespeichert, in der Galerie unter „Muskel Figur“." : "", mine && s.busy ? "Es geht gerade an deinen Agenten …" : mine && s.error ? `Noch nicht bei deinem Agenten: ${esc(s.error)}` : mine && s.at ? "Bei deinem Agenten angekommen." : ""].filter(Boolean); return out.length ? `<p class="soft small" role="status" style="overflow-wrap:anywhere">${out.join(" ")}</p>` : ""; };
const keepCard = () => `<button class="card" role="switch" aria-checked="${keepOn()}" data-do="keeptoggle"><span class="grow"><b>Trainingsbild speichern</b><div class="soft">Nach jedem Training automatisch in die Galerie${picTo() ? " und an deinen Agenten" : ""}.</div></span><span class="switch"></span></button>`;
const keepActs = { keeptoggle() { savePlan({ keep: !keepOn() }); render(); } };
// The training ended at the lock screen or on the watch while the page sleeps (MainActivity.java).
window.finished = () => { read(); readHealth(); readChat(); readWins(); keepPic(); };
