// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
package de.muskelfigur.app;

import android.content.Context;
import android.content.SharedPreferences;

/** All that the app keeps. Start and stop come from the page, the notification or the tile, so they live here. */
final class Store {
    private Store() {}

    static SharedPreferences prefs(Context c) {
        return c.getApplicationContext().getSharedPreferences("training", Context.MODE_PRIVATE);
    }

    static long start(Context c) { return prefs(c).getLong("start", 0); }
    static String picks(Context c) { return prefs(c).getString("picks", "[]"); }
    static String exercises(Context c) { return prefs(c).getString("ex", "[]"); }
    static String log(Context c) { return prefs(c).getString("log", "[]"); }

    static synchronized void begin(Context c) {
        if (start(c) != 0) return;
        if (Coach.next(c) == null) prefs(c).edit().remove("coach").commit(); // a plan of another day
        prefs(c).edit().putLong("start", System.currentTimeMillis()).putLong("fresh", 0).commit();
        changed(c);
    }

    static synchronized void end(Context c) {
        long start = start(c);
        if (start == 0) return;
        int min = Core.minutes(start, System.currentTimeMillis());
        prefs(c).edit().putString("log", Core.append(log(c), start, min, picks(c), exercises(c)))
                .putString("picks", "[]").putString("ex", "[]").remove("goal").remove("coach").putLong("fresh", start).putInt("last", min).putLong("start", 0).commit();
        Rest.stop(c);
        changed(c);
    }

    static synchronized void put(Context c, String key, String value) {
        prefs(c).edit().putString(key, value).commit();
    }

    static void changed(Context c) {
        Notifier.update(c);
        TimerTile.refresh(c);
    }
}
