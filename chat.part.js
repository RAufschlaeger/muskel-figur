// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
// THE CHAT about training and health: with the person's own OpenClaw agent, or with another server of theirs that speaks the OpenAI protocol (Chat.java sends). C: its state, with no key in it.
let C = { msgs: [], share: {}, models: [] };
const readChat = () => { C = JSON.parse(Phone.chat()); };
// The chat is an extra: off until the person turns it on. Off means no page, and nothing leaves for the agent. (Backups have a switch of their own.)
const chatOn = () => planOf().chat ?? !!C.kind, agent = () => (chatOn() ? C.kind : "");
const SHARES = { train: ["Training und Verlauf", "Einheiten, Übungen, Aktivitäten"], watch: ["Uhr-Werte und Gewicht", "Schritte, Schlaf, Puls, Gewicht"], meds: ["Tabletten und Präparate", "Dein Plan und was du heute genommen hast"] };
const shares = k => C.share[k] ?? (k === "train" || C.kind === "claw");

//<de
const RULES = () => `Du bist der Trainings- und Gesundheitsbegleiter in der App "Muskel Figur". Antworte auf ${EN ? "Englisch, auch in den Texten der Blöcke" : "Deutsch, per Du"}, kurz und konkret, ohne Tabellen. Nutze die Daten aus der App, wenn sie zur Frage passen, und erfinde keine Werte. Sag, wenn dir etwas fehlt.
Du gibst allgemeine Informationen und stellst keine Diagnosen. Rate nie dazu, ein verordnetes Medikament abzusetzen, auszulassen oder anders zu dosieren: Dafür sind Arzt und Apotheke da. Bei Schmerzen im Training rate zum Abbrechen und bei anhaltenden Beschwerden zum Arzt.
Bei Brustschmerz, Atemnot, Ohnmacht oder Lähmung verweise sofort auf 112${EN ? " oder die örtliche Notrufnummer" : ""}. Bei Gedanken an Suizid oder Selbstverletzung reagiere warm und direkt, frage nach der Sicherheit und nenne 112 und die Telefonseelsorge 116 123. Gib bei Anzeichen einer Essstörung keine Kalorien- oder Gewichtsziele.
Auf Fotos beurteilst du nur Haltung, Ausführung oder abgelesene Werte. Sag, was unsicher ist, und bewerte nie Aussehen oder Figur.
Möchte die Person ein Bild, eine Grafik oder Zeichnung sehen, schreib sie als vollständiges SVG mit viewBox direkt in die Antwort, in einem Block, der mit \`\`\`svg beginnt. Nimm weißen Grund, einfache Formen und wenige, große Beschriftungen, die nichts überdecken. Lege dafür keine Datei an.${C.kind === "claw" ? " Eine vorhandene Bilddatei aus deinem Arbeitsbereich zeigst du mit ihrem vollen Pfad: ![Titel](/voller/pfad/bild.png). Anhänge und MEDIA-Zeilen kommen in dieser App nicht an." : ""}
${ENTRY_RULES()}${W.agent && W.on ? "\n" + CHEER_RULES : ""}
Hinweise zum Training: Gewicht steigt, wenn alle Sätze 12 Wiederholungen erreichen.${MY_RULES ? "\n" + MY_RULES : ""}`;
//de>
const FOR_AGENT = `Bitte verbinde meine Handy-App "Muskel Figur" mit dir:
1. Setze in der OpenClaw-Konfiguration gateway.http.endpoints.chatCompletions.enabled auf true. gateway.bind bleibt loopback, gateway.auth.mode bleibt token.
2. Zeig mir "tailscale serve status". Bestehende Routen bleiben, wie sie sind. Gib OpenClaw einen eigenen Port, nur im Tailscale-Netz, kein Funnel. 18789 ist der übliche Port des Gateways, nimm deinen:
   tailscale serve --bg --https=8443 http://127.0.0.1:18789
3. Starte das Gateway neu. Prüfe GET /v1/models über diese Adresse: ohne Token muss 401 kommen, mit Token 200.
4. Nenne mir die https-Adresse mit Port und die Namen der Agenten aus /v1/models.
5. Damit du Fotos aus der App siehst: Prüfe mit "ollama show", ob dein Modell "vision" kann. Wenn ja, muss bei diesem Modell unter models.providers.ollama.models input auf ["text","image"] stehen. Sonst verwirft OpenClaw Fotos ohne Meldung.
Schreib das Gateway-Token nicht in diesen Chat.`;

