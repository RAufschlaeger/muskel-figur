// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
// THE DRAWINGS: a jointed figure in a box of 240 x 180, the floor at 170. Angles in degrees: 0 right, 90 down.
// Side view, facing right. hip or sh: where that joint stands; t: hip to shoulder; n: neck; a, f: upper arm, forearm; ka, kf: how long they look;
// hand, foot: a target in place of the angles (eb, kb: which way the joint bends); l, s, ft: thigh, shin, foot. A 2 at the end: the far limb.
const LEN = { t: 50, a: 28, f: 26, l: 40, s: 40, ft: 13 }, RAD = Math.PI / 180;
const go = (p, deg, len) => [p[0] + Math.cos(deg * RAD) * len, p[1] + Math.sin(deg * RAD) * len];
const reach = (p, q, m, n, bend) => { // two bones from p to q: the joint between them, and the end
  const dx = q[0] - p[0], dy = q[1] - p[1], far = Math.hypot(dx, dy) || 1, d = Math.min(far, m + n - 0.1), base = Math.atan2(dy, dx), c = Math.max(-1, Math.min(1, (m * m + d * d - n * n) / (2 * m * d))), j = base + bend * Math.acos(c), k = [p[0] + Math.cos(j) * m, p[1] + Math.sin(j) * m];
  return [k, [p[0] + Math.cos(base) * d, p[1] + Math.sin(base) * d]];
};
const mix = (p, q, u) => { const o = { ...p }; for (const k in q) o[k] = Array.isArray(q[k]) ? q[k].map((v, i) => v + (((p[k] ?? q[k])[i]) - v) * (1 - u)) : typeof q[k] === "number" ? (p[k] ?? q[k]) * (1 - u) + q[k] * u : q[k]; return o; };
const pt = p => p.map(v => Math.round(v * 10) / 10).join(" ");
const bone = (c, w, ...ps) => `<path d="M${ps.map(pt).join("L")}" fill="none" stroke="var(--box)" stroke-width="${w + 4}" stroke-linecap="round" stroke-linejoin="round"/><path d="M${ps.map(pt).join("L")}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const rod = (p, q, w = 3) => `<path d="M${pt(p)}L${pt(q)}" stroke="var(--soft)" stroke-width="${w}" stroke-linecap="round"/>`;
const ball = (p, r, fill = "var(--soft)") => `<circle cx="${pt([p[0]])}" cy="${pt([p[1]])}" r="${r}" fill="${fill}" stroke="var(--box)" stroke-width="2"/>`;
const FLOOR = rod([10, 172], [230, 172], 2);
const paintOf = hot => k => (hot.includes(k) ? "var(--accent)" : "var(--muscle)");

function sideView(p, x) {
  const c = paintOf(x.hot), far = "var(--track)", hip = p.hip || go(p.sh, p.t + 180, LEN.t), sh0 = p.sh || go(hip, p.t, LEN.t), sh = [sh0[0] + (p.dx || 0), sh0[1] + (p.dy || 0)], neck = go(sh0, p.n ?? p.t, 7), head = go(sh0, p.n ?? p.t, 20); head[0] += p.hx || 0; head[1] += p.hy || 0;
  const arm = i => { if (p.cross) { const e = go(sh, p.t + 155, LEN.a * 0.75); return [e, go(e, p.t + 20, LEN.f * 0.6)]; } if (p.nape) { const e = go(sh, p.t + 65, LEN.a * 0.8); return [e, go(e, p.t - 60, LEN.f * 0.85)]; }
    const h = p["hand" + i] ?? p.hand; if (h) return reach(sh, h, LEN.a, LEN.f, p.eb ?? 1); const e = go(sh, p["a" + i] ?? p.a, LEN.a * (p.ka ?? 1)); return [e, go(e, p["f" + i] ?? p.f, LEN.f * (p.kf ?? 1))]; };
  const leg = i => { const q = p["foot" + i] ?? (i && p.l2 != null ? null : p.foot), r = q ? reach(hip, q, LEN.l, LEN.s, p.kb ?? -1) : null, k = r ? r[0] : go(hip, p["l" + i] ?? p.l, LEN.l), an = r ? r[1] : go(k, p["s" + i] ?? p.s, LEN.s); return [k, an, go(an, p["ft" + i] ?? p.ft ?? 0, LEN.ft)]; };
  const A = arm(""), B = arm("2"), L = leg(""), R = leg("2"), j = { hip, sh, head, el: A[0], hand: A[1], hand2: B[1], knee: L[0], foot: L[1], foot2: R[1] };
  const legs = (g, dark) => bone(dark ? far : c("shin"), 10, g[1], g[2]) + bone(dark ? far : c("shin"), 12, g[0], g[1]) + bone(dark ? far : c("thigh"), 16, hip, g[0]);
  return `${x.under ? x.under(j, p) : ""}${bone(far, 9, sh, ...B)}${legs(R, true)}${bone("var(--muscle)", 8, neck, head)}${ball(head, 11, "var(--muscle)")}${x.faceless ? "" : `<circle cx="${go(head, (p.n ?? p.t) + 90, 10.5)[0]}" cy="${go(head, (p.n ?? p.t) + 90, 10.5)[1]}" r="3.500" fill="var(--muscle)"/>`}${legs(L)}${bone(c("back"), 21, hip, go(hip, p.t, LEN.t - 4))}${bone(c("hip"), 19, hip, go(hip, p.t, 3))}${x.mid ? x.mid(j, p) : ""}${bone(c("fore"), 9, A[0], A[1])}${bone(c("arm"), 11, sh, A[0])}${c("shoulder") === "var(--accent)" ? ball(sh, 8, "var(--accent)") : ""}${x.over ? x.over(j, p) : ""}`;
}
// Front view. a, f, hand: the arm on the right of the picture; the left one mirrors it.
function frontView(p, x) {
  const c = paintOf(x.hot), cx = 120, hip = [cx, p.hipY ?? 100], sh = [cx, hip[1] - LEN.t], both = [1, -1].map(m => {
    const flip = q => [cx + (q[0] - cx) * m, q[1]], s = [cx + 19, sh[1] + 2 + (p.up || 0)], e = go(s, p.a, LEN.a * (p.ka ?? 1)), h = go(e, p.f, LEN.f * (p.kf ?? 1)), H = [cx + 9, hip[1]], k = go(H, p.l ?? 86, LEN.l * (p.kl ?? 1)), n = go(k, p.s ?? 90, LEN.s * (p.ks ?? 0.8));
    return { s: flip(s), e: flip(e), h: flip(h), H: flip(H), k: flip(k), n: flip(n), m };
  }), head = [cx, sh[1] - 18];
  return `${x.under ? x.under(both, p) : ""}${both.map(b => bone(c("shin"), 12, b.k, b.n) + bone(c("thigh"), 16, b.H, b.k)).join("")}${bone("var(--muscle)", 8, sh, head)}<path d="M${cx - 20} ${sh[1]}L${cx + 20} ${sh[1]}L${cx + 14} ${hip[1]}L${cx - 14} ${hip[1]}Z" fill="${c("back")}" stroke="${c("back")}" stroke-width="10" stroke-linejoin="round"/>${ball(head, 11, "var(--muscle)")}
    ${both.map(b => bone(c("fore"), 9, b.e, b.h) + bone(c("arm"), 11, b.s, b.e) + (x.hot.includes("shoulder") ? ball(b.s, 9, "var(--accent)") : "")).join("")}${x.over ? x.over(both, p) : ""}`;
}
// From above, looking to the top of the picture. hand: the right hand; the left one mirrors it.
function topView(p, x) {
  const c = paintOf(x.hot), cx = 120, cy = 128, both = [1, -1].map(m => { const [e, h] = reach([cx + 24, cy], p.hand, 34, 32, p.eb ?? 1), flip = q => [cx + (q[0] - cx) * m, q[1]]; return { s: flip([cx + 24, cy]), e: flip(e), h: flip(h) }; });
  return `${x.under ? x.under(both, p) : ""}${both.map(b => bone(c("fore"), 10, b.e, b.h) + bone(c("arm"), 12, b.s, b.e)).join("")}<path d="M${cx - 24} ${cy}L${cx + 24} ${cy}" stroke="${c("back")}" stroke-width="26" stroke-linecap="round"/>${x.hot.includes("chest") ? `<path d="M${cx - 20} ${cy - 8}L${cx + 20} ${cy - 8}" stroke="var(--accent)" stroke-width="9" stroke-linecap="round"/>` : ""}${x.hot.includes("shoulder") ? both.map(b => ball(b.s, 9, "var(--accent)")).join("") : ""}${ball([cx, cy - 2], 13, "var(--muscle)")}${ball([cx, cy - 14], 3, "var(--muscle)")}${x.over ? x.over(both, p) : ""}`;
}

// The wrist alone: the forearm lies still, the hand moves by h.
function wristView(p) {
  const w = [128, 96], hand = go(w, p.h, 27);
  return `${pad([20, 111], [116, 111], 12)}${bone("var(--accent)", 20, [34, 96], w)}${bone("var(--muscle)", 16, w, hand)}${bone("var(--muscle)", 6, go(w, p.h - 25, 18), go(w, p.h - 50, 27))}${bell(hand, p.h + 90)}`;
}

// Things to hold and to lie on.
const turned = (p, deg, half) => [go(p, deg, -half), go(p, deg, half)];
const bell = (h, deg = 0) => { const [p, q] = turned(h, deg, 9); return rod(p, q, 4) + ball(p, 6) + ball(q, 6); };
const plate = (h, r = 13) => ball(h, r) + ball(h, 3, "var(--box)");
const grip = (h, deg = 0) => { const [p, q] = turned(h, deg, 6); return rod(p, q, 5); };
const pad = (p, q, w = 8) => `<path d="M${pt(p)}L${pt(q)}" stroke="var(--track)" stroke-width="${w}" stroke-linecap="round"/>`;
const cable = (from, to) => rod(from, to, 1.5) + ball(from, 5);
const arrow = (p, q) => { const d = Math.atan2(q[1] - p[1], q[0] - p[0]) / RAD; return `<path d="M${pt(p)}L${pt(q)}M${pt(go(q, d + 145, 7))}L${pt(q)}L${pt(go(q, d - 145, 7))}" fill="none" stroke="var(--ink)" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round"/>`; };
const incline = () => rod([126, 150], [126, 171]) + rod([72, 122], [72, 171]) + pad([116, 147], [58, 114]) + pad([118, 148], [148, 148]);
const stool = () => pad([98, 130], [142, 130]) + rod([120, 134], [120, 171]);
const chair = (x, y, top) => pad([x - 14, y], [x + 20, y]) + pad([x - 17, y - 4], [x - 17, top], 6) + rod([x - 14, y + 4], [x - 14, 171]) + rod([x + 18, y + 4], [x + 18, 171]);

