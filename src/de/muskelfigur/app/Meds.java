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
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Remedies and supplements, apart from the training: one alarm for the next reminder, and one notification with all that is open. */
public final class Meds extends BroadcastReceiver {
    private static final String RING = "de.muskelfigur.app.RING", TAKEN = "de.muskelfigur.app.TAKEN", CHANNEL = "intake";
    private static final int ID = 2;

    @Override
    public void onReceive(Context c, Intent i) {
        String[] ids = i.getStringArrayExtra("ids");
        if (TAKEN.equals(i.getAction()) && ids != null) take(c, ids, i.getStringExtra("day"));
        update(c);
    }

    private static String text(Context c, String key) { return Store.prefs(c).getString(key, "[]"); }

    /** What the page needs, with the day that counts now. */
    static String state(Context c) {
        return "{\"meds\":" + Store.prefs(c).getString("meds", "null") + ",\"log\":" + text(c, "medlog") + ",\"weights\":" + text(c, "weights")
                + ",\"names\":" + Store.prefs(c).getBoolean("mednames", false) + ",\"day\":\"" + MedPlan.dayOf(System.currentTimeMillis(), ZoneId.systemDefault()) + "\"}";
    }

    private static void take(Context c, String[] ids, String day) {
        synchronized (Store.class) {
            try {
                JSONArray log = new JSONArray(text(c, "medlog")), meds = new JSONArray(text(c, "meds"));
                Set<String> done = done(log);
                for (String id : ids) {
                    if (done.contains(id + " " + day)) continue;
                    for (int n = 0; n < meds.length(); n++) {
                        JSONObject o = meds.getJSONObject(n);
                        if (o.getString("id").equals(id)) log.put(new JSONObject().put("id", id).put("day", day).put("name", o.getString("name")).put("amount", o.optString("amount")));
                    }
                }
                Store.put(c, "medlog", log.toString());
            } catch (JSONException e) {
                throw new IllegalStateException(e);
            }
        }
    }

    private static Set<String> done(JSONArray log) throws JSONException {
        Set<String> out = new HashSet<>();
        for (int n = Math.max(0, log.length() - 400); n < log.length(); n++) out.add(log.getJSONObject(n).getString("id") + " " + log.getJSONObject(n).getString("day"));
        return out;
    }

    static synchronized void update(Context c) {
        List<MedPlan.Item> items = new ArrayList<>();
        Set<String> done;
        try {
            JSONArray meds = new JSONArray(text(c, "meds"));
            for (int n = 0; n < meds.length(); n++) {
                JSONObject o = meds.getJSONObject(n);
                MedPlan.Item i = new MedPlan.Item();
                i.id = o.getString("id");
                i.name = o.getString("name");
                i.time = o.getInt("time");
                i.days = o.optInt("days", 127);
                i.remind = o.optBoolean("remind", true);
                i.every = o.optInt("every", 0);
                try {
                    if (i.every > 1) i.first = LocalDate.parse(o.optString("first"));
                } catch (DateTimeParseException e) { /* then by weekdays */ }
                items.add(i);
            }
            done = done(new JSONArray(text(c, "medlog")));
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
        long now = System.currentTimeMillis(), last = Math.min(now, Store.prefs(c).getLong("medlast", now));
        ZoneId z = ZoneId.systemDefault();
        List<MedPlan.Item> open = MedPlan.open(items, done, now, z);
        show(c, open, MedPlan.rings(open, last, now, z), MedPlan.dayOf(now, z).toString());
        Store.prefs(c).edit().putLong("medlast", now).commit();

        AlarmManager m = c.getSystemService(AlarmManager.class);
        PendingIntent ring = PendingIntent.getBroadcast(c, 0, new Intent(c, Meds.class).setAction(RING), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        long next = MedPlan.next(items, done, now, z);
        if (next == 0) {
            m.cancel(ring);
            return;
        }
        try {
            m.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, ring);
        } catch (SecurityException e) { // exact alarms were taken away in the settings
            m.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, ring);
        }
    }

    private static void show(Context c, List<MedPlan.Item> open, boolean rings, String day) {
        NotificationManager m = c.getSystemService(NotificationManager.class);
        if (open.isEmpty()) {
            m.cancel(ID);
            return;
        }
        NotificationChannel channel = new NotificationChannel(CHANNEL, Lang.t("Einnahme"), NotificationManager.IMPORTANCE_HIGH);
        channel.enableVibration(true);
        m.createNotificationChannel(channel);

        List<String> names = new ArrayList<>(), ids = new ArrayList<>();
        for (MedPlan.Item i : open) {
            names.add(i.name);
            ids.add(i.id);
        }
        boolean one = open.size() == 1, visible = Store.prefs(c).getBoolean("mednames", false);
        String text = String.join(", ", names);
        PendingIntent page = PendingIntent.getActivity(c, 2, new Intent(c, MainActivity.class).putExtra("tab", "meds").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        PendingIntent taken = PendingIntent.getBroadcast(c, 1, new Intent(c, Meds.class).setAction(TAKEN).putExtra("ids", ids.toArray(new String[0])).putExtra("day", day).addFlags(Intent.FLAG_RECEIVER_FOREGROUND), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification.Action.Builder button = new Notification.Action.Builder(Icon.createWithResource(c, R.drawable.ic_pill), one ? Lang.t("Genommen") : Lang.t("Alle genommen"), taken);
        if (!visible && android.os.Build.VERSION.SDK_INT >= 31) button.setAuthenticationRequired(true);
        Notification cover = new Notification.Builder(c, CHANNEL).setSmallIcon(R.drawable.ic_pill).setColor(0xFF045A7E).setContentTitle(Lang.t("Erinnerung")).setContentText(Lang.t("Zum Ansehen entsperren")).setContentIntent(page).build();
        Notification.Builder b = new Notification.Builder(c, CHANNEL).setSmallIcon(R.drawable.ic_pill).setColor(0xFF045A7E)
                .setContentTitle(one ? Lang.t("Einnahme: ") + text : Lang.t("Einnahme: ") + open.size() + Lang.t(" Mittel")).setContentText(one ? Lang.t("Antippen für Hinweise") : text)
                .setCategory(Notification.CATEGORY_REMINDER).setVisibility(visible ? Notification.VISIBILITY_PUBLIC : Notification.VISIBILITY_PRIVATE).setPublicVersion(cover)
                .setOnlyAlertOnce(!rings).setContentIntent(page).addAction(button.build());
        if (!one) b.setStyle(new Notification.BigTextStyle().bigText(text));
        m.notify(ID, b.build());
    }
}
