// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
package de.muskelfigur.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.Handler;
import android.os.Looper;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** The watch, seen from the phone. The watch keeps nothing: it shows the state from here and sends back what was tapped. The class of the same name in uhr/ is the other side. */
final class Peer {
    private static final Handler SOON = new Handler(Looper.getMainLooper());
    private static final long STALE = 2 * 3600000L; // a watch that went away without a word
    private static final int PAUSE = 45; // as REST of the page
    private static String note = "";

    private Peer() {}

    /** {do: hello | bye | pic | start | stop | set | go | rest | app, ...} */
    static void got(Context c, String node, String text) {
        SharedPreferences p = Store.prefs(c);
        try {
            JSONObject o = new JSONObject(text);
            String what = o.getString("do");
            if (what.equals("pic")) { // the drawing of an exercise, or nothing where there is none
                String id = o.getString("id");
                JSONObject one = new JSONObject(p.getString("pics", "{}")).optJSONObject(id);
                Wear.send(c, node, new JSONObject().put("pic", id).put("d", one).toString(), error -> { });
                return;
            }
            if (what.equals("bye")) {
                p.edit().remove("watch").commit();
                return;
            }
            p.edit().putString("watch", node).putLong("watchSeen", System.currentTimeMillis()).putString("watchError", "").commit();
            if (what.equals("hello")) hello(c, p, o.optString("app"));
            if (what.equals("app")) Store.put(c, "watchSaid", o.optString("said"));
            // Each of these may come twice, when an answer got lost: the second one then finds nothing to do.
            if (what.equals("start")) Store.begin(c);
            else if (what.equals("stop") && o.optLong("start") == Store.start(c)) Store.end(c);
            else if (what.equals("set")) Coach.done(c, o.getString("key"), o.optJSONObject("set"));
            else if (what.equals("go")) Rest.stop(c);
            else if (what.equals("rest")) Rest.start(c, PAUSE);
        } catch (JSONException e) { /* from a newer app on the watch: the state still helps */ }
        push(c);
    }

    /** Since 4.0 the watch says which version it runs. */
    private static void hello(Context c, SharedPreferences p, String app) {
        if (app.equals(p.getString("watchApp", ""))) return;
        p.edit().putString("watchSaid", "").putString("watchApp", app).commit();
    }

    /** Only the watch takes an app. */
    static void app(Context c, String node, byte[] apk) {}

    /** The app for the watch travels inside this one. The watch installs it itself (Fresh.java in uhr/). */
    static void update(Context c) {
        Context app = c.getApplicationContext();
        if (!near(c)) {
            Store.put(app, "watchSaid", "closed");
            return;
        }
        ByteArrayOutputStream apk = new ByteArrayOutputStream();
        try (InputStream in = app.getAssets().open("uhr.apk")) {
            byte[] b = new byte[16384];
            for (int n; (n = in.read(b)) > 0; ) apk.write(b, 0, n);
        } catch (IOException e) {
            Store.put(app, "watchSaid", Lang.t("In dieser App fehlt die Version für die Uhr."));
            return;
        }
        Store.put(app, "watchSaid", "sending");
        // What the watch answers may come first: that says more.
        Wear.send(app, Store.prefs(app).getString("watch", ""), Wear.APP, apk.toByteArray(), error -> { if (!error.isEmpty() || Store.prefs(app).getString("watchSaid", "").equals("sending")) Store.put(app, "watchSaid", error.isEmpty() ? "sent" : error); });
    }

    /** The app on the watch is open: it shakes by itself, and the notifications of the phone need not go there. */
    static boolean near(Context c) {
        SharedPreferences p = Store.prefs(c);
        return !p.getString("watch", "").isEmpty() && System.currentTimeMillis() - p.getLong("watchSeen", 0) < STALE;
    }

    /** Shown once with the next state. */
    static void say(Context c, String text) { if (near(c)) note = text; }

    /** After each change, also where several come at once. */
    static void push(Context c) {
        if (!near(c)) return;
        Context app = c.getApplicationContext();
        SOON.removeCallbacksAndMessages(SOON);
        SOON.postDelayed(() -> {
            String said = note, to = Store.prefs(app).getString("watch", "");
            note = "";
            if (!to.isEmpty()) Wear.send(app, to, state(app, said), error -> { if (!error.isEmpty()) Store.put(app, "watchError", error); });
        }, SOON, 120);
    }

