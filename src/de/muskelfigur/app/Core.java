// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
package de.muskelfigur.app;

/** The rules of a session, free of Android so that they run in a plain test. */
final class Core {
    private Core() {}

    static int minutes(long start, long now) {
        return (int) Math.max(1, Math.round((now - start) / 60000.0));
    }

    /** Puts a session in front of the log, a JSON array of {start, min, sel, ex}. */
    static String append(String log, long start, int min, String picks, String exercises) {
        String entry = "{\"start\":" + start + ",\"min\":" + min + ",\"sel\":" + picks + ",\"ex\":" + exercises + "}";
        String rest = log.trim().substring(1).trim();
        return "[" + entry + (rest.equals("]") ? "" : ",") + rest;
    }

    /** How many names a JSON array of plain words holds. */
    static int count(String picks) {
        return (picks.length() - picks.replace("\"", "").length()) / 2;
    }
}
