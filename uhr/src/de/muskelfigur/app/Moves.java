// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
package de.muskelfigur.app;

import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import java.util.HashMap;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** The moving figure of an exercise. The phone sends it as lines and circles in a few poses (watch.part.js); between two poses each number goes in a straight line. */
final class Moves {
    private static final Map<String, Moves> ALL = new HashMap<>();
    private static final Map<String, Long> ASKED = new HashMap<>();
    // color, width, radius, closed, strength, how many numbers; lengths times 10
    private final int[][] shapes, poses;
    private final float[] box = new float[4];
    private final boolean loop;
    private final int steps;
    private final Path path = new Path();

    private Moves(JSONObject o) throws JSONException {
        shapes = table(o.getJSONArray("s"));
        poses = table(o.getJSONArray("f"));
        for (int n = 0; n < 4; n++) box[n] = (float) o.getJSONArray("box").getDouble(n);
        loop = o.optBoolean("loop");
        steps = Math.max(1, o.optInt("steps", 6));
        int all = 0;
        for (int[] s : shapes) all += s[5];
        for (int[] p : poses) if (p.length != all) throw new JSONException("numbers");
        if (poses.length == 0 || box[2] <= 0 || box[3] <= 0) throw new JSONException("empty");
    }

    private static int[][] table(JSONArray a) throws JSONException {
        int[][] t = new int[a.length()][];
        for (int n = 0; n < t.length; n++) {
            JSONArray r = a.getJSONArray(n);
            t[n] = new int[r.length()];
            for (int i = 0; i < t[n].length; i++) t[n][i] = r.getInt(i);
        }
        return t;
    }

    static void keep(String id, JSONObject o) {
        try {
            if (o != null) ALL.put(id, new Moves(o));
        } catch (JSONException e) { /* the body then stands in for it */ }
    }

    static Moves of(String id) { return ALL.get(id); }

    /** True once in a while for a drawing that is not here yet. */
    static boolean missing(String id, long now) {
        Long last = ASKED.get(id);
        if (id.isEmpty() || ALL.containsKey(id) || last != null && now - last < 10000) return false;
        ASKED.put(id, now);
        return true;
    }

    /** Width for a height of 1. */
    float shape() { return box[2] / box[3]; }

    /** Which pose at this time: there and back in 1.3 s each with a rest of 0.5 s, or round and round. The same beat as on the phone. */
    private float pose(long ms) {
        int last = poses.length - 1;
        if (last < 1) return 0;
        if (loop) return ms % (900L * poses.length / steps) / 900f * steps;
        long part = ms % 3600;
        double u = Math.max(0, (part % 1800 - 500) / 1300.0), e = (1 - Math.cos(Math.PI * u)) / 2;
        return (float) (part < 1800 ? e : 1 - e) * last;
    }

    /** Fits its box into the field. ink: the colors by number, as WATCH_INK of the page names them. */
    void draw(Canvas c, Paint paint, long ms, float left, float top, float wide, float high, int[] ink) {
        float at = pose(ms), z = Math.min(wide / box[2], high / box[3]);
        int one = (int) at % poses.length, two = loop ? (one + 1) % poses.length : Math.min(one + 1, poses.length - 1);
        float u = at - (int) at;
        c.save();
        c.translate(left + (wide - box[2] * z) / 2, top + (high - box[3] * z) / 2);
        c.scale(z, z);
        c.translate(-box[0], -box[1]);
        c.clipRect(box[0], box[1], box[0] + box[2], box[1] + box[3]);
        int n = 0;
        for (int[] s : shapes) {
            int color = ink[Math.max(0, Math.min(ink.length - 1, s[0]))];
            paint.setColor((color & 0xFFFFFF) | (int) ((color >>> 24) * Math.min(10, s[4]) / 10f) << 24);
            paint.setStyle(s[1] > 0 ? Paint.Style.STROKE : Paint.Style.FILL);
            paint.setStrokeWidth(s[1] / 10f);
            paint.setStrokeCap(Paint.Cap.ROUND);
            paint.setStrokeJoin(Paint.Join.ROUND);
            if (s[2] > 0) {
                c.drawCircle(num(one, two, u, n), num(one, two, u, n + 1), s[2] / 10f, paint);
            } else {
                path.reset();
                for (int i = 0; i + 1 < s[5]; i += 2) if (i == 0) path.moveTo(num(one, two, u, n), num(one, two, u, n + 1)); else path.lineTo(num(one, two, u, n + i), num(one, two, u, n + i + 1));
                if (s[3] == 1) path.close();
                c.drawPath(path, paint);
            }
            n += s[5];
        }
        c.restore();
        paint.setStyle(Paint.Style.FILL);
    }

    private float num(int one, int two, float u, int n) { return (poses[one][n] * (1 - u) + poses[two][n] * u) / 10; }
}
