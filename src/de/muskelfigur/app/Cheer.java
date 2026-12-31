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
import android.content.SharedPreferences;
import android.media.AudioAttributes;
import android.os.VibrationEffect;
import android.os.Vibrator;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Successes and nudges while the page is not in front: a record noted from the notification, a proposal of the agent, and the reminders that the page planned ahead. */
public final class Cheer extends BroadcastReceiver {
    private static final String RING = "de.muskelfigur.app.GOAL";
    private static final int WIN = 6, GOAL = 7;
    // The same words as in win.part.js: weight and food are nothing to cheer.
    private static final Pattern NOT = Pattern.compile("(abgenommen|abnehm|abnahme|zunehm|kilo weniger|kalori|schlank|diät|fasten|figur|tablette|medikament|dosis|lost weight|lose weight|weight loss|gain weight|calorie|slim|\\bdiet|fasting|tablet|medication|\\bdose|https?:|www\\.)", Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);

    @Override
    public void onReceive(Context c, Intent i) {
        if (RING.equals(i.getAction())) ring(c);
        update(c);
    }

    private static JSONObject settings(Context c) {
        try {
            return new JSONObject(Store.prefs(c).getString("wins", "{}"));
        } catch (JSONException e) {
            return new JSONObject();
        }
    }

    /** What came up here since the page looked last, and forgets it. */
    static synchronized String fresh(Context c) {
        String s = Store.prefs(c).getString("freshwins", "[]");
        if (!s.equals("[]")) Store.put(c, "freshwins", "[]");
        return s;
    }

    private static synchronized void add(Context c, JSONObject win) throws JSONException {
        Store.put(c, "freshwins", new JSONArray(Store.prefs(c).getString("freshwins", "[]")).put(win).toString());
    }

    /** A set that was noted from the notification and is the best so far. The page worked that out beforehand. */
    static void best(Context c, JSONObject step, long start) {
        String text = step.optString("best");
        if (text.isEmpty() || Rest.shown) return; // in front, the page celebrates it at the end of the training
        try {
            add(c, new JSONObject().put("id", "best-" + step.getString("id") + "-" + start));
            Peer.say(c, Lang.t("Neuer Bestwert: ") + text);
            show(c, Lang.t("Neuer Bestwert"), step.getString("n") + ": " + text, true);
        } catch (JSONException e) { /* then without */ }
    }

    /** The answer of the agent to the state of the app may hold one block ```feier. One a day at most, only words. */
    static void fromAgent(Context c, String said) {
        JSONObject s = settings(c);
        if (!s.optBoolean("on", true) || !s.optBoolean("agent", true)) return;
        Matcher m = Pattern.compile("```\\s*feier\\s*([\\s\\S]*?)```").matcher(said);
        SharedPreferences p = Store.prefs(c);
        String today = LocalDate.now().toString();
        if (!m.find() || today.equals(p.getString("agentday", ""))) return;
        try {
            JSONObject o = new JSONObject(m.group(1).trim());
            String title = words(o.optString("titel"), 60), text = words(o.optString("text"), 200);
            if (title.isEmpty() || NOT.matcher(title + " " + text).find()) return;
            long now = System.currentTimeMillis();
            boolean nudge = "anstoss".equals(o.optString("art"));
            JSONObject win = new JSONObject().put("id", "agent-" + now).put("at", now).put("icon", "star").put("title", title).put("text", text).put("by", "agent");
            if (nudge) win.put("art", "anstoss");
            add(c, win);
            p.edit().putString("agentday", today).commit();
            if (!Rest.shown && day()) show(c, title, text.isEmpty() ? Lang.t("Von deinem Agenten") : text + Lang.t(" Von deinem Agenten."), !nudge);
        } catch (JSONException e) { /* no readable block */ }
    }

    static String words(String s, int most) {
        String t = s.replaceAll("[*_`#<>]", "").replaceAll("\\s+", " ").trim();
        return t.length() > most ? t.substring(0, most) : t;
    }

    private static boolean day() {
        int h = LocalTime.now().getHour();
        return h >= 8 && h < 22;
    }

    static void buzz(Context c) {
        Vibrator v = c.getSystemService(Vibrator.class);
        if (v != null) v.vibrate(VibrationEffect.createWaveform(new long[] {0, 60, 80, 60, 80, 180}, -1), new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).build());
    }

    private static void show(Context c, String title, String text, boolean win) {
        NotificationManager m = c.getSystemService(NotificationManager.class);
        NotificationChannel n = new NotificationChannel(win ? "cheer" : "goal", win ? Lang.t("Erfolge") : Lang.t("Anstöße"), win ? NotificationManager.IMPORTANCE_HIGH : NotificationManager.IMPORTANCE_DEFAULT);
        m.createNotificationChannel(n);
        int id = win ? WIN : GOAL;
        PendingIntent page = PendingIntent.getActivity(c, id, new Intent(c, MainActivity.class).putExtra("tab", "wins").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        m.notify(id, new Notification.Builder(c, n.getId()).setSmallIcon(R.drawable.ic_star).setColor(0xFF045A7E).setContentTitle(title).setContentText(text).setStyle(new Notification.BigTextStyle().bigText(text)).setContentIntent(page).setAutoCancel(true).setLocalOnly(Peer.near(c)).build());
    }

    /** {head: start of the last training when this was planned, list: [{at, title, text}]} */
    static void plan(Context c, String json) {
        Store.put(c, "nudgeplan", json);
        update(c);
    }

    private static void ring(Context c) {
        try {
            JSONObject o = new JSONObject(Store.prefs(c).getString("nudgeplan", "{}"));
            JSONArray l = o.optJSONArray("list");
            JSONObject last = new JSONArray(Store.log(c)).optJSONObject(0);
            long now = System.currentTimeMillis();
            // Trained since then, or right now: nobody has to be reminded.
            if (l == null || Store.start(c) != 0 || (last == null ? 0 : last.optLong("start")) != o.optLong("head")) return;
            for (int n = 0; n < l.length(); n++) {
                JSONObject x = l.getJSONObject(n);
                if (x.getLong("at") <= now && now - x.getLong("at") < 3 * 3600000L) {
                    show(c, x.getString("title"), x.getString("text"), false);
                    return;
                }
            }
        } catch (JSONException e) { /* nothing planned */ }
    }

    static void update(Context c) {
        long next = 0, now = System.currentTimeMillis();
        try {
            JSONArray l = new JSONObject(Store.prefs(c).getString("nudgeplan", "{}")).optJSONArray("list");
            for (int n = 0; l != null && n < l.length(); n++) {
                long at = l.getJSONObject(n).getLong("at");
                if (at > now && (next == 0 || at < next)) next = at;
            }
        } catch (JSONException e) { /* nothing planned */ }
        AlarmManager m = c.getSystemService(AlarmManager.class);
        PendingIntent ring = PendingIntent.getBroadcast(c, 7, new Intent(c, Cheer.class).setAction(RING), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        if (next == 0) m.cancel(ring); else m.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, ring);
    }
}
