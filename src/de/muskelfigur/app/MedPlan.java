// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
package de.muskelfigur.app;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

/** When a remedy reminds: once, at its suggested time, if it is not ticked. Free of Android, so that it runs in a plain test. */
final class MedPlan {
    static final int NIGHT = 180; // a day runs from 3:00 to 3:00
    static final long OPEN = 180 * 60000L; // how long the reminder stays

    private MedPlan() {}

    static final class Item {
        String id, name;
        int time;       // minutes after midnight
        int days = 127; // bit 0 is Monday
        boolean remind = true;
    }

    static LocalDate dayOf(long ms, ZoneId z) {
        return Instant.ofEpochMilli(ms).atZone(z).minusMinutes(NIGHT).toLocalDate();
    }

    static long at(LocalDate day, int minutes, ZoneId z) {
        return (minutes < NIGHT ? day.plusDays(1) : day).atTime(LocalTime.of(minutes / 60, minutes % 60)).atZone(z).toInstant().toEpochMilli();
    }

    /** done: "id day" of each one that is ticked. */
    private static boolean calls(Item i, LocalDate day, Set<String> done) {
        return i.remind && (i.days >> (day.getDayOfWeek().getValue() - 1) & 1) == 1 && !done.contains(i.id + " " + day);
    }

    /** The next reminder after now, today or on one of the next 8 days; 0 if there is none. */
    static long next(List<Item> items, Set<String> done, long now, ZoneId z) {
        for (int n = 0; n < 9; n++) {
            LocalDate day = dayOf(now, z).plusDays(n);
            long best = 0;
            for (Item i : items) {
                long t = at(day, i.time, z);
                if (calls(i, day, done) && t > now && (best == 0 || t < best)) best = t;
            }
            if (best != 0) return best;
        }
        return 0;
    }

    /** What stands in the notification now. */
    static List<Item> open(List<Item> items, Set<String> done, long now, ZoneId z) {
        List<Item> out = new ArrayList<>();
        LocalDate day = dayOf(now, z);
        for (Item i : items) {
            long t = at(day, i.time, z);
            if (calls(i, day, done) && t <= now && now < t + OPEN) out.add(i);
        }
        return out;
    }

    /** Whether one of them began after the last look: only then the phone rings. */
    static boolean rings(List<Item> open, long last, long now, ZoneId z) {
        for (Item i : open) if (at(dayOf(now, z), i.time, z) > last) return true;
        return false;
    }
}
