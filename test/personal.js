// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
// MADE-UP DATA for the tests and the preview: no real person, no real remedy. Runs before the page.
window.PERSONAL = (() => {
const MY_EXERCISES = { Mobility: [["probe", "Probeübung", "Gezeigt", "r", []]] }, MY_ALONE = ["probe"], MY_RULES = "Testregel.";
const FIRST_MEDS = [["mittela", "Mittel A", 450, "30 µg"], ["mittelb", "Mittel B", 510, "5 ml"], ["d3k2", "D3 + K2", 510], ["omega3", "Omega-3", 510], ["b12", "B12", 510], ["b1", "B1", 510], ["eisen", "Eisen", 600], ["zink", "Zink", 780], ["kreatin", "Kreatin", 780], ["protein", "Proteinpulver", 780], ["vitaminc", "Vitamin C", 900], ["selen", "Selen", 1020], ["calcium", "Calcium", 1140], ["magnesium", "Magnesium", 1260]].map(([id, name, time, amount = ""]) => ({ id, name, time, amount, hint: "Testhinweis" }));
const MY_TIPS = { mittela: { eat: "Zum Essen.", gap: ["3 Std. zu Zink"], never: ["Mittel C"], care: ["Nur ein Test."], card: ["Zu Mittel A", ["Abstand halten."]], blood: "Mittel A: ein Test", unit: "µg" }, mittelb: { eat: "Egal.", gap: [], never: ["Mittel C"], care: ["Nur ein Test."] } };
const MY_APART = [["mittela", "zink", 180], ["mittelb", "selen", 120]], MY_LIMITS = { zink: "6,5 mg", selen: "40 µg", d3k2: "20 µg", magnesium: "250 mg", omega3: "1,5 g", b12: "25 µg" };
const at = (ago, h) => { const d = new Date(); d.setDate(d.getDate() - ago); d.setHours(h, 0, 0, 0); return d.getTime(); }, dayOf = ago => { const d = new Date(at(ago, 12)); return d.toLocaleDateString("sv-SE"); };
const PAST_DAYS = Object.fromEntries(Array.from({ length: 200 }, (_, i) => [dayOf(i + 1), { s: i === 22 ? 12345 : 3000 + (i * 977) % 9000, n: 50 + i % 6, sl: 380 + (i * 37) % 120 }]));
const PAST_SPORT = Array.from({ length: 300 }, (_, i) => { const force = i % 6 === 0, start = at(i + 1, 10); return { id: "past-" + start, t: force ? 45 : [33, 4, 49, 53, 60][i % 5], at: start, end: start + 45 * 60000, ...(force ? (i % 12 ? {} : { sel: ["lat", "bizeps"] }) : { d: i === 22 ? 6271 : 2000 + (i * 331) % 9000, p: 120 }) }; });
const PAST_MONTHS = { [new Date().getFullYear()]: [50, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] }, COUNT_FROM = Date.now();
return { app: "muskel-figur", exercises: MY_EXERCISES, alone: MY_ALONE, rules: MY_RULES, meds: FIRST_MEDS, tips: MY_TIPS, apart: MY_APART, limits: MY_LIMITS, days: PAST_DAYS, sport: PAST_SPORT, months: PAST_MONTHS, from: COUNT_FROM };
})();