const LYING = { hip: [124, 131], t: -150, foot: [158, 168] }, STAND = { hip: [110, 88], t: -90, n: -90, foot: [110, 168] }, SIT = { hipY: 118, l: 72, kl: 0.35, ks: 0.95 };
const DRAW = {
  "incline-bank": { view: sideView, hot: ["shoulder", "arm"], under: incline, over: j => plate(j.hand), frames: [{ ...LYING, a: -88, f: -94 }, { ...LYING, a: 48, f: -92 }] },
  "incline-kh": { view: sideView, hot: ["shoulder", "arm"], under: incline, over: j => bell(j.hand, 0), frames: [{ ...LYING, a: -72, f: -108 }, { ...LYING, a: 48, f: -92 }] },
  "floor-press": { view: sideView, hot: ["shoulder", "arm"], over: j => bell(j.hand, 0), frames: [{ hip: [122, 158], t: 180, foot: [160, 168], a: 14, f: -90 }, { hip: [122, 158], t: 180, foot: [160, 168], a: -80, f: -98 }] },
  wadenheben: { view: sideView, hot: ["shin"], under: () => rod([166, 8], [166, 171], 4), frames: [{ ...STAND, a: 40, f: -22 }, { hip: [112, 77], t: -90, n: -90, foot: [112, 157], ft: 52, a: 40, f: -22 }] },
  zehenheben: { view: sideView, hot: ["shin"], under: () => rod([82, 0], [82, 171], 4), frames: [{ hip: [97, 91], t: -90, n: -90, foot: [118, 168], ft: 0, a: 88, f: 80 }, { hip: [97, 91], t: -90, n: -90, foot: [118, 168], ft: -38, a: 88, f: 80 }] },
  handgelenk: { view: wristView, hot: [], zoom: "10 30 170 120", frames: [{ h: 24 }, { h: -24 }] },
  schulterheben: { view: frontView, hot: ["shoulder"], over: b => b.map(x => ball(x.h, 7)).join(""), frames: [{ a: 80, f: 86, up: 3 }, { a: 80, f: 86, up: -9 }] },
  butterfly: { view: topView, label: "Von oben", hot: ["chest"], under: () => pad([100, 150], [140, 150], 10), over: b => b.map(x => ball(x.h, 6)).join(""), frames: [{ hand: [204, 112] }, { hand: [128, 68] }] },
  "reverse-butterfly": { view: topView, label: "Von oben", hot: ["shoulder"], under: () => pad([104, 106], [136, 106], 10), over: b => b.map(x => ball(x.h, 6)).join(""), frames: [{ hand: [136, 66] }, { hand: [206, 122] }] },
  schulterdruecken: { view: frontView, hot: ["shoulder", "arm"], under: () => stool() + pad([120, 126], [120, 66], 34), over: b => b.map(x => grip(x.h, 90)).join(""), frames: [{ ...SIT, a: 42, f: -84 }, { ...SIT, a: -62, f: -98 }] },
  seitheben: { view: frontView, hot: ["shoulder"], over: b => b.map(x => ball(x.h, 7)).join(""), frames: [{ a: 80, f: 84 }, { a: 6, f: 10 }] },
  "face-pulls": { view: sideView, hot: ["shoulder"], under: j => rod([222, 20], [222, 171]) + cable([222, 46], j.hand), over: j => grip(j.hand, 90), frames: [{ ...STAND, foot: [116, 168], foot2: [92, 168], a: 0, f: -4, ka: 1 }, { ...STAND, foot: [116, 168], foot2: [92, 168], a: 0, f: -48, ka: -0.55 }] },
  schulterkreisen: { view: sideView, hot: ["shoulder"], loop: true, zoom: "60 0 100 75", over: () => `<path d="M156 40A10 10 0 0 0 136 40" fill="none" stroke="var(--ink)" stroke-width="2"/><path d="M131.500 35.500L136 41L141.500 36.500" fill="none" stroke="var(--ink)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`, frames: [[5, 1], [0, -6], [-5, 1], [0, 5]].map(([dx, dy]) => ({ ...STAND, a: 90, f: 86, dx, dy })) },
  rudern: { view: sideView, hot: ["back", "arm"], under: j => pad([62, 142], [108, 142]) + rod([84, 146], [84, 171]) + rod([222, 90], [222, 171]) + cable([222, 114], j.hand) + pad([168, 124], [174, 156], 6), over: j => grip(j.hand, 90), frames: [{ hip: [86, 128], t: -80, foot: [160, 146], a: 26, f: 10 }, { hip: [86, 128], t: -94, foot: [160, 146], a: 118, f: -8 }] },
  rueckenstrecker: { view: sideView, hot: ["back", "hip"], under: () => rod([64, 171], [134, 171]) + rod([110, 171], [118, 118]) + rod([64, 171], [72, 150]), mid: () => pad([108, 106], [126, 122], 12), frames: [{ hip: [114, 98], t: 48, l: 135, s: 135, ft: 50, cross: 1 }, { hip: [114, 98], t: -45, l: 135, s: 135, ft: 50, cross: 1 }] },
  rdl: { view: sideView, hot: ["thigh", "hip"], over: j => plate(j.hand, 14), frames: [{ ...STAND, a: 84, f: 88 }, { hip: [92, 95], t: -12, foot: [110, 168], a: 118, f: 116, n: -20 }] },
  kabelzug: { view: sideView, label: "Beispiel: Latziehen", hot: ["back", "arm"], under: j => pad([82, 140], [116, 140]) + rod([98, 144], [98, 171]) + rod([134, 6], [30, 6]) + rod([30, 6], [30, 171]) + cable([134, 8], j.hand), over: j => grip(j.hand, 0), frames: [{ hip: [100, 126], t: -88, foot: [142, 168], a: -52, f: -72 }, { hip: [100, 126], t: -98, foot: [142, 168], a: 84, f: -50 }] },
  bizeps: { view: sideView, hot: ["arm"], over: j => bell(j.hand, Math.atan2(j.hand[1] - j.el[1], j.hand[0] - j.el[0]) / RAD + 90), frames: [{ ...STAND, a: 90, f: 80 }, { ...STAND, a: 88, f: -58 }] },
  trizeps: { view: sideView, hot: ["arm"], under: j => rod([150, 6], [212, 6]) + rod([212, 6], [212, 171]) + cable([150, 8], j.hand), over: j => grip(j.hand, 90), frames: [{ ...STAND, t: -84, a: 88, f: -40 }, { ...STAND, t: -84, a: 90, f: 72 }] },
  "trizeps-ueberkopf": { view: sideView, hot: ["arm"], under: () => chair(106, 142, 92), over: j => bell(j.hand, 90), frames: [{ hip: [106, 128], t: -90, n: -90, foot: [142, 168], a: -62, f: 140 }, { hip: [106, 128], t: -90, n: -90, foot: [142, 168], a: -68, f: 268 }] },
  kniebeugen: { view: sideView, hot: ["thigh", "hip"], over: j => plate(go(j.sh, 200, 7), 14), frames: [{ ...STAND, a: 128, f: -62 }, { hip: [84, 134], t: -58, n: -72, foot: [110, 168], a: 150, f: -40 }] },
  kreuzheben: { view: sideView, hot: ["hip", "thigh", "back"], over: j => plate(j.hand, 20), frames: [{ hip: [84, 116], t: -34, n: -45, foot: [110, 168], a: 100, f: 99 }, { ...STAND, a: 84, f: 88 }] },
  "hip-thrust": { view: sideView, hot: ["hip"], under: () => pad([44, 140], [74, 140], 16) + rod([46, 148], [46, 171]) + rod([72, 148], [72, 171]), over: j => plate([j.hip[0] + 2, j.hip[1] - 14], 13), frames: [{ sh: [68, 124], t: 217, n: 236, foot: [150, 168], hand: [104, 142], eb: 1 }, { sh: [68, 126], t: 180, n: 215, foot: [150, 168], hand: [116, 113], eb: 1 }] },
  "glute-bridge": { view: sideView, hot: ["hip"], frames: [{ sh: [66, 158], t: 180, foot: [148, 168], a: 14, f: 0 }, { sh: [66, 158], t: 149, n: 180, foot: [148, 168], a: 14, f: 0 }] },
  "dead-bugs": { view: sideView, hot: ["back"], loop: true, frames: [["", ""], ["", 2], ["", ""], [2, ""]].map(([arm, leg], i) => { const p = { hip: [122, 158], t: 180, n: 180, a: -90, f: -90, a2: -90, f2: -90, l: -90, s: 0, l2: -90, s2: 0, ft: -70 }; return i === 1 ? { ...p, a: -165, f: -168, l2: -14, s2: -10 } : i === 3 ? { ...p, a2: -165, f2: -168, l: -14, s: -10 } : p; }) },
  planks: { view: sideView, label: "Halten", hot: ["back"], frames: [{ sh: [160, 136], t: -13, n: -6, l: 172, s: 172, ft: 72, a: 90, f: 0 }] },
  "side-plank": { view: sideView, faceless: true, hot: ["back"], frames: [{ sh: [160, 136], t: -28, n: -30, l: 177, s: 177, ft: 177, a: 90, f: 0, kf: 0.5, a2: 150, f2: 100 }, { sh: [160, 136], t: -16, n: -16, l: 166, s: 166, ft: 166, a: 90, f: 0, kf: 0.5, a2: 160, f2: 110 }] },
  "sit-ups": { view: sideView, hot: ["back"], frames: [{ hip: [116, 158], t: 180, foot: [156, 168], cross: 1 }, { hip: [116, 158], t: 238, foot: [156, 168], cross: 1 }] },
  pallof: { view: topView, label: "Von oben", hot: ["back"], under: b => cable([16, b[0].h[1]], [118, b[0].h[1]]) + rod([16, 40], [16, 160]), over: b => grip([120, b[0].h[1]], 90), frames: [{ hand: [124, 102] }, { hand: [124, 70] }] },
  "chin-tucks": { view: sideView, hot: [], zoom: "60 0 100 75", over: j => arrow([152, j.head[1]], [138, j.head[1]]), frames: [{ ...STAND, a: 90, f: 86, hx: 9, hy: 1 }, { ...STAND, a: 90, f: 86, hx: -2, hy: -1 }] },
  "wall-angels": { view: frontView, hot: ["shoulder"], under: () => `<rect x="30" y="-14" width="180" height="186" fill="var(--track)" opacity=".35"/>`, frames: [{ a: 32, f: -84 }, { a: -46, f: -72 }] },
  bws: { view: sideView, hot: ["back"], under: () => chair(106, 142, 98), frames: [{ hip: [106, 128], t: -84, n: -62, foot: [142, 168], nape: 1 }, { hip: [106, 128], t: -106, n: -118, foot: [142, 168], nape: 1 }] },
  kindhaltung: { view: sideView, label: "Halten", hot: ["back"], frames: [{ hip: [82, 145], t: -84, n: -84, l: 20, s: 178, ft: 178, a: 70, f: 30 }, { hip: [82, 145], t: 4, n: 26, l: 20, s: 178, ft: 178, a: 34, f: 4 }] },
  dehnung: { view: sideView, label: "Halten", hot: ["thigh"], frames: [{ hip: [106, 126], t: -90, l: 90, s: 178, ft: 178, foot2: [150, 168], a: 118, f: 20 }, { hip: [120, 130], t: -90, l: 114, s: 178, ft: 178, foot2: [150, 168], a: 118, f: 20 }] },
};
// How to do it: the steps, and what to watch.
const HOW = {
  "incline-bank": ["Bank auf etwa 30 Grad. Schulterblätter nach hinten unten ziehen, Füße fest am Boden.", "Stange kontrolliert zur oberen Brust senken, Ellbogen schräg am Körper statt weit außen.", "Hochdrücken und kurz vor der Streckung stoppen.", "Handgelenke gerade halten, die Schultern nicht nach vorn ziehen."],
  "incline-kh": ["Bank auf etwa 30 Grad, Hanteln neutral halten, die Handflächen zeigen zueinander.", "Langsam neben die obere Brust senken.", "Hochdrücken, die Ellbogen bleiben oben leicht gebeugt.", "Kein Lockout, Handgelenke gerade."],
  "floor-press": ["Auf den Rücken legen, Füße aufstellen, Hanteln über der Brust halten.", "Senken, bis die Oberarme den Boden sanft berühren.", "Kurz halten, dann hochdrücken und vor der Streckung stoppen.", "Die Ellbogen nicht auf den Boden fallen lassen."],
  wadenheben: ["Aufrecht stehen, Füße hüftbreit, die Unterarme oder Fingerspitzen leicht an der Wand.", "Langsam auf die Fußballen drücken, so hoch es geht.", "Oben kurz halten, dann langsam senken.", "Nicht wippen. Die Knie bleiben fast gestreckt."],
  zehenheben: ["Mit dem Rücken an die Wand lehnen, die Füße etwa einen Schritt davor.", "Die Zehen und den Vorfuß hochziehen, die Fersen bleiben am Boden.", "Oben kurz halten, dann langsam senken.", "Je weiter die Füße vorn stehen, desto schwerer wird es."],
  handgelenk: ["Hinsetzen, den Unterarm auf Oberschenkel oder Tisch legen, die Hand ragt über die Kante. Der Daumen zeigt nach oben.", "Die Hand langsam Richtung Daumen heben.", "Langsam senken. Fang ohne Gewicht an.", "Bei Kribbeln, Taubheit oder Schmerz sofort aufhören. Halten die Beschwerden an, lass sie ärztlich klären."],
  schulterheben: ["Aufrecht stehen, leichte Hanteln neben dem Körper, die Handflächen zeigen zueinander.", "Schultern gerade nach oben ziehen.", "Oben kurz halten, langsam senken.", "Nicht kreisen, den Kopf gerade halten. Bei Nackenschmerz lieber weglassen."],
  butterfly: ["Rücken und Kopf an das Polster, Griffe auf Brusthöhe.", "Arme mit leicht gebeugten Ellbogen vor der Brust zusammenführen.", "Langsam öffnen, bis du eine leichte Dehnung spürst.", "Schultern unten lassen, nicht zu weit nach hinten öffnen."],
  "reverse-butterfly": ["Brust an das Polster, Griffe auf Schulterhöhe.", "Arme mit leicht gebeugten Ellbogen nach außen führen.", "Schulterblätter zusammenziehen, dann langsam zurück.", "Nicht mit Schwung arbeiten, die Schultern nicht hochziehen."],
  schulterdruecken: ["Rücken ans Polster, Griffe etwa auf Schulterhöhe, möglichst neutral greifen.", "Nach oben drücken und vor der Streckung stoppen.", "Langsam bis auf Schulterhöhe senken.", "Kein Hohlkreuz, Handgelenke über den Ellbogen."],
  seitheben: ["Aufrecht stehen, Hanteln neben dem Körper, Ellbogen leicht gebeugt.", "Arme seitlich bis knapp unter Schulterhöhe heben.", "Langsam senken.", "Nicht schwingen, die Schultern nicht zu den Ohren ziehen."],
  "face-pulls": ["Kabel etwa auf Gesichtshöhe, Seil neutral greifen, einen Schritt zurück.", "Zum Gesicht ziehen, die Ellbogen gehen nach außen und hinten.", "Schulterblätter zusammenziehen, langsam zurück.", "Wenig Gewicht, nicht ins Hohlkreuz gehen."],
  schulterkreisen: ["Aufrecht stehen oder sitzen, Arme locker hängen lassen.", "Schultern nach vorn, hoch, nach hinten und nach unten führen.", "Langsam und groß kreisen, ruhig weiteratmen.", "Den Nacken locker lassen."],
  rudern: ["Aufrecht sitzen, Füße an die Stütze, Knie leicht gebeugt, neutral greifen.", "Griff zum Bauch ziehen, Ellbogen nah am Körper.", "Schulterblätter zusammenziehen, dann langsam vorlassen.", "Den Oberkörper nicht vor und zurück schwingen."],
  rueckenstrecker: ["Polster knapp unter dem Hüftknochen, damit du frei beugen kannst.", "Mit geradem Rücken aus der Hüfte nach unten beugen.", "Hoch, bis Oberkörper und Beine eine Linie bilden.", "Oben nicht überstrecken, kein Schwung."],
  rdl: ["Aufrecht stehen, Gewicht vor den Oberschenkeln, Knie leicht gebeugt.", "Hüfte weit nach hinten schieben, das Gewicht nah an den Beinen führen.", "Bei Dehnung hinten im Oberschenkel stoppen, dann die Hüfte nach vorn bringen.", "Der Rücken bleibt gerade, die Knie beugen kaum weiter."],
  kabelzug: ["Oberschenkel fixieren, möglichst neutral greifen, Brust heben.", "Griff zur oberen Brust ziehen, Ellbogen nach unten und hinten.", "Langsam nach oben führen.", "Nicht hinter den Nacken ziehen, nicht zurückschaukeln."],
  bizeps: ["Aufrecht stehen, neutral greifen, die Daumen zeigen nach vorn.", "Unterarme heben, die Ellbogen bleiben am Körper.", "Langsam senken, ohne unten durchzustrecken.", "Handgelenke gerade halten, nicht schwingen."],
  trizeps: ["Am Kabelzug stehen, Seil neutral greifen, Ellbogen am Körper.", "Nach unten drücken und vor der Streckung stoppen.", "Langsam zurück, bis die Unterarme leicht über der Waagerechten sind.", "Die Ellbogen wandern nicht nach vorn."],
  "trizeps-ueberkopf": ["Aufrecht sitzen, am besten mit Lehne. Eine Hantel mit beiden Händen über den Kopf nehmen, die Handflächen zeigen zueinander.", "Nur die Unterarme beugen und das Gewicht langsam hinter den Kopf senken.", "Bei leichter Dehnung stoppen, dann nach oben strecken und kurz vor der Streckung anhalten.", "Die Ellbogen bleiben vorn und eng, kein Hohlkreuz. Fang leicht an, und bei Schmerz in Schulter oder Ellbogen lieber lassen."],
  kniebeugen: ["Füße etwa schulterbreit, Zehen leicht nach außen, Rumpf anspannen.", "Hüfte nach hinten und unten, die Knie folgen den Zehen.", "So tief, wie der Rücken gerade bleibt, dann hochdrücken.", "Die Fersen bleiben am Boden, die Knie fallen nicht nach innen."],
  kreuzheben: ["Füße hüftbreit, Stange über der Mitte des Fußes, Hüfte zurück, Brust heben.", "Rumpf anspannen und den Boden wegdrücken.", "Stange nah am Körper führen, oben aufrecht stehen, kontrolliert ablassen.", "Nie mit rundem Rücken heben, die Arme bleiben lang."],
  "hip-thrust": ["Schulterblätter an die Bankkante, Gewicht gepolstert auf der Hüfte.", "Über die Fersen drücken, bis Rumpf und Oberschenkel eine Linie bilden.", "Oben das Gesäß kurz anspannen, langsam senken.", "Kinn leicht zur Brust, kein Hohlkreuz."],
  "glute-bridge": ["Auf den Rücken legen, Füße hüftbreit nah am Gesäß aufstellen.", "Becken heben, bis Schultern, Hüfte und Knie eine Linie bilden.", "Kurz halten, langsam senken.", "Aus dem Gesäß drücken, nicht aus dem unteren Rücken."],
  "dead-bugs": ["Auf den Rücken legen, Arme nach oben, Hüfte und Knie je 90 Grad.", "Einen Arm und das gegenüberliegende Bein langsam strecken und tief absenken.", "Zurück zur Mitte, dann die andere Seite.", "Der untere Rücken bleibt am Boden. Hebt er ab, geh weniger tief."],
  planks: ["Auf die Unterarme stützen, Ellbogen unter den Schultern.", "Körper vom Kopf bis zu den Fersen in einer Linie halten.", "Bauch und Gesäß anspannen, ruhig weiteratmen.", "Die Hüfte weder durchhängen lassen noch hochschieben."],
  "side-plank": ["Seitlich auf den Unterarm stützen, Ellbogen unter der Schulter.", "Hüfte heben, bis der Körper eine Linie bildet.", "Halten und ruhig atmen, dann die Seite wechseln.", "Auf dem Unterarm stützen, nicht auf der Hand."],
  "sit-ups": ["Auf den Rücken legen, Knie gebeugt, Arme vor der Brust.", "Oberkörper langsam aufrollen, Wirbel für Wirbel.", "Kontrolliert wieder abrollen.", "Nicht am Kopf ziehen, kein Schwung."],
  pallof: ["Seitlich zum Kabel stehen, Griff mit beiden Händen vor der Brust.", "Gerade nach vorn drücken, der Oberkörper dreht nicht mit.", "Kurz halten, zurück zur Brust, dann die Seite wechseln.", "Ellbogen leicht gebeugt lassen, das Becken bleibt gerade."],
  "chin-tucks": ["Aufrecht sitzen oder stehen, geradeaus schauen.", "Kinn waagerecht nach hinten schieben, der Nacken wird lang.", "Etwa 5 Sekunden halten, dann lösen.", "Den Kopf nicht nach unten nicken. Es soll nicht weh tun."],
  "wall-angels": ["Rücken an die Wand, Füße etwas davor, Arme gebeugt wie ein W.", "Arme an der Wand langsam nach oben zum Y schieben.", "Langsam zurück, die Schulterblätter nach unten ziehen.", "Der untere Rücken bleibt nah an der Wand. Nur so hoch, wie es ohne Schmerz geht."],
  bws: ["Auf einen Stuhl setzen, die Lehne endet unter den Schulterblättern.", "Hände stützen den Hinterkopf, Ellbogen nach vorn.", "Brustkorb über die Lehne nach hinten strecken, ausatmen, zurück.", "Die Bewegung kommt aus der Brustwirbelsäule, nicht aus dem unteren Rücken."],
  kindhaltung: ["Auf die Fersen setzen, Knie etwa hüftbreit oder weiter.", "Oberkörper langsam nach vorn ablegen, Arme lang nach vorn strecken.", "Stirn ablegen oder ein Kissen darunterlegen. Etwa 30 Sekunden ruhig in den Rücken atmen.", "Zwickt es im Knie, leg eine Decke zwischen Po und Fersen oder lass die Übung weg."],
  dehnung: ["Halbkniestand, hinteres Knie weich lagern.", "Gesäß anspannen, das Becken nach vorn schieben, bis es vorn in der Hüfte zieht.", "Etwa 30 Sekunden halten, dann die Seite wechseln. Für den Quadrizeps zusätzlich die hintere Ferse zum Gesäß führen.", "Kein Hohlkreuz, aufrecht bleiben."],
};
const TAUGHT = MY_ALONE; // no drawing and no steps from us
const still = (id, i) => { const x = DRAW[id]; return `<svg viewBox="${x.zoom || "0 -14 240 192"}" aria-hidden="true">${x.view === topView || x.zoom ? "" : FLOOR}${x.view(x.frames[i], x)}</svg>`; };
// The pose at a time: from one frame to the next in 1.3 s, with a rest of 0.5 s at each.
const poseAt = (x, ms) => { const n = x.frames.length, step = x.loop ? 900 : 1300, rest = x.loop ? 0 : 500, all = step + rest, i = Math.floor(ms / all) % n, u = Math.max(0, (ms % all - rest) / step), e = (1 - Math.cos(Math.PI * u)) / 2; return mix(x.frames[i], x.frames[(i + 1) % n], e); };
