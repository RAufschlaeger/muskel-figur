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
import android.media.AudioAttributes;
import android.os.Handler;
import android.os.Looper;
import android.os.VibrationEffect;
import android.os.Vibrator;

/** The break between two sets. Only its end is kept, so it runs on whatever the page or the phone does. */
public final class Rest extends BroadcastReceiver {
    private static final int ID = 4;
    private static final long[] BUZZ = {0, 350, 150, 350, 150, 350};
    private static final Handler CLOCK = new Handler(Looper.getMainLooper());
    static volatile boolean shown; // the app is in front: then the page says it, and the phone only shakes

    /** The alarm comes also where the phone put the app to sleep. */
    @Override
    public void onReceive(Context c, Intent i) { over(c); }

    static long until(Context c) { return Store.prefs(c).getLong("rest", 0); }

    static void start(Context c, int wanted) {
        Context app = c.getApplicationContext();
        Peer.push(app);
        long length = Math.max(5, Math.min(600, wanted)) * 1000L, end = System.currentTimeMillis() + length;
        clear(app);
        Store.prefs(app).edit().putLong("rest", end).putInt("restLen", (int) (length / 1000)).commit();
        CLOCK.postDelayed(() -> over(app), CLOCK, length);
        AlarmManager m = app.getSystemService(AlarmManager.class);
        try {
            m.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, end, ring(app));
        } catch (SecurityException e) { // exact alarms were taken away in the settings
            m.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, end, ring(app));
        }
        if (Store.start(app) != 0) { // the notification of the training counts it down
            Notifier.update(app);
            return;
        }
        NotificationManager n = app.getSystemService(NotificationManager.class);
        NotificationChannel quiet = new NotificationChannel("rest", Lang.t("Satzpause läuft"), NotificationManager.IMPORTANCE_LOW);
        quiet.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        quiet.setShowBadge(false);
        n.createNotificationChannel(quiet);
        n.notify(ID, base(app, "rest").setContentTitle(Lang.t("Pause")).setWhen(end).setShowWhen(true).setUsesChronometer(true).setChronometerCountDown(true).setOngoing(true).setTimeoutAfter(length + 5000).build());
    }

    static void stop(Context c) {
        clear(c);
        if (Store.start(c) != 0) Notifier.update(c);
    }

    private static void clear(Context c) {
        Peer.push(c);
        CLOCK.removeCallbacksAndMessages(CLOCK);
        Store.prefs(c).edit().putLong("rest", 0).commit();
        c.getSystemService(AlarmManager.class).cancel(ring(c));
        c.getSystemService(NotificationManager.class).cancel(ID);
    }

    /** Called by the clock and by the alarm: whoever is first does it. */
    private static synchronized void over(Context c) {
        long end = until(c), now = System.currentTimeMillis();
        if (end == 0 || end - now > 500) return;
        CLOCK.removeCallbacksAndMessages(CLOCK);
        Store.prefs(c).edit().putLong("rest", 0).commit();
        c.getSystemService(AlarmManager.class).cancel(ring(c));
        NotificationManager n = c.getSystemService(NotificationManager.class);
        n.cancel(ID);
        Peer.push(c);
        if (Store.start(c) != 0) Notifier.update(c);
        if (now - end > 60000) return; // much too late: no use any more
        if (shown) {
            Vibrator v = c.getSystemService(Vibrator.class);
            if (v != null) v.vibrate(VibrationEffect.createWaveform(BUZZ, -1), new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build());
            return;
        }
        NotificationChannel loud = new NotificationChannel("restover", Lang.t("Satzpause vorbei"), NotificationManager.IMPORTANCE_HIGH);
        loud.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        loud.enableVibration(true);
        loud.setVibrationPattern(BUZZ);
        loud.setShowBadge(false);
        n.createNotificationChannel(loud);
        org.json.JSONObject step = Store.start(c) == 0 ? null : Coach.next(c);
        Notification.Builder b = base(c, "restover").setContentTitle(Lang.t("Pause vorbei")).setContentText(step == null ? Lang.t("Weiter mit dem nächsten Satz") : step.optString("n") + ", " + step.optString("text")).setAutoCancel(true).setTimeoutAfter(30000).setLocalOnly(Peer.near(c)); // else a paired watch shows it too, with the button
        if (step != null) b.addAction(Notifier.button(c, ActionReceiver.SET, Lang.t("Satz fertig")));
        n.notify(ID, b.build());
    }

    private static PendingIntent ring(Context c) { return PendingIntent.getBroadcast(c, 4, new Intent(c, Rest.class).setAction("de.muskelfigur.app.REST"), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT); }

    private static Notification.Builder base(Context c, String channel) {
        return new Notification.Builder(c, channel).setSmallIcon(R.drawable.ic_dumbbell).setColor(0xFF045A7E).setVisibility(Notification.VISIBILITY_PUBLIC).setCategory(Notification.CATEGORY_ALARM)
                .setContentIntent(PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
    }
}
