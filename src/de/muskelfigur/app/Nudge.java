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
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** The small reminders for posture, on workdays, if the person wants them. Each shows one of this week's habits and goes away by itself. */
public final class Nudge extends BroadcastReceiver {
    private static final String RING = "de.muskelfigur.app.NUDGE", WEEK = "de.muskelfigur.app.WEEK", CHANNEL = "posture";
    private static final int ID = 3;

    @Override
    public void onReceive(Context c, Intent i) {
        if (RING.equals(i.getAction())) show(c);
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
        List<MedPlan.Item> items = new ArrayList<>();
        try {
            JSONArray times = new JSONObject(state(c)).optJSONArray("times");
            for (int n = 0; times != null && n < times.length(); n++) {
                MedPlan.Item i = new MedPlan.Item();
                i.id = "t" + n;
                i.time = times.getInt(n);
                i.days = 31; // Monday to Friday
                items.add(i);
            }
        } catch (JSONException e) {
            items.clear();
        }
        if (items.isEmpty()) c.getSystemService(NotificationManager.class).cancel(ID);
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

    private static void show(Context c) {
        if (Store.start(c) != 0) return; // not during a training
        String line;
        try {
            JSONObject o = new JSONObject(state(c));
            JSONArray lines = o.optJSONArray("lines"), times = o.optJSONArray("times");
            if (lines == null || lines.length() == 0 || times == null || times.length() == 0) return;
            int turn = Store.prefs(c).getInt("nudged", 0);
            Store.prefs(c).edit().putInt("nudged", turn + 1).commit();
            line = lines.getString(Math.floorMod(turn, lines.length()));
        } catch (JSONException e) {
            return;
        }
        NotificationManager m = c.getSystemService(NotificationManager.class);
        NotificationChannel channel = new NotificationChannel(CHANNEL, Lang.t("Haltung"), NotificationManager.IMPORTANCE_DEFAULT);
        channel.setSound(null, null);
        channel.enableVibration(true);
        m.createNotificationChannel(channel);
        PendingIntent page = PendingIntent.getActivity(c, 3, new Intent(c, MainActivity.class).putExtra("tab", "posture").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        m.notify(ID, new Notification.Builder(c, CHANNEL).setSmallIcon(R.drawable.ic_dumbbell).setColor(0xFF045A7E).setContentTitle(Lang.t("Kurz bewegen")).setContentText(line).setStyle(new Notification.BigTextStyle().bigText(line))
                .setCategory(Notification.CATEGORY_REMINDER).setVisibility(Notification.VISIBILITY_PUBLIC).setContentIntent(page).setAutoCancel(true).setTimeoutAfter(30 * 60000L).build());
    }
}
