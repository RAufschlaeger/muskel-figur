// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
package de.muskelfigur.app;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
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
        int every;      // above 1: every so many days, counted from first; then the weekdays do not matter
        LocalDate first;
        boolean remind = true;
    }

    static LocalDate dayOf(long ms, ZoneId z) {
        return Instant.ofEpochMilli(ms).atZone(z).minusMinutes(NIGHT).toLocalDate();
    }

    static long at(LocalDate day, int minutes, ZoneId z) {
        return (minutes < NIGHT ? day.plusDays(1) : day).atTime(LocalTime.of(minutes / 60, minutes % 60)).atZone(z).toInstant().toEpochMilli();
    }

    /** As dueOn() of the page. */
    static boolean due(Item i, LocalDate day) {
        if (i.every > 1 && i.first != null) return !day.isBefore(i.first) && ChronoUnit.DAYS.between(i.first, day) % i.every == 0;
        return (i.days >> (day.getDayOfWeek().getValue() - 1) & 1) == 1;
    }

    /** done: "id day" of each one that is ticked. */
    private static boolean calls(Item i, LocalDate day, Set<String> done) {
        return i.remind && due(i, day) && !done.contains(i.id + " " + day);
    }

    /** The next reminder after now; 0 if there is none. Looks as far as the longest rhythm and its first day reach. */
    static long next(List<Item> items, Set<String> done, long now, ZoneId z) {
        LocalDate today = dayOf(now, z);
        long far = 9;
        for (Item i : items) if (i.every > 1 && i.first != null) far = Math.max(far, Math.min(500, Math.max(0, ChronoUnit.DAYS.between(today, i.first)) + 2L * i.every));
        for (int n = 0; n < far; n++) {
            LocalDate day = today.plusDays(n);
            long best = 0;
            for (Item i : items) {
                long t = at(day, i.time, z);
                if (calls(i, day, done) && t > now && (best == 0 || t < best)) best = t;
            }
            if (best != 0) return best;
        }
        return 0;
    }

    /** What came due since the last look, but not longer ago than late. For small reminders that are not kept. */
    static List<Item> rung(List<Item> items, long last, long now, long late, ZoneId z) {
        List<Item> out = new ArrayList<>();
        LocalDate day = dayOf(now, z);
        for (Item i : items) {
            long t = at(day, i.time, z);
            if (i.remind && due(i, day) && t > Math.max(last, now - late) && t <= now) out.add(i);
        }
        return out;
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
