// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
// OpenClaw plugin: takes the backups of the app Muskel Figur, behind the normal token check of the gateway. It runs nothing, asks no model, and touches only its own folder.
//   GET    /muskel-figur/backup              what is there
//   PUT    /muskel-figur/backup/data         the data of the app, one file a day
//   GET    /muskel-figur/backup/data/<day>   one of them
//   PUT, GET, DELETE /muskel-figur/backup/photo/<id>
//   DELETE /muskel-figur/backup              all of it
import { createHash, randomBytes } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const BASE = "/muskel-figur/backup", MOST = 25 * 1024 * 1024, DAYS = 30;
const folder = () => path.join(process.env.OPENCLAW_STATE_DIR || path.join(os.homedir(), ".openclaw"), "muskel-figur-backup");
const file = (kind, id) => path.join(folder(), kind, id + ".bin");

async function list(kind) {
  const names = await fs.readdir(path.join(folder(), kind)).catch(() => []), out = [];
  for (const n of names) if (n.endsWith(".bin")) { const s = await fs.stat(path.join(folder(), kind, n)).catch(() => null); if (s) out.push({ id: n.slice(0, -4), size: s.size, at: Math.round(s.mtimeMs) }); }
  return out.sort((a, b) => b.id.localeCompare(a.id));
}

async function body(req) {
  const parts = []; let size = 0;
  for await (const p of req) { size += p.length; if (size > MOST) throw Object.assign(new Error("too large"), { status: 413 }); parts.push(p); }
  const all = Buffer.concat(parts);
  if (!all.length) throw Object.assign(new Error("empty"), { status: 400 });
  // Half a file never replaces a whole one.
  const told = req.headers["x-sha256"], sum = createHash("sha256").update(all).digest("hex");
  if (told !== sum) throw Object.assign(new Error("checksum"), { status: 400 });
  return [all, sum];
}

async function put(kind, id, bytes) {
  const to = file(kind, id), part = to + "." + randomBytes(4).toString("hex");
  await fs.mkdir(path.dirname(to), { recursive: true, mode: 0o700 });
  await fs.writeFile(part, bytes, { mode: 0o600 });
  await fs.rename(part, to);
}

// The last 30 days, and before that the last one of each month.
async function tidy() {
  const all = await list("data"), months = new Set();
  for (const [n, x] of all.entries()) { const month = x.id.slice(0, 7), first = !months.has(month); months.add(month); if (n >= DAYS && !first) await fs.rm(file("data", x.id), { force: true }); }
}

async function handle(req, res) {
  const say = (status, o) => { res.statusCode = status; res.setHeader("Content-Type", "application/json; charset=utf-8"); res.setHeader("Cache-Control", "no-store"); res.end(JSON.stringify(o)); return true; };
  try {
    const at = new URL(req.url, "http://x").pathname.slice(BASE.length).replace(/\/$/, ""), m = req.method, one = at.match(/^\/(data|photo)\/([\d-]{1,20})$/);
    if (at === "" && m === "GET") return say(200, { backup: "muskel-figur", version: 1, data: await list("data"), photos: (await list("photo")).map(x => x.id) });
    if (at === "" && m === "DELETE") { await fs.rm(folder(), { recursive: true, force: true }); return say(200, { ok: true }); }
    if (at === "/data" && m === "PUT") {
      const day = String(req.headers["x-day"] || ""); if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return say(400, { error: "day" });
      const [all, sum] = await body(req); await put("data", day, all); await tidy(); return say(200, { ok: true, sha256: sum });
    }
    if (one && m === "PUT" && one[1] === "photo") { const [all, sum] = await body(req); await put("photo", one[2], all); return say(200, { ok: true, sha256: sum }); }
    if (one && m === "DELETE" && one[1] === "photo") { await fs.rm(file("photo", one[2]), { force: true }); return say(200, { ok: true }); }
    if (one && m === "GET") {
      const all = await fs.readFile(file(one[1], one[2])).catch(() => null); if (!all) return say(404, { error: "not found" });
      res.statusCode = 200; res.setHeader("Content-Type", "application/octet-stream"); res.setHeader("Cache-Control", "no-store"); res.setHeader("X-Sha256", createHash("sha256").update(all).digest("hex")); res.end(all); return true;
    }
    return say(404, { error: "not found" });
  } catch (e) { return say(e.status || 500, { error: e.status ? e.message : e.code || "failed" }); }
}

export default {
  id: "muskel-figur-backup",
  name: "Muskel Figur Backup",
  description: "Nimmt die Backups der App Muskel Figur an und gibt sie ihr wieder.",
  register(api) { api.registerHttpRoute({ path: BASE, auth: "gateway", match: "prefix", handler: handle }); },
};
