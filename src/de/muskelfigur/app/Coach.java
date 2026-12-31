// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
package de.muskelfigur.app;

import android.content.Context;
import android.content.SharedPreferences;
import java.time.LocalDate;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** The next set of the training, for the notification. The page works out the list of all sets that are left; here only the first one is taken off and noted. */
final class Coach {
    private Coach() {}

    /** {day, steps: [{id, n, g, k, m, set, rest, label, text, again}]} */
    static void put(Context c, String steps) {
        try {
            Store.put(c, "coach", new JSONObject().put("day", LocalDate.now().toString()).put("steps", new JSONArray(steps)).toString());
        } catch (JSONException e) {
            Store.put(c, "coach", "");
        }
    }

    /** Null where nothing is planned. A list of another day only counts for a training that already runs. */
    static JSONObject next(Context c) {
        SharedPreferences p = Store.prefs(c);
        String s = p.getString("coach", "");
        if (s.isEmpty()) return null;
        try {
            JSONObject o = new JSONObject(s);
            if (p.getLong("start", 0) == 0 && !LocalDate.now().toString().equals(o.getString("day"))) return null;
            return o.getJSONArray("steps").optJSONObject(0);
        } catch (JSONException e) {
            return null;
        }
    }

    /** Names one set of one training: how many of this exercise are noted already. With it, the same tap that arrives twice counts once. */
    static String key(Context c, JSONObject step) {
        int sets = 0;
        try {
            JSONArray l = new JSONArray(Store.exercises(c));
            for (int n = 0; n < l.length(); n++) if (l.getJSONObject(n).getString("id").equals(step.getString("id"))) sets = l.getJSONObject(n).getJSONArray("sets").length();
        } catch (JSONException e) { /* none yet */ }
        return step.optString("id") + "/" + sets + "/" + Store.start(c);
    }

    /** The set that stood in the notification is done. */
    static void done(Context c) { done(c, null, null); }

    /** From the watch it comes with its key, and with other numbers if they were changed there. */
    static void done(Context c, String key, JSONObject changed) {
        int rest;
        JSONObject did;
        long start;
        synchronized (Store.class) {
            JSONObject step = next(c);
            if (step == null || Store.start(c) == 0 || key != null && !key.equals(key(c, step))) return;
            start = Store.start(c);
            SharedPreferences p = Store.prefs(c);
            try {
                JSONObject all = new JSONObject(p.getString("coach", "{}"));
                if (changed != null) change(all.getJSONArray("steps"), step.getString("id"), cleaned(step.getString("k"), step.getJSONObject("set"), changed));
                step = all.getJSONArray("steps").getJSONObject(0);
                did = step;
                p.edit().putString("ex", withSet(p.getString("ex", "[]"), step)).putString("picks", withMuscles(p.getString("picks", "[]"), step.getJSONArray("m")))
                        .putString("coach", all.put("steps", without(all.getJSONArray("steps"), step.optBoolean("again"))).toString()).putLong("tapped", System.currentTimeMillis()).commit();
                rest = step.optInt("rest");
            } catch (JSONException e) {
                return;
            }
        }
        Cheer.best(c, did, start);
        if (rest > 0) Rest.start(c, rest); else Rest.stop(c); // both take the old notification with its button away
    }

    private static final String[][] FIELDS = {{"w", "r", "w"}, {"r", "r"}, {"s", "s"}, {"h", "s", "w"}, {"m", "m"}};

    /** The numbers of the step with those of the watch, as far as they make sense. */
    static JSONObject cleaned(String kind, JSONObject set, JSONObject changed) throws JSONException {
        JSONObject out = new JSONObject(set.toString());
        for (String[] f : FIELDS) {
            if (!f[0].equals(kind)) continue;
            for (int n = 1; n < f.length; n++) {
                double v = changed.optDouble(f[n], -1);
                if (v < (f[n].equals("w") ? 0 : 1) || v > (f[n].equals("s") ? 3600 : 999)) continue;
                v = f[n].equals("w") ? Math.round(v * 100) / 100.0 : Math.round(v);
                if (v == Math.rint(v)) out.put(f[n], (long) v); else out.put(f[n], v);
            }
        }
        return out;
    }

    /** This set and the ones that follow of the same exercise. What was a record with the old numbers may be none with these: the page looks again at the end. */
    private static void change(JSONArray steps, String id, JSONObject set) throws JSONException {
        for (int n = 0; n < steps.length(); n++) {
            JSONObject s = steps.getJSONObject(n);
            if (!s.getString("id").equals(id) || same(s.getJSONObject("set"), set)) continue;
            s.put("set", set).put("text", words(s.getString("k"), set) + (s.optBoolean("each") ? Lang.t(" je Seite") : "")).remove("best");
        }
    }

    private static boolean same(JSONObject a, JSONObject b) {
        for (String f : new String[] {"r", "w", "s", "m"}) if (a.optDouble(f, 0) != b.optDouble(f, 0)) return false;
        return true;
    }

    /** As setText() of the page writes it. */
    static String words(String kind, JSONObject set) {
        if (kind.equals("s") || kind.equals("h")) return number(set, "s") + " s" + (set.optDouble("w", 0) > 0 ? Lang.t(" mit ") + number(set, "w") + " kg" : "");
        if (kind.equals("m")) return number(set, "m") + " min";
        return kind.equals("w") && set.optDouble("w", 0) > 0 ? number(set, "r") + " × " + number(set, "w") + " kg" : number(set, "r") + Lang.t(" Wdh.");
    }

    private static String number(JSONObject set, String f) {
        double v = set.optDouble(f, 0);
        return v == Math.rint(v) ? String.valueOf((long) v) : Lang.comma(String.valueOf(v));
    }

    static String withSet(String ex, JSONObject step) throws JSONException {
        JSONArray l = new JSONArray(ex);
        JSONObject mine = null;
        for (int n = 0; n < l.length(); n++) if (l.getJSONObject(n).getString("id").equals(step.getString("id"))) mine = l.getJSONObject(n);
        if (mine == null) l.put(mine = new JSONObject().put("id", step.getString("id")).put("n", step.getString("n")).put("g", step.getString("g")).put("k", step.getString("k")).put("sets", new JSONArray()));
        mine.getJSONArray("sets").put(step.getJSONObject("set"));
        return l.toString();
    }

    static String withMuscles(String picks, JSONArray more) throws JSONException {
        JSONArray l = new JSONArray(picks);
        for (int n = 0; n < more.length(); n++) {
            boolean there = false;
            for (int i = 0; i < l.length(); i++) there |= l.getString(i).equals(more.getString(n));
            if (!there) l.put(more.getString(n));
        }
        return l.toString();
    }

    static JSONArray without(JSONArray steps, boolean again) throws JSONException {
        JSONArray l = new JSONArray();
        for (int n = again ? 0 : 1; n < steps.length(); n++) l.put(steps.get(n));
        return l;
    }
}
