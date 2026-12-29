// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
// THE BREAK between two sets: a strip above every page, outside of what render() replaces. Rest.java keeps its end; here it is only shown.
const REST = 45; let restEnd = 0, restOver = 0, restSeen = "", restTotal = REST, restWant = REST;
// The break that a tap starts: that of the exercise in view, else 45 seconds.
const restLen = () => { const e = ui.ex ? exercise(ui.ex) : coachOn() ? coachOpen()[0]?.e : null; return e && restOf(e) || REST; };
function drawRest() {
  const el = document.getElementById("rest"), now = Date.now(); if (!el) return;
  if (restEnd && restEnd <= now) { if (now - restEnd < 10000) restOver = restEnd; restEnd = 0; }
  if (restOver && now - restOver > 8000) restOver = 0;
  const left = restEnd ? Math.min(restTotal, Math.ceil((restEnd - now) / 1000)) : 0, kind = restEnd ? "on" : restOver ? "over" : "off";
  el.style.setProperty("--done", restEnd ? 1 - (restEnd - now) / (restTotal * 1000) : 0);
  const seen = kind + (left || restWant); if (restSeen === seen) return;
  if (!restSeen.startsWith(kind)) {
    el.className = kind;
    el.innerHTML = `<button class="grow" data-rest="start" aria-label="${kind === "on" ? "Pause neu starten" : "Pause starten"}">${icon(kind === "over" ? "check" : "history")}<b id="left"></b><span class="grow"></span><span>${kind === "on" ? "Neu" : "Start"}</span></button>${kind === "on" ? `<button class="stop" data-rest="stop" aria-label="Pause beenden">${icon("close")}</button>` : ""}<span class="hear" role="status">${kind === "over" ? "Pause vorbei" : ""}</span>`;
  }
  document.getElementById("left").textContent = kind === "on" ? "Pause " + minSec(left) : kind === "over" ? "Pause vorbei" : "Pause " + minSec(restWant); restSeen = seen;
}
// The phone may have ended it a moment before the page looks.
const syncRest = () => { const s = JSON.parse(Phone.state()), end = s.rest || 0, now = Date.now(); if (!end && restEnd && restEnd - now < 700 && now - restEnd < 10000) restOver = restEnd; restEnd = end; restTotal = s.restLen || REST; drawRest(); };
