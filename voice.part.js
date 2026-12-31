// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
// TALKING TO THE AI: Listen.java turns speech into words, which are sent like a typed message, and Speak.java reads the answer to a spoken question aloud.
// The sound stays on the phone where the phone can recognize speech itself. Else its speech service may send it on, so the person has to agree once.
let V = {}, spokenAt = 0; // spokenAt: when the last question was spoken, while its answer is still to come
const readVoice = () => { V = JSON.parse(Phone.voice()); }, readsOut = () => planOf().readout !== false;
const hush = () => { if (V.on) Phone.voiceStop(); Phone.speak(""); };
// Empty field: the button is a microphone. With words in it, it sends them.
const micShown = () => V.can && !V.on && !(ui.ask || "").trim() && !ui.attach?.length;
const sendButton = () => (V.on ? `<button class="disc hears" id="send" data-do="micstop" aria-label="Aufnahme beenden">${icon("stop")}</button>` : micShown() ? `<button class="disc" id="send" data-do="mic" aria-label="Sprechen" ${C.busy ? "disabled" : ""}>${icon("mic")}</button>` : `<button class="disc" id="send" data-do="chatsend" aria-label="Senden" ${C.busy ? "disabled" : ""}>${icon("send")}</button>`);
const drawSend = () => { const b = document.getElementById("send"); if (b) b.outerHTML = sendButton(); };
const voiceLine = () => (ui.voiceAsk ? `<div class="card" style="display:block"><b>Darf der Sprachdienst deines Handys helfen?</b><p class="soft" style="margin:4px 0 12px">Dein Handy erkennt Sprache nicht selbst. Der Ton geht dann an seinen Sprachdienst, meist an Google oder Samsung, und kann dort auf Servern verarbeitet werden. Deine KI bekommt nur den Text.</p><div class="top"><button class="second grow" style="background:var(--accent);color:var(--onAccent)" data-do="voiceyes">Einverstanden</button><button class="second" style="background:var(--track)" data-do="voiceno">Nein</button></div></div>` : V.on ? '<p class="soft small" role="status">Ich höre zu. Sprich jetzt.</p>' : V.error ? `<p class="soft small" role="alert">${esc(V.error)}</p>` : "");
const speakerButton = () => (V.can ? `<button class="disc" data-do="readout" aria-label="Antworten auf gesprochene Fragen vorlesen" aria-pressed="${readsOut()}">${icon(readsOut() ? "speaker" : "mute")}</button>` : "");

// Listen.java calls this with every new word, at the end, and after an error.
window.heard = () => {
  readVoice(); const f = document.getElementById("ask"), line = document.getElementById("voice"); if (!f) { if (V.done) Phone.voiceTaken(); return; }
  if (V.text) { ui.ask = f.value = V.text; }
  if (V.done) { const t = V.text; Phone.voiceTaken(); readVoice(); if (readsOut() && !URGENT.test(t)) spokenAt = Date.now(); say(t, undefined, undefined, undefined, true); return; }
  line.innerHTML = voiceLine(); drawSend(); if (V.error) Phone.voiceTaken();
};
// The answer to a spoken question, without its blocks and signs. What it proposes is only announced: it has to be read.
const aloud = m => { const t = pieces(m.t).filter(x => x.words).map(x => x.words).join("\n").replace(/https?:\S+/g, "").replace(/^\s*(?:[-*•]|#{1,6}|\d+[.)])\s+/gm, "").replace(/[*_`#]/g, "").trim(), l = t.length > 3500 ? t.slice(0, 3500).replace(/[^.!?]*$/, "") : t; return l + (proposalsOf(m, C.msgs.length - 1).length ? "\nIm Chat steht ein Vorschlag zum Eintragen." : ""); };
function voiceTick() {
  const m = C.msgs.at(-1); if (!spokenAt || C.busy) return;
  if (m?.r === "assistant") { if (m.at >= spokenAt && readsOut()) Phone.speak(aloud(m)); spokenAt = 0; } else if (C.error) spokenAt = 0;
}
const listen = () => { ui.voiceAsk = false; spokenAt = 0; Phone.voiceStart(); };
const voiceActs = {
  mic() { readVoice(); if (!V.local && !planOf().voiceOk) { ui.voiceAsk = true; return render(); } listen(); }, micstop() { Phone.voiceStop(); },
  voiceyes() { savePlan({ voiceOk: true }); listen(); render(); }, voiceno() { ui.voiceAsk = false; render(); },
  readout() { savePlan({ readout: !readsOut() }); if (!readsOut()) Phone.speak(""); render(); },
};