    /** Times go as what is left or has passed: the two clocks may differ. */
    static String state(Context c, String said) {
        SharedPreferences p = Store.prefs(c);
        long now = System.currentTimeMillis(), start = Store.start(c), fresh = p.getLong("fresh", 0);
        try {
            JSONObject o = new JSONObject().put("v", 1).put("lang", Lang.code()).put("start", start).put("run", start == 0 ? -1 : now - start).put("rest", Math.max(0, Rest.until(c) - now)).put("restLen", p.getInt("restLen", 45)).put("pause", PAUSE).put("note", said);
            if (start == 0 && fresh != 0) o.put("last", p.getInt("last", 0)).put("sum", sum(c));
            JSONObject step = Coach.next(c);
            if (step != null) plan(c, o);
            o.put("done", sets(new JSONArray(Store.exercises(c))));
            if (step != null) o.put("step", new JSONObject().put("id", step.getString("id")).put("m", step.optJSONArray("m")).put("no", step.optInt("no")).put("of", step.optInt("of")).put("key", Coach.key(c, step)).put("n", step.getString("n")).put("k", step.getString("k")).put("label", step.optString("label")).put("text", step.optString("text")).put("each", step.optBoolean("each")).put("set", step.getJSONObject("set")));
            return o.toString();
        } catch (JSONException e) {
            return "{\"v\":1,\"run\":-1,\"rest\":0}";
        }
    }

    /** What is left: how many exercises and sets, and the muscles they are for. */
    private static void plan(Context c, JSONObject o) throws JSONException {
        JSONArray l = new JSONObject(Store.prefs(c).getString("coach", "{}")).getJSONArray("steps");
        Set<String> ids = new LinkedHashSet<>(), muscles = new LinkedHashSet<>();
        int left = 0;
        for (int n = 0; n < l.length(); n++) {
            JSONObject s = l.getJSONObject(n);
            JSONArray m = s.optJSONArray("m");
            ids.add(s.getString("id"));
            if (!s.optBoolean("again")) left++;
            for (int i = 0; m != null && i < m.length(); i++) muscles.add(m.getString(i));
        }
        o.put("left", left).put("ex", ids.size()).put("m", new JSONArray(muscles));
    }

    private static int sets(JSONArray ex) throws JSONException {
        int all = 0;
        for (int n = 0; n < ex.length(); n++) all += ex.getJSONObject(n).getJSONArray("sets").length();
        return all;
    }

    /** The training that just ended: sets, kilograms, and how much each muscle had to do, from 0 to 1. Counted as heatOf() of the page does. */
    static JSONObject sum(Context c) throws JSONException {
        JSONObject x = new JSONArray(Store.log(c)).optJSONObject(0);
        if (x == null) return new JSONObject();
        JSONArray ex = x.optJSONArray("ex"), sel = x.optJSONArray("sel");
        if (ex == null) ex = new JSONArray();
        JSONObject of = new JSONObject(Store.prefs(c).getString("musclesOf", "{}")), heat = new JSONObject();
        Map<String, Double> load = new HashMap<>();
        double kg = 0, most = 0;
        for (int n = 0; n < ex.length(); n++) {
            JSONObject e = ex.getJSONObject(n);
            JSONArray s = e.getJSONArray("sets"), m = of.optJSONArray(e.getString("id"));
            for (int i = 0; i < s.length(); i++) kg += s.getJSONObject(i).optDouble("r", 0) * s.getJSONObject(i).optDouble("w", 0);
            for (int i = 0; m != null && i < m.length(); i++) load.merge(m.getString(i), s.length() * (i == 0 ? 1 : 0.5), Double::sum);
        }
        for (int i = 0; sel != null && i < sel.length(); i++) most = Math.max(most, load.getOrDefault(sel.getString(i), 0.0));
        for (int i = 0; sel != null && i < sel.length(); i++) heat.put(sel.getString(i), most == 0 ? 0.3 : Math.round(load.getOrDefault(sel.getString(i), 0.5) / Math.max(3, most) * 100) / 100.0);
        return new JSONObject().put("sets", sets(ex)).put("kg", Math.round(kg)).put("heat", heat);
    }

    /** For the page: when a watch was here last, and what went wrong with it. */
    static String about(Context c) {
        SharedPreferences p = Store.prefs(c);
        String there = p.getString("watchApp", ""), mine = Updates.version(c);
        try {
            return new JSONObject().put("at", p.getLong("watchSeen", 0)).put("open", near(c)).put("error", p.getString("watchError", ""))
                    .put("app", there).put("mine", mine).put("old", !there.isEmpty() && Link.newer(mine, there)).put("said", p.getString("watchSaid", "")).toString();
        } catch (JSONException e) {
            return "{}";
        }
    }
}
