// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
package de.muskelfigur.app;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.graphics.drawable.Icon;
import android.net.Uri;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** The small reminders for posture and daily life, if the person wants them. Each says one thing, can be ticked, and goes away by itself. */
public final class Nudge extends BroadcastReceiver {
    private static final String RING = "de.muskelfigur.app.NUDGE", WEEK = "de.muskelfigur.app.WEEK", DONE = "de.muskelfigur.app.MOVED", HABITS = "habits", CHANNEL = "posture";
    private static final int ID = 3;

    @Override
    public void onReceive(Context c, Intent i) {
        if (DONE.equals(i.getAction())) tick(c, i);
        ring(c); // whatever woke it: update() moves on from here
        if (WEEK.equals(i.getAction())) week(c);
        update(c);
    }

    static String state(Context c) { return Store.prefs(c).getString("posture", "{}"); }

    /** Sets the alarms for the next time, or takes them away. */
    static void update(Context c) {
        MedPlan.Item sunday = new MedPlan.Item();
        sunday.id = "week";
        sunday.time = 19 * 60;
        sunday.days = 64;
        alarm(c, Store.prefs(c).getBoolean("weekly", true) ? Collections.singletonList(sunday) : Collections.<MedPlan.Item>emptyList(), 5, WEEK);
        List<MedPlan.Item> items = items(c);
        if (items.isEmpty()) c.getSystemService(NotificationManager.class).cancel(ID);
        Store.prefs(c).edit().putLong("nudgelast", System.currentTimeMillis()).commit(); // what was switched on just now does not ring for a time that is over
        alarm(c, items, 3, RING);
    }

    private static void alarm(Context c, List<MedPlan.Item> items, int code, String action) {
        AlarmManager m = c.getSystemService(AlarmManager.class);
        PendingIntent ring = PendingIntent.getBroadcast(c, code, new Intent(c, Nudge.class).setAction(action), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        long next = MedPlan.next(items, Collections.<String>emptySet(), System.currentTimeMillis(), ZoneId.systemDefault());
        if (next == 0) {
            m.cancel(ring);
        } else {
            m.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, ring);
        }
    }

