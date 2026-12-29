// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
// WHAT TO MIND with common food supplements, in our own words. Sources: docs/QUELLEN.md. eat: with food?, gap: time in between, never: not together, care: the rest.
// These are leaflets, the same for everybody. The app must not judge what a person takes (interactions, doses): software that does is a medical device in the EU. Only rules that a person wrote down for themselves are compared (docs/EIGENE-DATEN.md).
const TIPS = {
  d3k2: { eat: "Zu einer Mahlzeit mit etwas Fett.", gap: [], never: ["Vitamin K und Gerinnungshemmer (Cumarine): nur mit dem Arzt"], care: ["Das BfR rät zu höchstens 20 µg (800 IE) D3 und 25 µg K2 am Tag. Mehr nur ärztlich begleitet.", "Zähle D3 aus anderen Präparaten mit."] },
  omega3: { eat: "Zu einer Mahlzeit, das ist meist besser verträglich.", gap: [], never: ["Blutverdünner: nur nach Rücksprache"], care: ["Höchstens 1,5 g Omega-3 am Tag aus allen Quellen.", "Bei einer Herzerkrankung vorher den Arzt fragen: Hohe Dosen können Vorhofflimmern begünstigen."] },
  b12: { eat: "Mit oder ohne Essen.", gap: [], never: [], care: ["Das BfR rät zu höchstens 25 µg am Tag, außer der Arzt gibt dir mehr."] },
  b1: { eat: "Mit oder ohne Essen.", gap: [], never: [], care: ["Ist es ein B-Komplex? Sieh nach, was noch darin steckt, und zähle es mit."] },
  zink: { eat: "1 Std. vor oder 2 Std. nach dem Essen. Wird dir übel, nimm es zu einer kleinen Mahlzeit.",
    gap: ["Getrennt von Eisen, Calcium und Kupfer", "Getrennt von Selen und Magnesium: vorsorglich, kein Muss"], never: ["Kaffee, schwarzer Tee und Vollkorn: Sie bremsen die Aufnahme"],
    care: ["Höchstens 6,5 mg am Tag als Nahrungsergänzung. Dauerhaft zu viel führt zu Kupfermangel."] },
  eisen: { eat: "Möglichst nüchtern.", gap: ["Getrennt von Kaffee, Tee und Milchprodukten: Sie hemmen die Aufnahme", "Getrennt von Zink und Calcium"], never: [],
    care: ["Männer, Schwangere und Frauen nach der Menopause: nur nach Rücksprache mit dem Arzt.", "Höchstens 6 mg am Tag als Nahrungsergänzung, außer der Arzt gibt dir mehr.", "Vitamin C verbessert die Aufnahme, zum Beispiel aus Obst."] },
  calcium: { eat: "Eine feste Regel gibt es nicht. Richte dich nach der Packung.", gap: ["Getrennt von Eisen und Zink"], never: [],
    care: ["Höchstens 500 mg am Tag aus allen Präparaten zusammen. Mehr kann zu Nierensteinen führen.", "Meist reicht das Essen: Milchprodukte, grünes Gemüse, calciumreiches Mineralwasser."] },
  vitaminc: { eat: "Eine feste Regel gibt es nicht. Richte dich nach der Packung.", gap: [], never: [],
    care: ["Höchstens 250 mg am Tag als Nahrungsergänzung.", "1 bis 2 Stück Obst decken den Bedarf schon.", "Hattest du Nierensteine oder arbeiten deine Nieren schlechter, frag vorher den Arzt."] },
  kreatin: { eat: "Mit oder ohne Essen, die Uhrzeit ist egal.", gap: [], never: [], care: ["3 g am Tag reichen, auch an Tagen ohne Training.", "Trink genug.", "Bei Nierenproblemen nur mit dem Arzt."] },
  protein: { eat: "Jederzeit, auch als Teil einer Mahlzeit.", gap: ["Am besten nicht zusammen mit Zink"], never: [], care: ["Prüfe die Zutaten: Manche Pulver enthalten Zink, Magnesium oder Vitamine. Zähle sie mit."] },
  selen: { eat: "Zum Essen oder dazwischen.", gap: ["Getrennt von Zink und Magnesium: vorsorglich, kein Muss"], never: ["Kein zweites Präparat mit Selen, zum Beispiel ein Multivitamin"], care: ["Höchstens 40 µg am Tag als Nahrungsergänzung, außer der Arzt gibt dir mehr."] },
  magnesium: { eat: "Zum Essen, das ist meist verträglicher.", gap: ["Getrennt von Zink und Selen: vorsorglich, kein Muss"], never: [], care: ["Höchstens 250 mg am Tag als Nahrungsergänzung, am besten auf 2 Portionen verteilt.", "Durchfall heißt meist: zu viel auf einmal.", "Bei Nierenproblemen nur mit dem Arzt."] },
};
const ASK_FIRST = "Nimmst du Medikamente? Frag in der Apotheke, ob das zusammenpasst und welcher Abstand nötig ist.";
// WHAT A DAY'S PORTION MAY BE for healthy adults, as an addition to food. day: the guide, need: what the body needs from all sources. Never for medicines, and none for iron: most people should ask first.
const AMOUNTS = {
  d3k2: { day: "20 µg D3 (800 IE), bis 25 µg K2", need: "20 µg Vitamin D am Tag, wenn die Haut kaum Sonne bekommt, also vor allem im Winter." },
  omega3: { day: "250 mg EPA + DHA", need: "250 mg EPA + DHA am Tag. Mit 1 bis 2 Portionen Fisch pro Woche brauchst du keine Kapsel. Auf der Packung zählt EPA + DHA, nicht das Fischöl." },
  b12: { day: "4 bis 25 µg", need: "4 µg am Tag. Mit Fleisch, Fisch, Milch und Eiern ist das meist gedeckt." },
  b1: { day: "1,2 mg", need: "Bedarf insgesamt: Männer 1,2 mg, Frauen 1,0 mg am Tag. Mehr bringt Gesunden nichts." },
  zink: { day: "bis 6,5 mg", need: "Bedarf insgesamt: Männer 11 bis 16 mg, Frauen 7 bis 10 mg am Tag. Den größten Teil liefert das Essen." },
  calcium: { day: "bis 500 mg", need: "Bedarf insgesamt: 1.000 mg am Tag. Den größten Teil sollte das Essen liefern." },
  vitaminc: { day: "bis 250 mg", need: "Bedarf insgesamt: Männer 110 mg, Frauen 95 mg am Tag. Das deckt meist schon das Essen." },
  kreatin: { day: "3 g", need: "Kein Bedarf über das Essen. 3 g täglich wirken nur zusammen mit regelmäßigem Krafttraining." },
  protein: { day: "1 Portion, etwa 20 g Protein", need: "Nur, wenn das Essen nicht reicht." },
  selen: { day: "bis 40 µg", need: "Bedarf insgesamt: Männer 70 µg, Frauen 60 µg am Tag. Einen Teil liefert das Essen." },
  magnesium: { day: "bis 250 mg", need: "Bedarf insgesamt: Männer 350 mg, Frauen 300 mg am Tag. Den Rest liefert das Essen. Verteile die Menge auf 2 Portionen." },
};
const kindOfMed = m => (TIPS[m.id] ? m.id : Object.keys(SAME).find(k => SAME[k].test(m.name || "")));
const guide = m => AMOUNTS[kindOfMed(m)];
// 0.8 g protein for each kg are enough for most; from 5 hours of sport a week 1.2 to 2.0 g.
const needOf = m => { const g = guide(m), kg = H.weights[0]?.kg; return !g ? "" : kindOfMed(m) !== "protein" ? g.need : `${g.need} ${kg ? `Bei ${kilo(kg)} kg sind es insgesamt etwa ${Math.round(kg * 0.8)} g Protein am Tag, ab 5 Stunden Sport pro Woche ${Math.round(kg * 1.2)} bis ${Math.round(kg * 2)} g.` : "Insgesamt etwa 0,8 g Protein je kg Körpergewicht am Tag, ab 5 Stunden Sport pro Woche 1,2 bis 2,0 g."}`; };
const amountOf = m => m.amount || (guide(m) ? "Richtwert: " + guide(m).day : "");
// The first number with a unit, in µg. IE only counts for vitamin D.
const inMicro = (text, id) => { const a = String(text || "").match(/(\d+(?:[.,]\d+)?)\s*(mg|µg|μg|ug|mcg|g|i\.?\s?e\.?|iu)(?![a-z])/i); if (!a) return null; const n = parseFloat(/^\d{1,3}\.\d{3}$/.test(a[1]) ? a[1].replace(".", "") : a[1].replace(",", ".")), u = a[2].toLowerCase(); return u === "g" ? n * 1e6 : u === "mg" ? n * 1000 : /^i/.test(u) ? (id === "d3k2" ? n / 40 : null) : n; };
// Own limits: { zink: "10 mg" }, by id or kind.
const limitOf = m => MY_LIMITS[m.id] || MY_LIMITS[kindOfMed(m)] || "", tooMuch = m => { const most = inMicro(limitOf(m), kindOfMed(m)), n = most && inMicro(m.amount, kindOfMed(m)); return !!n && n > most * 1.001; };
for (const [id, t] of Object.entries(MY_TIPS)) TIPS[id] = { eat: "", gap: [], never: [], care: [], ...t };
// A remedy that the person typed in is known by its name.
const SAME = { d3k2: /\bd\s?3\b|vitamin\s*d\b|\bk\s?2\b/i, omega3: /omega|fischöl/i, b12: /\bb\s?12\b|cobalamin/i, b1: /\bb\s?1\b|thiamin/i, zink: /zink/i, eisen: /\beisen\b|ferrum/i, calcium: /[ck]al[cz]ium/i, vitaminc: /vitamin\s*c\b|ascorbin/i, kreatin: /[kc]reatin/i, protein: /protein|eiweiß|whey/i, selen: /selen/i, magnesium: /magnesium/i };
// Own pairs that need time in between, in minutes.
const APART = MY_APART, OWN_RULES = !!(APART.length || Object.keys(MY_LIMITS).length || Object.keys(MY_TIPS).length);
const together = (a, b) => a.every > 1 || b.every > 1 || (a.days ?? 127) & (b.days ?? 127), hours = min => (min % 60 ? `${Math.floor(min / 60)}:${two(min % 60)}` : min / 60) + " Std.";
const clashes = () => {
  const out = [];
  for (const [x, y, min] of APART) { const a = med(x), b = med(y), d = a && b && Math.abs(a.time - b.time); if (a && b && together(a, b) && Math.min(d, 1440 - d) < min) out.push(`${a.name} und ${b.name}: ${hours(Math.min(d, 1440 - d))} Abstand statt ${hours(min)}`); }
  for (const m of H.meds) if (tipOf(m)?.unit === "µg" && /\d\s*mg\b/i.test(m.amount || "")) out.push(`${m.name} wird in µg angegeben, nicht in mg. Prüfe die Menge auf der Packung.`);
  for (const m of H.meds) if (tooMuch(m)) out.push(`${m.name}, ${m.amount}: mehr als dein eigener Höchstwert (${limitOf(m)}). Hat dein Arzt die Menge festgelegt, gilt sie.`);
  return out;
};
const points = (title, l) => (l.length ? `<div class="card" style="display:block"><b>${esc(title)}</b><ul class="points">${l.map(t => `<li>${esc(t)}</li>`).join("")}</ul></div>` : "");
const tipPages = {
  medinfo() {
    const m = med(ui.medinfo), t = m && tipOf(m);
    if (!t) return tipPages.medrules();
    return `<div class="page">${backTop(esc(m.name))}${m.amount ? `<p class="soft">${esc(m.amount)}, Vorschlag ${hm(m.time)}</p>` : ""}${guide(m) ? points("Menge am Tag", ["Richtwert zur Ergänzung: " + guide(m).day, needOf(m)]) : ""}${points("Essen", [t.eat])}${points("Abstand", t.gap)}${points("Nicht zusammen", t.never)}${points("Beachten", [...t.care, ...(MY_TIPS[m.id] ? [] : [ASK_FIRST])])}
      <button class="second" data-do="medrules">Alle Regeln zeigen</button><p class="soft small">Allgemeine Hinweise. Deine Verordnung und die Packungsbeilage gehen vor.</p></div>`;
  },
  medrules() {
    const mine = H.meds.filter(tipOf).sort((a, b) => a.time - b.time), has = id => med(id), bad = clashes(), apart = APART.filter(([a, b]) => has(a) && has(b)).map(([a, b, min]) => `${med(a).name} und ${med(b).name}: ${hours(min)}`);
    return `<div class="page">${backTop("Was du beachten musst")}${bad.length ? `<div class="card alert" style="display:block"><b>Nach deinen eigenen Regeln prüfen</b><ul class="points">${bad.map(t => `<li>${esc(t)}</li>`).join("")}</ul></div>` : ""}
      ${points("Deine eigenen Abstände", apart)}
      ${mine.map(m => tipOf(m).card).filter(Boolean).map(([title, l]) => points(title, l)).join("")}
      ${points("Vor jeder Blutabnahme sagen", mine.map(m => tipOf(m).blood).filter(Boolean))}
      ${mine.length ? "<h3>Mit Essen oder ohne?</h3>" : '<p class="soft">Für häufige Nahrungsergänzungsmittel zeigt die App hier Hinweise. Trag sie im Plan mit ihrem Namen ein, zum Beispiel Eisen oder Magnesium.</p>'}<div>${mine.map(m => `<button class="row" data-do="medinfo" data-id="${m.id}"><span class="grow"><b>${esc(m.name)}</b><div class="soft">${esc(tipOf(m).eat)}</div></span><span class="soft">${icon("next")}</span></button>`).join("")}</div>
      <p class="soft small">${OWN_RULES ? "Die App vergleicht nur die Regeln aus deiner eigenen Datei." : "Die App prüft weder Wechselwirkungen noch Mengen."} Das macht die Apotheke: Zeig dort deine Liste, auch bei rezeptfreien Mitteln. Verordnung und Packungsbeilage gehen vor.</p></div>`;
  },
};
const tipActs = { medinfo(d) { ui.medinfo = d.id; render(); }, medrules() { ui.medinfo = null; ui.medrules = true; render(); } };
