// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
// WHAT IS PERSONAL is never in this repository. Each person may import a file of their own on the phone (docs/EIGENE-DATEN.md): it lies in the app's storage and survives updates.
const MINE = (() => { try { const m = JSON.parse(Phone.personal() || "{}"); return m && typeof m === "object" ? m : {}; } catch { return {}; } })(), kindOr = (v, empty) => (v && typeof v === "object" && Array.isArray(v) === Array.isArray(empty) ? v : empty);
const MY_EXERCISES = kindOr(MINE.exercises, {}); // by group: { Mobility: [["id", "Name", "Hinweis", "r", []]] }, see exercises.part.js
const MY_ALONE = kindOr(MINE.alone, []); // ids of exercises with no instructions in the app, for example those a therapist showed you
const FIRST_MEDS = kindOr(MINE.meds, []); // the plan at the first start: { id, name, amount, hint, time: minutes since midnight }
const MY_TIPS = kindOr(MINE.tips, {}); // more hints by id of a remedy, in the form of TIPS in tips.part.js
const MY_APART = kindOr(MINE.apart, []); // remedies that need time in between: ["id", "id", minutes]
const MY_LIMITS = kindOr(MINE.limits, {}); // own limits for a day, by id or kind: { zink: "10 mg" }
const NO_WEIGHT = kindOr(MINE.noweight, []); // days whose weight from Health Connect is wrong
const MY_RULES = String(MINE.rules || ""); // more instructions for the chat
const PAST_DAYS = kindOr(MINE.days, {}), PAST_SPORT = kindOr(MINE.sport, []); // from before the app: {"2026-01-31": { s: steps, n: pulse at night, sl: minutes asleep }}, [{ id, t, at, end, d }]
const PAST_MONTHS = kindOr(MINE.months, {}), COUNT_FROM = +MINE.from || 0; // strength sessions by month from before the app: { 2026: [12 numbers] }, and from when on (ms) the app counts itself