    private static void week(Context c) {
        if (Store.log(c).length() < 5) return; // nothing to look back on yet
        NotificationManager m = c.getSystemService(NotificationManager.class);
        NotificationChannel channel = new NotificationChannel("week", Lang.t("Wochenrückblick"), NotificationManager.IMPORTANCE_DEFAULT);
        channel.setSound(null, null);
        m.createNotificationChannel(channel);
        PendingIntent page = PendingIntent.getActivity(c, 5, new Intent(c, MainActivity.class).putExtra("tab", "week").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        m.notify(5, new Notification.Builder(c, "week").setSmallIcon(R.drawable.ic_dumbbell).setColor(0xFF045A7E).setContentTitle(Lang.t("Dein Wochenrückblick")).setContentText(Lang.t("Training, Schritte und Schlaf dieser Woche")).setContentIntent(page).setAutoCancel(true).build());
    }

    /** All times of the day. The id is that of the reminder, HABITS for those of the week. */
    private static List<MedPlan.Item> items(Context c) {
        List<MedPlan.Item> items = new ArrayList<>();
        try {
            JSONObject o = new JSONObject(state(c));
            add(items, HABITS, o.optJSONArray("times"), o.optInt("days", 31)); // Monday to Friday
            JSONArray alarms = o.optJSONArray("alarms");
            for (int n = 0; alarms != null && n < alarms.length(); n++) {
                JSONObject a = alarms.getJSONObject(n);
                add(items, a.getString("id"), a.optJSONArray("times"), a.optInt("days", 31));
            }
        } catch (JSONException e) {
            items.clear();
        }
        return items;
    }

    private static void add(List<MedPlan.Item> items, String id, JSONArray times, int days) throws JSONException {
        for (int n = 0; times != null && n < times.length(); n++) {
            MedPlan.Item i = new MedPlan.Item();
            i.id = id;
            i.time = times.getInt(n);
            i.days = days;
            items.add(i);
        }
    }

    private static void ring(Context c) {
        if (Store.start(c) != 0) return; // not during a training
        long now = System.currentTimeMillis();
        Set<String> said = new HashSet<>();
        for (MedPlan.Item i : MedPlan.rung(items(c), Store.prefs(c).getLong("nudgelast", 0), now, 45 * 60000L, ZoneId.systemDefault())) {
            try {
                if (said.add(i.id)) say(c, new JSONObject(state(c)), i.id, today());
            } catch (JSONException e) { /* then not this one */ }
        }
    }

    private static String today() { return MedPlan.dayOf(System.currentTimeMillis(), ZoneId.systemDefault()).toString(); }

    private static void say(Context c, JSONObject o, String id, String day) throws JSONException {
        JSONObject from = o;
        int most = 0;
        if (!id.equals(HABITS)) {
            JSONArray alarms = o.getJSONArray("alarms");
            from = null;
            for (int n = 0; n < alarms.length(); n++) if (id.equals(alarms.getJSONObject(n).getString("id"))) from = alarms.getJSONObject(n);
            if (from == null) return;
            most = from.getJSONArray("times").length();
        }
        JSONArray lines = from.optJSONArray("lines"), ids = o.optJSONArray("ids");
        if (lines == null || lines.length() == 0) return;
        Set<String> done = done(o, day);
        if (most == 1 && done.contains(id)) return; // once a day, and that was today
        int turn = Store.prefs(c).getInt("nudged-" + id, 0), at = Math.floorMod(turn, lines.length());
        String tick = id;
        if (id.equals(HABITS)) { // what is still open today comes first
            for (int n = 0; ids != null && n < lines.length(); n++) {
                int k = Math.floorMod(turn + n, lines.length());
                if (!done.contains(ids.optString(k))) {
                    at = k;
                    break;
                }
            }
            tick = ids == null ? "" : ids.optString(at);
        }
        Store.prefs(c).edit().putInt("nudged-" + id, at + 1).commit();
        String line = lines.getString(at);
        NotificationManager m = c.getSystemService(NotificationManager.class);
        NotificationChannel channel = new NotificationChannel(CHANNEL, Lang.t("Haltung"), NotificationManager.IMPORTANCE_DEFAULT);
        channel.setSound(null, null);
        channel.enableVibration(true);
        m.createNotificationChannel(channel);
        PendingIntent page = PendingIntent.getActivity(c, 3, new Intent(c, MainActivity.class).putExtra("tab", "posture").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification.Builder b = new Notification.Builder(c, CHANNEL).setSmallIcon(R.drawable.ic_dumbbell).setColor(0xFF045A7E).setContentTitle(from.optString("title", Lang.t("Kurz bewegen"))).setContentText(line).setStyle(new Notification.BigTextStyle().bigText(line))
                .setCategory(Notification.CATEGORY_REMINDER).setVisibility(Notification.VISIBILITY_PUBLIC).setContentIntent(page).setAutoCancel(true).setTimeoutAfter((most == 1 ? 90 : 30) * 60000L);
        if (!tick.isEmpty()) {
            Intent did = new Intent(c, Nudge.class).setAction(DONE).setData(Uri.parse("nudge:" + id)).putExtra("id", id).putExtra("tick", tick).putExtra("day", day);
            b.addAction(new Notification.Action.Builder(Icon.createWithResource(c, R.drawable.ic_dumbbell), Lang.t("Gemacht"), PendingIntent.getBroadcast(c, 8, did, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT)).build());
        }
        m.notify(id.equals(HABITS) ? null : id, ID, b.build());
    }

    private static Set<String> done(JSONObject o, String day) {
        Set<String> out = new HashSet<>();
        JSONArray l = o.optJSONObject("done") == null ? null : o.optJSONObject("done").optJSONArray(day);
        for (int n = 0; l != null && n < l.length(); n++) out.add(l.optString(n));
        return out;
    }

    /** The button in the notification: a tick like the one in the app. */
    private static void tick(Context c, Intent i) {
        String id = i.getStringExtra("id"), tick = i.getStringExtra("tick"), day = i.getStringExtra("day");
        if (id == null || tick == null || day == null) return;
        c.getSystemService(NotificationManager.class).cancel(id.equals(HABITS) ? null : id, ID);
        synchronized (Store.class) {
            try {
                JSONObject o = new JSONObject(state(c)), all = o.optJSONObject("done") == null ? new JSONObject() : o.getJSONObject("done");
                if (done(o, day).contains(tick)) return;
                JSONArray l = all.optJSONArray(day) == null ? new JSONArray() : all.getJSONArray(day);
                Store.put(c, "posture", o.put("done", all.put(day, l.put(tick))).toString());
            } catch (JSONException e) { /* nothing to tick */ }
        }
    }
}
