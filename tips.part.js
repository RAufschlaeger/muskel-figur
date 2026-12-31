// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
// WHEN TO TAKE common food supplements, in our own words. Sources: docs/QUELLEN.md. eat: when, and with food or not, gap: time in between. never and care are the rest: they only show after a tap.
// These are leaflets, the same for everybody. The app must not judge what a person takes (interactions, doses): software that does is a medical device in the EU. Only rules that a person wrote down for themselves are compared (docs/EIGENE-DATEN.md).
const TIPS = {
  d3k2: { eat: "Zu einer Mahlzeit mit etwas Fett. Die Uhrzeit ist egal.", gap: [], never: ["Vitamin K und Gerinnungshemmer (Cumarine): nur mit dem Arzt"], care: ["Das BfR rät zu höchstens 20 µg (800 IE) D3 und 25 µg K2 am Tag. Mehr nur ärztlich begleitet.", "Zähle D3 aus anderen Präparaten mit."] },
  omega3: { eat: "Zu einer Mahlzeit, das ist meist besser verträglich. Die Uhrzeit ist egal.", gap: [], never: ["Blutverdünner: nur nach Rücksprache"], care: ["Höchstens 1,5 g Omega-3 am Tag aus allen Quellen.", "Bei einer Herzerkrankung vorher den Arzt fragen: Hohe Dosen können Vorhofflimmern begünstigen."] },
  b12: { eat: "Mit oder ohne Essen. Eine feste Uhrzeit gibt es nicht.", gap: [], never: [], care: ["Das BfR rät zu höchstens 25 µg am Tag, außer der Arzt gibt dir mehr."] },
  b1: { eat: "Mit oder ohne Essen. Eine feste Uhrzeit gibt es nicht.", gap: [], never: [], care: ["Ist es ein B-Komplex? Sieh nach, was noch darin steckt, und zähle es mit."] },
  zink: { eat: "1 Std. vor oder 2 Std. nach dem Essen. Wird dir übel, nimm es zu einer kleinen Mahlzeit.",
    gap: ["Getrennt von Eisen, Calcium und Kupfer", "Nicht zusammen mit Kaffee, schwarzem Tee und Vollkorn: Sie bremsen die Aufnahme", "Getrennt von Selen und Magnesium: vorsorglich, kein Muss"], never: [],
    care: ["Höchstens 6,5 mg am Tag als Nahrungsergänzung. Dauerhaft zu viel führt zu Kupfermangel."] },
  eisen: { eat: "Möglichst nüchtern.", gap: ["Getrennt von Kaffee, Tee und Milchprodukten: Sie hemmen die Aufnahme", "Getrennt von Zink und Calcium"], never: [],
    care: ["Männer, Schwangere und Frauen nach der Menopause: nur nach Rücksprache mit dem Arzt.", "Höchstens 6 mg am Tag als Nahrungsergänzung, außer der Arzt gibt dir mehr.", "Vitamin C verbessert die Aufnahme, zum Beispiel aus Obst."] },
  calcium: { eat: "Am einfachsten zu einer Mahlzeit. Eine feste Uhrzeit gibt es nicht.", gap: ["Getrennt von Eisen und Zink"], never: [],
    care: ["Höchstens 500 mg am Tag aus allen Präparaten zusammen. Mehr kann zu Nierensteinen führen.", "Meist reicht das Essen: Milchprodukte, grünes Gemüse, calciumreiches Mineralwasser."] },
  vitaminc: { eat: "Am einfachsten zu einer Mahlzeit. Eine feste Uhrzeit gibt es nicht.", gap: [], never: [],
    care: ["Höchstens 250 mg am Tag als Nahrungsergänzung.", "1 bis 2 Stück Obst decken den Bedarf schon.", "Hattest du Nierensteine oder arbeiten deine Nieren schlechter, frag vorher den Arzt."] },
  kreatin: { eat: "Mit oder ohne Essen, die Uhrzeit ist egal.", gap: [], never: [], care: ["3 g am Tag reichen, auch an Tagen ohne Training.", "Trink genug.", "Bei Nierenproblemen nur mit dem Arzt."] },
  protein: { eat: "Jederzeit, auch als Teil einer Mahlzeit.", gap: ["Am besten nicht zusammen mit Zink"], never: [], care: ["Prüfe die Zutaten: Manche Pulver enthalten Zink, Magnesium oder Vitamine. Zähle sie mit."] },
  selen: { eat: "Zum Essen oder dazwischen.", gap: ["Getrennt von Zink und Magnesium: vorsorglich, kein Muss"], never: ["Kein zweites Präparat mit Selen, zum Beispiel ein Multivitamin"], care: ["Höchstens 40 µg am Tag als Nahrungsergänzung, außer der Arzt gibt dir mehr."] },
  magnesium: { eat: "Zum Essen, am besten auf 2 Mahlzeiten verteilt. Eine feste Uhrzeit gibt es nicht.", gap: ["Getrennt von Zink und Selen: vorsorglich, kein Muss"], never: [], care: ["Höchstens 250 mg am Tag als Nahrungsergänzung.", "Durchfall heißt meist: zu viel auf einmal.", "Bei Nierenproblemen nur mit dem Arzt."] },
};
const ASK_FIRST = "Nimmst du Medikamente? Frag in der Apotheke, ob das zusammenpasst und welcher Abstand nötig ist.";
const kindOfMed = m => (TIPS[m.id] ? m.id : Object.keys(SAME).find(k => SAME[k].test(m.name || "")));
// The first number with a unit, in µg. IE only counts for vitamin D.
const inMicro = (text, id) => { const a = String(text || "").match(/(\d+(?:[.,]\d+)?)\s*(mg|µg|μg|ug|mcg|g|i\.?\s?e\.?|iu)(?![a-z])/i); if (!a) return null; const n = parseFloat(/^\d{1,3}\.\d{3}$/.test(a[1]) ? a[1].replace(".", "") : a[1].replace(",", ".")), u = a[2].toLowerCase(); return u === "g" ? n * 1e6 : u === "mg" ? n * 1000 : /^i/.test(u) ? (id === "d3k2" ? n / 40 : null) : n; };
// Own limits: { zink: "10 mg" }, by id or kind.
const limitOf = m => MY_LIMITS[m.id] || MY_LIMITS[kindOfMed(m)] || "", tooMuch = m => { const most = inMicro(limitOf(m), kindOfMed(m)), n = most && inMicro(m.amount, kindOfMed(m)); return !!n && n > most * 1.001; };
for (const [id, t] of Object.entries(MY_TIPS)) TIPS[id] = { eat: "", gap: [], never: [], care: [], ...t };
// A remedy that the person typed in is known by its name.
const SAME = { d3k2: /\bd\s?3\b|vitamin\s*d\b|\bk\s?2\b/i, omega3: /omega|fischöl/i, b12: /\bb\s?12\b|cobalamin/i, b1: /\bb\s?1\b|thiamin/i, zink: /zink/i, eisen: /\beisen\b|ferrum/i, calcium: /[ck]al[cz]ium/i, vitaminc: /vitamin\s*c\b|ascorbin/i, kreatin: /[kc]reatin/i, protein: /protein|eiweiß|whey/i, selen: /selen/i, magnesium: /magnesium/i };
// Own pairs that need time in between, in minutes.
const APART = MY_APART;
const together = (a, b) => a.every > 1 || b.every > 1 || (a.days ?? 127) & (b.days ?? 127), hours = min => (min % 60 ? `${Math.floor(min / 60)}:${two(min % 60)}` : min / 60) + " Std.";
// What the person's own rules say about an amount: a quiet line where it is typed in.
const amountHint = m => (tipOf(m)?.unit === "µg" && /\d\s*mg\b/i.test(m.amount || "") ? "Dieses Mittel wird in µg angegeben, nicht in mg. Sieh auf der Packung nach." : tooMuch(m) ? `Das ist mehr als dein eigener Höchstwert (${limitOf(m)}). Hat dein Arzt die Menge festgelegt, gilt sie.` : "");
// How far apart two remedies are in the plan, for the pairs that the person wrote down.
const spaces = id => APART.map(([x, y, min]) => { const a = med(x), b = med(y); if (!a || !b || !together(a, b) || id && x !== id && y !== id) return ""; const d = Math.abs(a.time - b.time), gap = Math.min(d, 1440 - d); return `${id ? (x === id ? b : a).name : a.name + " und " + b.name}: ${hours(gap)}${gap < min ? `, gewünscht sind ${hours(min)}` : ""}`; }).filter(Boolean);
const points = (title, l) => (l.length ? `<div class="card" style="display:block"><b>${esc(title)}</b><ul class="points">${l.map(t => `<li>${esc(t)}</li>`).join("")}</ul></div>` : "");
const tipPages = {
  medinfo() {
    const m = med(ui.medinfo), t = m && tipOf(m);
    if (!t) return tipPages.medrules();
    return `<div class="page">${backTop(esc(m.name))}<p class="soft">${m.amount ? esc(m.amount) + ", " : ""}${hm(m.time)} Uhr in deinem Plan</p>${points("Wann", [t.eat].filter(Boolean))}${points("Abstand", t.gap)}${points("Abstand in deinem Plan", spaces(m.id))}
      ${ui.medmore ? `${points("Nicht zusammen", t.never)}${points("Beachten", [...t.care, ...(t.blood ? ["Vor einer Blutabnahme sagen. " + t.blood] : []), ...(MY_TIPS[m.id] ? [] : [ASK_FIRST])])}` : '<button class="second" data-do="medmore">Weitere Hinweise</button>'}
      <button class="second" data-do="medrules">Alle Mittel zeigen</button><p class="soft small">Allgemeine Angaben. Deine Verordnung und die Packungsbeilage gehen vor.</p></div>`;
  },
  medrules() {
    const mine = H.meds.filter(tipOf).sort((a, b) => a.time - b.time);
    return `<div class="page">${backTop("Wann einnehmen")}
      ${mine.length ? "" : '<p class="soft">Für häufige Nahrungsergänzungsmittel erklärt die App hier, wann du sie am besten nimmst. Trag sie im Plan mit ihrem Namen ein, zum Beispiel Eisen oder Magnesium.</p>'}<div>${mine.map(m => `<button class="row" data-do="medinfo" data-id="${m.id}"><span class="soft" style="width:44px;align-self:flex-start">${hm(m.time)}</span><span class="grow"><b>${esc(m.name)}</b><div class="soft">${[tipOf(m).eat, ...tipOf(m).gap].filter(Boolean).map(esc).join("<br>")}</div></span><span class="soft">${icon("next")}</span></button>`).join("")}</div>
      ${points("Abstände in deinem Plan", spaces())}
      <p class="soft small">Die Uhrzeiten sind Vorschläge aus deinem Plan. Die App prüft weder Wechselwirkungen noch Mengen. Das macht die Apotheke: Zeig dort deine Liste, auch bei rezeptfreien Mitteln. Verordnung und Packungsbeilage gehen vor.</p></div>`;
  },
};
const tipActs = { medinfo(d) { ui.medinfo = d.id; ui.medmore = false; render(); }, medmore() { ui.medmore = true; render(); }, medrules() { ui.medinfo = null; ui.medrules = true; render(); } };
