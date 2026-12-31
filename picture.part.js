// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
// PICTURES IN THE ANSWERS: a drawing that stands in the answer as SVG, or a file that the agent names and Pictures.java fetches from its gateway.
// Each is shown by an <img>, in which no script runs and nothing is loaded. An address on the web is never opened by itself.
const DRAWN = new Map();
function drawing(source) {
  if (DRAWN.has(source)) return DRAWN.get(source);
  let found = null;
  const doc = new DOMParser().parseFromString(source, "text/html"), v = doc.querySelector("svg");
  if (v) {
    v.querySelectorAll("script, foreignObject").forEach(e => e.remove());
    const css = [...doc.querySelectorAll("style")].filter(e => !v.contains(e)).map(e => e.textContent).join("\n");
    if (css) { const s = doc.createElementNS("http://www.w3.org/2000/svg", "style"); s.textContent = css; v.prepend(s); }
    const box = (v.getAttribute("viewBox") || "").trim().split(/[\s,]+/).map(Number), side = k => (/^\s*[\d.]+(px)?\s*$/.test(v.getAttribute(k) || "") ? parseFloat(v.getAttribute(k)) : 0);
    const ok = box.length === 4 && box[2] > 0 && box[3] > 0, w = ok ? box[2] : side("width") || 300, h = ok ? box[3] : side("height") || 200;
    if (!ok) v.setAttribute("viewBox", `0 0 ${w} ${h}`);
    v.setAttribute("width", w); v.setAttribute("height", h);
    found = { src: "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(v)).replace(/'/g, "%27"), w, h };
  }
  if (DRAWN.size > 40) DRAWN.clear();
  DRAWN.set(source, found); return found;
}

// An answer in parts: words, drawings and files.
const FILE = "(?:\\/|~\\/|[A-Za-z]:[\\\\/])[^\\n`*<>\"|]*?\\.(?:png|jpe?g|webp|gif|svg|html?)";
const PIECES = new RegExp("```[^\\n]*\\n([\\s\\S]*?)(?:```|$)|(<svg[\\s>][\\s\\S]*?<\\/svg>)|!\\[([^\\]\\n]*)\\]\\(<?([^\\n]+?)>?\\)(?=\\s|$|[.,;:])|[`*]*MEDIA:\\s*(" + FILE + ")[`*]*|`(" + FILE + ")`", "gi");
function pieces(text) {
  const out = [], files = new Set(); let at = 0;
  const words = s => { if (s.trim()) out.push({ words: s }); }, file = (path, name) => { if (!files.has(path)) { files.add(path); out.push({ file: path, name }); } };
  for (const m of text.matchAll(PIECES)) {
    const [all, block, svg, name, link, media, path] = m;
    words(text.slice(at, m.index)); at = m.index + all.length;
    if (block != null && /^```\s*(?:eintrag|(?:ue|ü)bung)/i.test(all)) out.push({ entry: block });
    else if (block != null && /^```\s*feier/i.test(all)) out.push({ cheer: block });
    else if (block != null) out.push(/<svg[\s>]/i.test(block) ? { svg: block } : { code: block });
    else if (svg) out.push({ svg });
    else if (link) new RegExp("^" + FILE + "$", "i").test(link) ? file(link, name) : words(name ? `${name}: ${link}` : link);
    else if (media) file(media, "");
    else { words(path.split(/[\\/]/).pop()); file(path, ""); }
  }
  words(text.slice(at)); return out;
}

const GOT = new Map(); // the files that arrived, by message and place
function fetched(key, path) {
  if (GOT.has(key)) return GOT.get(key);
  const p = JSON.parse(Phone.picture(key, path)); let r = p;
  if (p.data) r = { src: p.data, w: p.w, h: p.h }; else if (p.text) r = drawing(p.text) || { error: "In dieser Datei ist keine Zeichnung, die der Chat zeigen kann." };
  if (r.src) { if (GOT.size > 30) GOT.clear(); GOT.set(key, r); }
  return r;
}
const shownPic = (p, key, name) => `<button class="drawn" data-do="bigger" data-key="${key}" aria-label="${esc(name || "Bild")} vergrößern"><img src="${p.src}" alt="${esc(name || "Bild vom Agenten")}" style="aspect-ratio:${p.w}/${p.h}"></button>`;
const pictureOf = (m, n) => { const x = pieces(m.t)[n]; return x?.svg ? drawing(x.svg) : x?.file && C.kind === "claw" ? fetched(m.at + "-" + n, x.file) : null; };
const answer = m => pieces(m.t).map((x, n) => {
  if (x.words) return rich(x.words);
  if (x.cheer != null) { const w = readCheer(x.cheer); return w ? `<div class="top" style="margin:8px 0"><span class="accent">${icon("star")}</span><span class="grow"><b>${esc(w.title)}</b><br>${esc(w.text)}</span></div>` : ""; }
  if (x.entry != null) return readBlock(x.entry).length ? "" : '<p class="soft small">Der Vorschlag war nicht lesbar.</p>';
  if (x.code != null) return `<pre>${esc(x.code.trimEnd())}</pre>`;
  const p = pictureOf(m, n), key = m.at + "-" + n;
  if (x.svg) return p ? shownPic(p, key) : '<p class="soft">Die Zeichnung war nicht lesbar.</p>';
  if (!p) return `<p class="soft">${esc(x.file)}</p>`;
  return p.src ? shownPic(p, key, x.name) : p.error ? `<p class="soft">${esc(p.error)}</p><button class="second" style="background:var(--track);margin-top:8px" data-do="picagain" data-key="${key}">Bild erneut laden</button>` : '<p class="soft" role="status">Bild wird geladen …</p>';
}).join("");

const picturePages = {
  big() {
    const [at, n] = ui.big.split("-"), m = C.msgs.find(x => String(x.at) === at), p = m && pictureOf(m, +n);
    if (!p?.src) { ui.big = null; return pages[ui.tab](); }
    return `<div class="page">${backTop("Bild", `<button class="second" data-do="zoom" aria-pressed="${!!ui.zoom}">${ui.zoom ? "Ganz zeigen" : "Größer"}</button>`)}<div class="bigpic"><img src="${p.src}" alt="Bild vom Agenten" style="aspect-ratio:${p.w}/${p.h};width:${ui.zoom ? 250 : 100}%"></div></div>`;
  },
};
const pictureActs = { bigger(d) { ui.big = d.key; ui.zoom = false; render(); }, zoom() { ui.zoom = !ui.zoom; render(); }, picagain(d) { Phone.pictureAgain(d.key); render(); } };