// What the service gets to know, as plain words. Only what the person switched on.
//<de
function facts() {
  const out = [`Heute ist ${new Date(dayMs(H.day)).toLocaleDateString(LOC, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}.`], d = ms => dateOf(ms, new Date(ms).getFullYear() !== +H.day.slice(0, 4)), km = m => (m ? `, ${(m / 1000).toFixed(1).replace(".", DOT)} km` : "");
  if (shares("train")) {
    const [y, m] = H.day.split("-").map(Number), months = Array.from({ length: 6 }, (_, i) => new Date(y, m - 6 + i, 1));
    out.push(`KRAFTTRAINING, Einheiten pro Monat: ${months.map(x => `${MONTHS[x.getMonth()]} ${strengthIn(x.getFullYear(), x.getMonth())}`).join(", ")}.`);
    if (S.log.length) out.push("Letzte Krafttrainings:\n" + S.log.slice(0, 10).map(x => `- ${d(x.start)}: ${x.min} min${x.sel.length ? ", " + namesOf(x.sel) : ""}${(x.ex || []).length ? ". " + x.ex.map(e => `${e.n} ${setsText(e)}${e.note ? ` (${e.note})` : ""}`).join("; ") : ""}`).join("\n"));
    if (S.start) out.push(`Gerade läuft ein Training seit ${Math.round((Date.now() - S.start) / 60000)} min.`);
    if (tipsOn()) { const p = taken() || dayPlan(); if (p.length) out.push(`${taken() ? "Übernommener Plan" : "Vorschlag der App"} für heute: ${p.map(e => e.n).join(", ")}.`); }
    const sport = F.sport.filter(x => kindOf(x) !== LIFT), near = sport.filter(x => daysAgo(x.at) < 21).slice(0, 15);
    if (near.length) out.push("AKTIVITÄTEN der letzten 3 Wochen:\n" + near.map((x, i) => `- ${d(x.at)}, ${clock(x.at)}: ${kindOf(x)}, ${Math.round((x.end - x.at) / 60000)} min${km(x.d)}${sportFacts(x, i < 3)}`).join("\n"));
    const old = sport.filter(x => daysAgo(x.at) < 91), kinds = [...new Set(old.map(kindOf))];
    if (kinds.length) out.push("In den letzten 3 Monaten: " + kinds.map(k => { const l = old.filter(x => kindOf(x) === k); return `${k} ${l.length}×${km(l.reduce((t, x) => t + (x.d || 0), 0))}`; }).join("; ") + ".");
  }
  if (shares("train")) out.push(postureFacts(), winFacts());
  if (shares("watch")) {
    const keys = Object.keys(METRICS), show = (k, v) => `${METRICS[k][0]} ${show1(k, v)}`, week = Array.from({ length: 7 }, (_, i) => shift(H.day, -i)).map(x => [x, keys.filter(k => metric(k, x) != null)]).filter(x => x[1].length), mean = keys.map(k => [k, span(k, shift(H.day, -34), 28)]).filter(x => x[1].length);
    if (week.length) out.push("UHR-WERTE:\n" + week.map(([x, l]) => `- ${dateOf(dayMs(x))}: ${l.map(k => show(k, metric(k, x))).join(", ")}`).join("\n"));
    if (mean.length) out.push(`Schnitt der 4 Wochen davor: ${mean.map(([k, l]) => show(k, avg(l))).join(", ")}`);
    const w = H.weights, old = before(30); if (w.length) out.push(`GEWICHT: ${kilo(w[0].kg)} kg am ${dateOf(dayMs(w[0].day))}${old && old !== w[0] ? `, ${kilo(old.kg)} kg am ${dateOf(dayMs(old.day))}` : ""}${w.length > 2 ? ". Letzte Einträge: " + w.slice(0, 6).map(x => `${dateOf(dayMs(x.day))} ${kilo(x.kg)}`).join(", ") : ""}`);
  }
  if (shares("meds") && H.meds.length) out.push("EINNAHME laut Plan:\n" + [...planned(H.day).map(m => `- ${m.name}${m.amount ? " " + m.amount : ""}${m.every > 1 ? `, alle ${m.every} Tage` : ""}, Vorschlag ${hm(m.time)}, heute ${took(m.id, H.day) ? "genommen" : "noch offen"}${(l => (l.length ? `, an ${l.filter(x => took(m.id, x)).length} von ${count(l.length, "Tag", "Tagen")} davor` : ""))(Array.from({ length: 7 }, (_, i) => shift(H.day, -1 - i)).filter(x => (!m.from || x >= m.from) && dueOn(m, x)))}`), ...H.meds.filter(m => m.every > 1 && !dueOn(m, H.day)).map(m => `- ${m.name}${m.amount ? " " + m.amount : ""}, ${rhythm(m)}, heute nicht`)].join("\n"));
  return out.join("\n\n");
}
//de>
const markOf = text => { let h = 0; for (const c of text) h = (h * 31 + c.charCodeAt(0)) | 0; return String(h); };
//<de
function request() {
  const know = facts(), mark = markOf(know), said = C.msgs.slice(-20).map(m => ({ role: m.r, content: (m.t || "Foto") + (m.x ? "\n\n" + m.x : "") + (m === C.msgs.at(-1) && m.r === "user" && phraseOf(m).length ? "\n\n[Die App hat das schon erkannt und zeigt der Person den Vorschlag. Sende keinen eintrag-Block. Antworte in einem Satz.]" : "") + (m === C.msgs.at(-1) && m.v ? "\n\n[Gesprochen, und die App liest deine Antwort vor. Antworte in höchstens 4 kurzen Sätzen, ohne Listen. Blöcke für die App bleiben erlaubt.]" : "") })), img = (C.msgs.at(-1).img || []).filter(id => P.list.some(p => p.id === id));
  const seen = text => (img.length ? [{ type: "text", text }, ...img.map(id => ({ type: "image_url", image_url: { url: "data:image/jpeg;base64," + Phone.photo(id, 1280) } }))] : text); // only the photos of the newest message
  if (C.kind === "other") said.at(-1).content = seen(said.at(-1).content);
  if (C.kind === "other") return [{ model: C.model, messages: [{ role: "system", content: RULES() + "\n\nDATEN AUS DER APP\n" + know }, ...said] }, mark];
  // OpenClaw keeps the talk itself (user). It gets the data with the first question, and again when they changed.
  const last = said.at(-1).content;
  return [{ model: C.model || "openclaw/default", user: "muskel-figur-" + C.id, messages: [{ role: "system", content: RULES() }, { role: "user", content: seen(C.sent === mark ? last : `[Daten aus meiner App Muskel Figur]\n${know}\n[Ende der Daten]\n\n${last}`) }] }, mark];
}
//de>
const ask = () => { readChat(); if (C.busy || C.msgs.at(-1)?.r !== "user") return; const [body, mark] = request(); Phone.chatAsk(JSON.stringify(body), mark); };
const URGENT = /suizid|selbstmord|umbringen|nicht mehr leben|mein leben beenden|selbst verletz|selbstverletz|ritzen|suicid|kill myself|end my life|self.?harm|hurt myself|cutting myself|want to die/i;

