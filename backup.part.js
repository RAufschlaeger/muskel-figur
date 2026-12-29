// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
// THE BACKUP on the person's own OpenClaw server (Backup.java, and the plugin in openclaw-backup/). B: its state.
let B = { list: [] };
const readBackup = () => { B = { list: [], ...JSON.parse(Phone.backup()) }; };
const lateBackup = () => B.on && Date.now() - Math.max(B.at, B.since) > 3 * 86400000;
const backupCard = () => (lateBackup() ? `<button class="card alert" data-do="backup"><span class="grow"><b>${B.at ? `Letztes Backup ${dateOf(B.at)}` : "Noch kein Backup"}</b><div class="soft">${esc(B.error || "Antippen und nachsehen")}</div></span>${icon("next")}</button>` : "");
const FOR_BACKUP = () => `Bitte richte auf diesem Rechner die Backups meiner Handy-App "Muskel Figur" ein:
1. ${A.repo ? `Lade die Erweiterung: git clone --depth 1 https://github.com/${A.repo} /tmp/muskel-figur. Sie liegt in /tmp/muskel-figur/openclaw-backup.` : "Ich gebe dir dazu die Datei muskel-figur-backup.zip. Entpacke sie in einen eigenen Ordner."}
2. Lies index.js darin (unter 100 Zeilen) und sag mir kurz, was sie tut. Sie soll nur Dateien im Ordner muskel-figur-backup im OpenClaw-Verzeichnis lesen, schreiben und löschen, hinter der normalen Token-Prüfung.
3. Warte auf mein OK. Installiere sie dann: openclaw plugins install <Ordner> --force --accept-capabilities
   Gibt es in der Konfiguration plugins.allow, ergänze dort "muskel-figur-backup".
