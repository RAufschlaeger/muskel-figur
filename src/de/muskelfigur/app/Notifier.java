// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
package de.muskelfigur.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.graphics.drawable.Icon;
import android.os.Bundle;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import org.json.JSONObject;

/** The silent notification that stands on the lock screen: Start, or the running time with Stopp. */
final class Notifier {
    private static final String CHANNEL = "training";
    private static final int ID = 1;

    private Notifier() {}

    static String clock(long ms) {
        return new SimpleDateFormat("HH:mm", Locale.ROOT).format(new Date(ms));
    }

    static void update(Context c) {
        Peer.push(c);
        NotificationManager m = c.getSystemService(NotificationManager.class);
        long start = Store.start(c);
        if (start == 0 && !Store.prefs(c).getBoolean("ready", true)) {
            m.cancel(ID);
            return;
        }
        // Default importance without a sound: Samsung can hide "silent" ones from the lock screen.
        NotificationChannel channel = new NotificationChannel(CHANNEL, Lang.t("Training"), NotificationManager.IMPORTANCE_DEFAULT);
        channel.setDescription(Lang.t("Start und laufende Zeit am Sperrbildschirm"));
        channel.setSound(null, null);
        channel.enableVibration(false);
        channel.setShowBadge(false);
        channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        m.createNotificationChannel(channel);

        Intent open = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        Notification.Builder b = new Notification.Builder(c, CHANNEL)
                .setSmallIcon(R.drawable.ic_dumbbell)
                .setColor(0xFF045A7E)
                .setVisibility(Notification.VISIBILITY_PUBLIC)
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setContentIntent(PendingIntent.getActivity(c, 0, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
        if (start != 0) {
            int n = Core.count(Store.picks(c));
            Bundle live = new Bundle();
            live.putBoolean("android.requestPromotedOngoing", true); // Android 16: shown as a live update where the phone allows it
            JSONObject step = Coach.next(c);
            long rest = Rest.until(c);
            b.setShowWhen(true).setUsesChronometer(true).setCategory(Notification.CATEGORY_STOPWATCH).addExtras(live);
            if (rest > System.currentTimeMillis()) { // no "done" during a break: a second tap would note a set that nobody did
                b.setContentTitle(Lang.t("Pause")).setContentText(step == null ? Lang.t("Danach weiter mit dem nächsten Satz") : Lang.t("Danach: ") + step.optString("n") + ", " + step.optString("text"))
                        .setWhen(rest).setChronometerCountDown(true).addAction(button(c, ActionReceiver.GO, Lang.t("Weiter")));
            } else if (step != null) {
                b.setContentTitle(step.optString("n") + ", " + step.optString("text")).setContentText(step.optString("label") + Lang.t(", Training seit ") + clock(start)).setWhen(start).addAction(button(c, ActionReceiver.SET, Lang.t("Satz fertig")));
            } else {
                b.setContentTitle(Lang.t("Training läuft")).setContentText(Lang.t("Seit ") + clock(start) + (n == 0 ? "" : n == 1 ? Lang.t(", 1 Muskel") : ", " + n + Lang.t(" Muskeln"))).setWhen(start);
            }
            b.addAction(button(c, ActionReceiver.STOP, Lang.t("Stopp")));
        } else {
            boolean fresh = Store.prefs(c).getLong("fresh", 0) != 0;
            b.setContentTitle(fresh ? Lang.t("Training gespeichert: ") + Store.prefs(c).getInt("last", 0) + " min" : Lang.t("Bereit zum Training"))
                    .setContentText(fresh ? Lang.t("Antippen und Muskeln nachtragen") : Lang.t("Start läuft auch bei gesperrtem Handy"))
                    .setShowWhen(false)
                    .addAction(button(c, ActionReceiver.START, Lang.t("Start")));
        }
        m.notify(ID, b.build());
    }

    static Notification.Action button(Context c, String action, String title) {
        Intent i = new Intent(c, ActionReceiver.class).setAction(action).addFlags(Intent.FLAG_RECEIVER_FOREGROUND);
        PendingIntent p = PendingIntent.getBroadcast(c, 0, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        return new Notification.Action.Builder(Icon.createWithResource(c, R.drawable.ic_dumbbell), title, p).build();
    }
}