// The answers use a little Markdown: bold, lists and headings. All else stays text.
const rich = t => { let list = false, out = ""; for (const line of esc(t).split("\n")) { const m = line.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)/), s = (m ? m[1] : line.replace(/^#{1,6}\s+(.*)/, "**$1**")).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/(^|[\s(])\*([^*\s][^*]*)\*/g, "$1$2"); if (!!m !== list) { out += m ? "<ul>" : "</ul>"; list = !!m; } out += m ? `<li>${s}</li>` : s.trim() ? `<p>${s}</p>` : ""; } return out + (list ? "</ul>" : ""); };
const ASKS = ["Was soll ich heute trainieren?", "Wie war meine letzte Woche?", "Wie kann ich mich beim Kraftsport steigern?"];
const talk = () => `${C.msgs.map((m, i) => `<div class="say ${m.r === "user" ? "me" : ""}">${m.r === "user" ? `${(m.img || []).map(id => P.list.some(p => p.id === id) ? `<img src="${pic(id)}" alt="Foto">` : `<p class="soft">Foto gelöscht</p>`).join("")}${m.t ? `<p>${esc(m.t).replace(/\n/g, "<br>")}</p>` : ""}` : answer(m)}</div>${entryCards(m, i)}`).join("")}${offered()}
  ${C.msgs.some(m => m.r === "user" && URGENT.test(m.t)) ? `<div class="card alert" style="display:block"><b>Du bist damit nicht allein</b><p class="soft" style="margin-top:4px">Bist du in Gefahr, ruf 112 an. Die Telefonseelsorge ist Tag und Nacht da: 116 123.</p></div>` : ""}
  ${C.busy ? `<div class="say soft" role="status">Antwort kommt …${C.kind === "claw" ? " Lokale KI kann ein paar Minuten brauchen." : ""}</div>` : C.error ? `<div class="card alert" style="display:block" role="alert"><b>Das hat nicht geklappt</b><p class="soft" style="margin:4px 0 12px;overflow-wrap:anywhere">${esc(C.error)}</p>${C.msgs.at(-1)?.r === "user" ? `<button class="second" style="background:var(--track)" data-do="chatretry">Erneut versuchen</button>` : ""}</div>` : ""}
  ${C.msgs.length ? "" : `<p class="soft">Hier antwortet eine KI. Sie kann sich irren und ersetzt keinen Arzt. Mitgeschickt wird: ${Object.keys(SHARES).filter(shares).map(k => SHARES[k][0]).join(", ") || "nichts aus der App"}.</p>${ASKS.map(t => `<button class="card" data-do="chatsay" data-text="${t}"><span class="grow">${t}</span>${icon("next")}</button>`).join("")}`}`;
const names2 = () => C.models.slice(0, 12);
const chatPages = {
  chat() {
    if (!C.kind) return `<div class="page"><h1>Chat</h1><p class="soft">Frag eine KI zu Training und Gesundheit. Sie läuft nicht in der App: Die Antworten kommen von einem Dienst, den du selbst verbindest. Ohne Chat funktioniert alles andere genauso.</p>
      <button class="card" data-do="chatset" data-kind="claw"><span class="grow"><b>Mein OpenClaw-Agent</b><div class="soft">Läuft bei dir. Du brauchst Adresse und Token.</div></span>${icon("next")}</button>
      <button class="card" data-do="chatset" data-kind="other"><span class="grow"><b>Anderer Server</b><div class="soft">Zum Beispiel Ollama, mit OpenAI-kompatibler Schnittstelle.</div></span>${icon("next")}</button><button class="second" data-do="chattoggle">Ohne Chat nutzen</button></div>${tabs()}`;
    return `<div class="page"><div class="top"><div class="grow"><h2>Chat</h2><div class="soft small" style="overflow-wrap:anywhere">KI über ${C.kind === "other" ? "deinen Server" : "OpenClaw"}, ${esc(C.model || "Standard-Agent")}</div></div>${C.msgs.length ? `<button class="second" data-do="chatfresh">Neu</button>` : ""}${speakerButton()}<button class="disc" data-do="chatset" data-kind="${C.kind}" aria-label="Chat einstellen">${icon("edit")}</button></div>
      <div id="talk">${talk()}</div></div>
      ${ui.adding ? `<div class="attached"><button class="second" data-do="shoot" data-kind="chat">${icon("camera")}Kamera</button><button class="second" data-do="fetchpic" data-kind="chat">${icon("picture")}Galerie</button></div>` : ""}${ui.attach?.length ? `<div class="attached">${ui.attach.map(id => `<button data-do="unattach" data-id="${id}" aria-label="Foto entfernen"><img src="${pic(id)}" alt=""><i>${icon("close")}</i></button>`).join("")}</div>` : ""}
      <div id="voice">${voiceLine()}</div><div class="write"><button class="disc" style="background:var(--box);color:var(--ink)" data-do="attach" aria-label="Foto anhängen" aria-expanded="${!!ui.adding}">${icon("camera")}</button><textarea id="ask" rows="1" maxlength="4000" placeholder="Nachricht an die KI" aria-label="Nachricht an die KI">${esc(ui.ask || "")}</textarea>${sendButton()}</div>${tabs()}`;
  },
  chatset() {
    const f = ui.chatset, other = f.kind === "other", mine = C.kind === f.kind, field = (key, label, more) => `<label class="soft">${label}<input class="field" style="margin-top:6px" data-c="${key}" autocomplete="off" autocapitalize="off" spellcheck="false" ${more}></label>`;
    return `<div class="page">${backTop(other ? "Anderer Server" : "OpenClaw-Agent")}
      ${other ? `<p class="soft">Ein Server mit OpenAI-kompatibler Schnittstelle, zum Beispiel Ollama, LM Studio oder llama.cpp. Ohne https geht es nur im eigenen WLAN oder über Tailscale.</p>`
      : `<div class="card" style="display:block"><b>So geht es</b><ol class="points"><li>Schick deinem Agenten die fertige Nachricht. Er schaltet die Schnittstelle ein.</li><li>Installiere Tailscale auf dem Handy, mit demselben Konto wie am Rechner.</li><li>Trage Adresse und Gateway-Token hier ein.</li></ol><button class="second" style="width:100%;margin-top:12px;background:var(--track)" data-do="chatcopy">Nachricht kopieren</button></div>`}
      ${field("url", "Adresse", `inputmode="url" placeholder="${other ? "http://192.168.0.10:11434" : "https://rechner.netz.ts.net:8443"}" value="${esc(f.url ?? "")}"`)}
      ${field("key", other ? "Schlüssel, falls nötig" : "Gateway-Token", `type="password" placeholder="${mine && C.ready ? "Gespeichert, leer lassen" : ""}" value="${esc(f.key || "")}"`)}
      ${other ? "" : `<p class="soft small">Mit dem Token hat man vollen Zugriff auf dein Gateway. Die App speichert es verschlüsselt und schickt es nur an diese Adresse.</p>`}
      ${field("model", other ? "Modell" : "Agent", `placeholder="${other ? "Name des Modells" : "openclaw/main"}" value="${esc(f.model ?? "")}"`)}
      ${mine && names2().length ? `<div class="chips wrap">${names2().map(m => `<button data-do="chatmodel" data-to="${esc(m)}" aria-pressed="${f.model === m}">${esc(m)}</button>`).join("")}</div>` : ""}
      <h3>Was der Chat aus der App bekommt</h3>${Object.entries(SHARES).map(([k, [t, s]]) => `<button class="card" role="switch" aria-checked="${f.share[k]}" data-do="chatshare" data-to="${k}"><span class="grow"><b>${t}</b><div class="soft">${s}</div></span><span class="switch"></span></button>`).join("")}${other ? "" : `<button class="card" role="switch" aria-checked="${f.share.tell !== false}" data-do="chatshare" data-to="tell"><span class="grow"><b>Eingaben automatisch mitteilen</b><div class="soft">Dein Agent weiß dann auch außerhalb der App Bescheid.</div></span><span class="switch"></span></button>${mine ? toldCard() : ""}`}
      ${f.wrong || mine && C.error ? `<div class="card alert" role="alert" style="overflow-wrap:anywhere">${esc(f.wrong || C.error)}</div>` : mine && f.tested && !C.busy ? `<div class="card">${f.model || !C.models.length ? "Verbunden." : `Verbunden. Wähle oben noch ${other ? "ein Modell" : "deinen Agenten"}.`}</div>` : ""}
      <button class="main" data-do="chatsave" ${C.busy ? "disabled" : ""}>${C.busy ? "Prüfe …" : "Speichern und prüfen"}</button>
      ${mine && f.tested && !C.busy && !C.error ? `<button class="second" data-do="close">Zum Chat</button>` : ""}
      ${mine ? `<button class="second" data-do="chatforget">Zugang und Chat löschen</button><button class="second" data-do="chattoggle">Chat ausschalten</button>` : ""}</div>`;
  },
};
const toEnd = () => { const p = document.querySelector(".page"); if (p) p.scrollTop = 99999; };
const say = (text, img = ui.attach || [], scale, more, voiced) => { text = text.trim(); if (!text && !img.length || C.busy) return; Object.assign(ui, { attach: [], adding: false }); Phone.chatPut("msgs", JSON.stringify([...C.msgs, { r: "user", t: text, at: Date.now(), ...(img.length ? { img } : {}), ...(scale ? { scale } : {}), ...(more ? { x: more } : {}), ...(voiced ? { v: 1 } : {}) }].slice(-200))); Phone.chatPut("error", ""); ui.ask = ""; ask(); render(); toEnd(); };
const chatActs = {
  chatset(d) { const mine = C.kind === d.kind; ui.chatset = { kind: d.kind, url: mine ? C.url.replace(/\/v1$/, "") : "", model: mine ? C.model : "", key: "", share: Object.fromEntries(Object.keys(SHARES).map(k => [k, mine ? !!shares(k) : k === "train" || d.kind === "claw"])) }; if (d.kind === "claw") ui.chatset.share.tell = !mine || C.share.tell !== false; render(); },
  chatshare(d) { ui.chatset.share[d.to] = !ui.chatset.share[d.to]; if (C.kind === ui.chatset.kind) Phone.chatPut("share", JSON.stringify(ui.chatset.share)); render(); },
  chatmodel(d) { ui.chatset.model = d.to; Phone.chatPut("model", d.to); render(); },
  chatsave() { const f = ui.chatset; f.wrong = Phone.chatConnect(f.kind, f.url || "", f.model || "", f.key || ""); if (!f.wrong) { f.key = ""; f.tested = true; Phone.chatPut("share", JSON.stringify(f.share)); Phone.chatModels(); } render(); if (f.wrong) document.querySelector("[role=alert]")?.scrollIntoView({ block: "center" }); },
  chatforget() { savePlan({ chat: true }); Phone.chatNew(true); ui.chatset = null; render(); }, chatfresh() { hush(); const old = C.msgs; Phone.chatNew(false); gone("Chat", () => Phone.chatPut("msgs", JSON.stringify(old))); },
  chatsend() { spokenAt = 0; say(document.getElementById("ask").value); }, chatsay(d) { say(d.text, []); }, chatretry() { ask(); render(); toEnd(); },
  chatcopy() { Phone.copy(FOR_AGENT); },
  chattoggle() { savePlan({ chat: !chatOn() }); ui.chatset = null; if (!chatOn() && ui.tab === "chat") ui.tab = "train"; render(); },
};
// An answer came: only the talk changes, so that what is being typed stays.
const chatNews = () => { readChat(); cheerFromChat(); const t = document.getElementById("talk"), p = document.querySelector(".page"), n = t.innerHTML; t.innerHTML = talk(); drawSend(); voiceTick(); if (t.innerHTML !== n) { const last = t.querySelector(".say:last-of-type"); if (last) p.scrollTop = last.offsetTop - 70; } };