4. Starte das Gateway neu. GET /muskel-figur/backup muss ohne Token 401 liefern.
Schreib das Gateway-Token nicht in diesen Chat.`;
const kb = n => (n < 1e6 ? Math.max(1, Math.round(n / 1000)) + " KB" : (n / 1e6).toFixed(1).replace(".", ",") + " MB");
const backupPages = {
  backup() {
    const claw = C.kind === "claw" && C.ready, pass = (text, hint) => `<label class="soft">${text}<input class="field" style="margin-top:6px" data-b="pass" type="password" autocomplete="off" maxlength="200" value="${esc(ui.backup.pass || "")}"></label><p class="soft small">${hint}</p>`, top = backTop("Backup");
    if (!claw) return `<div class="page">${top}<p class="soft">Die App sichert auf deinem eigenen OpenClaw-Server. Verbinde ihn zuerst auf der Seite Chat.</p><button class="main" data-do="backupchat">Zum Chat</button></div>`;
    const wrong = B.error && !B.busy ? `<div class="card alert" style="display:block" role="alert"><b>${esc(B.error)}</b>${B.need === "plugin" ? '<ol class="points"><li>Kopiere die Nachricht und schick sie deinem Agenten.</li><li>Tippe danach auf „Jetzt sichern“.</li></ol><button class="second" style="width:100%;margin-top:12px;background:var(--track)" data-do="backupcopy">Nachricht kopieren</button>' : B.need === "choose" ? '<p class="soft" style="margin-top:4px">Es stammt von einer früheren Installation. Hol unten einen Stand zurück, oder sichere ab jetzt neu. Der Stand von heute wird dabei ersetzt.</p><button class="second" style="width:100%;margin-top:12px;background:var(--track)" data-do="backupgo">Neu sichern</button>' : ""}</div>` : "";
    if (ui.backup.day) return `<div class="page">${backTop("Wiederherstellen")}<h1>${dateOf(dayMs(ui.backup.day), true)}</h1><p>Dieser Stand ersetzt alles in der App: Training, Einnahme, Gewicht, Haltung, Fotos und Chat. Den jetzigen Stand kannst du danach einmal zurückholen.</p>${wrong}
      ${B.need === "password" ? pass("Passwort dieses Backups", "Das Passwort von damals.") : ""}<button class="main" data-do="backupback" ${B.busy ? "disabled" : ""}>${B.busy ? "Wird geholt …" : "Ersetzen"}</button></div>`;
    if (!B.on) return `<div class="page">${top}<p>Sichert alles aus der App auf deinem OpenClaw-Server: Training, Einnahme, Gewicht, Uhr-Werte, Haltung, Fotos, eigene Daten und Chat. Von selbst, nach jedem Verlassen der App und zweimal am Tag.</p>${B.said ? `<div class="card">${esc(B.said)}</div>` : ""}
      ${pass(B.locked ? "Neues Passwort, sonst leer lassen" : "Passwort, freiwillig", B.locked ? "Leer gelassen gilt dein bisheriges Passwort weiter." : "Mit Passwort sind die Backups verschlüsselt, und niemand auf dem Server kann sie lesen. Vergisst du es, sind sie verloren. Heb es außerhalb des Handys auf.")}
      ${wrong}<button class="main" data-do="backupon">Backup einschalten</button></div>`;
    return `<div class="page">${top}<div class="card"><span class="grow"><b>${B.busy ? "Wird gesichert …" : B.at ? "Zuletzt gesichert" : "Noch nichts gesichert"}</b>${B.at ? `<div class="soft">${dateOf(B.at)}, ${clock(B.at)}</div>` : ""}<div class="soft">${B.locked ? "Mit Passwort verschlüsselt" : "Ohne Passwort"}</div></span>${B.at && !B.error ? icon("check") : ""}</div>
      ${B.said ? `<div class="card">${esc(B.said)}</div>` : ""}${wrong}
      <button class="main" data-do="backupnow" ${B.busy ? "disabled" : ""}>Jetzt sichern</button>
      ${B.undo ? '<button class="second" data-do="backupundo">Letztes Wiederherstellen rückgängig machen</button>' : ""}
      ${B.list.length ? `<div class="plan"><h3 style="padding:8px 0">Stände auf dem Server</h3>${B.list.slice(0, ui.backup.all ? 99 : 5).map(x => `<button class="row" data-do="backupday" data-id="${x.id}"><span class="grow"><b>${dateOf(dayMs(x.id), true)}</b><div class="soft">${clock(x.at)}, ${kb(x.size)}</div></span><span class="soft">${icon("next")}</span></button>`).join("")}${B.list.length > 5 && !ui.backup.all ? '<button class="link" data-do="backupall">Alle zeigen</button>' : ""}</div>` : ""}
      <p class="soft small">Aufbewahrt werden die letzten 30 Tage und je Monat der letzte Stand. Fotos, die du hier löschst, verschwinden auch dort. Unterwegs muss Tailscale an sein, sonst wird es später nachgeholt.</p>
      <button class="second" data-do="backupoff">Backup ausschalten</button><button class="second" data-do="backupwipe">${ui.backup.sure ? "Wirklich alle Stände löschen?" : "Backup auf dem Server löschen"}</button></div>`;
  },
};
const backupActs = {
  backup() { ui.backup = {}; ui.setup = false; render(); }, backupchat() { ui.backup = null; savePlan({ chat: true }); ui.tab = "chat"; render(); }, backupcopy() { Phone.copy(FOR_BACKUP()); },
  backupon() { const w = Phone.backupOn(ui.backup.pass || "", B.locked && !ui.backup.pass); if (w) { B.error = w; } else { ui.backup = {}; Phone.backupDo("save", "", ""); } render(); },
  backupnow() { Phone.backupDo("save", "", ""); render(); }, backupgo() { Phone.backupGoOn(); Phone.backupDo("save", "", ""); render(); },
  backupday(d) { ui.backup.day = d.id; ui.backup.pass = ""; render(); document.querySelector(".page").scrollTop = 0; }, backupall() { ui.backup.all = true; render(); },
  backupback() { Phone.backupDo("restore", ui.backup.day, ui.backup.pass || ""); render(); }, backupundo() { Phone.backupDo("undo", "", ""); render(); },
  backupoff() { Phone.backupOff(); render(); }, backupwipe() { if (!ui.backup.sure) ui.backup.sure = true; else { ui.backup = {}; Phone.backupDo("wipe", "", ""); } render(); },
};
