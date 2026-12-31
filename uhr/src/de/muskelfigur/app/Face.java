// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
package de.muskelfigur.app;

import android.animation.ValueAnimator;
import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RadialGradient;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.Typeface;
import android.os.SystemClock;
import android.view.HapticFeedbackConstants;
import android.view.MotionEvent;
import android.view.View;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** What stands on the round screen, drawn in a circle of 240 units whatever the size of the watch: ready, the next set, the break, the end. */
final class Face extends View {
    interface Tap {
        /** Something for the phone to do. */
        void ask(String what, JSONObject more);

        /** The drawing of an exercise that is not here yet. */
        void need(String id);

        /** The break ended by itself. */
        void over();

        void awake(boolean on);
    }

    private static final int DEEP = 0xFF02283A, BLACK = 0xFF000000, HALO = 0xFF011722, BOX = 0xFF0B3F57, ACCENT = 0xFFFED48C, WARM = 0xFFFB8A3C, HOT = 0xFFDE3426, PALE = 0xFFFEECC8, ON_ACCENT = 0xFF003A54, WHITE = 0xFFFFFFFF, SOFT = 0xFFB9D0DA, TRACK = 0xFF2F7694, MUSCLE = 0xFF6FA6BC, SKIN = 0xFF0E3A50;
    private static final int[] INK = {HALO, ACCENT, MUSCLE, SOFT, TRACK, WHITE};
    private static final Typeface PLAIN = Typeface.create("sans-serif", Typeface.NORMAL), BOLD = Typeface.create("sans-serif", Typeface.BOLD);
    private static final int NONE = 0, PLAY = 1, CHECK = 2, STOP = 3, SKIP = 4, CLOCK = 5;

    private static final class Spot {
        final RectF at;
        final String what;

        Spot(float l, float t, float r, float b, String what) {
            at = new RectF(l, t, r, b);
            this.what = what;
        }
    }

    private final Tap tap;
    private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG), ground = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Path path = new Path();
    private final RectF ring = new RectF();
    private final List<Spot> spots = new ArrayList<>();
    private final Runnable tick = this::invalidate;
    private JSONObject state;
    private String wrong = "", brief = "", note = "", key = "", picked = "r", kind = "", pressed, sent = "", screen = "";
    private double reps, weight; // reps are seconds or minutes where the exercise counts these
    private long began, restEnd, noteEnd, noteStart, savedAt = -10000, screenAt;
    private boolean waiting, asking, awake, running, each; // each: the set counts for each side

    Face(Context c, Tap tap) {
        super(c);
        this.tap = tap;
        setFocusable(true);
        setFocusableInTouchMode(true);
        setBackgroundColor(BLACK);
        ground.setShader(new RadialGradient(120, 112, 122, DEEP, BLACK, Shader.TileMode.CLAMP));
    }

    // What the phone says.
    void show(JSONObject o) {
        long now = SystemClock.elapsedRealtime(), left = o.optLong("rest"), run = o.optLong("run", -1);
        if (left == 0 && restEnd > 0 && restEnd - now < 1500) tap.over(); // the phone's clock was a moment faster than the next picture here
        state = o;
        waiting = false;
        wrong = "";
        running = run >= 0;
        if (!running) asking = false;
        began = now - Math.max(0, run); // below 0 where the watch was started after the training
        restEnd = left > 0 ? now + left : 0;
        if (!o.optString("note").isEmpty()) {
            note = o.optString("note");
            noteStart = now;
            noteEnd = now + 6000;
        }
        JSONObject step = o.optJSONObject("step"), set = step == null ? null : step.optJSONObject("set");
        String next = step == null ? "" : step.optString("key");
        if (sent.equals("set") && !next.equals(key)) { // the set that was tapped here is noted
            savedAt = now;
            performHapticFeedback(HapticFeedbackConstants.CONFIRM);
        }
        sent = "";
        // The numbers of this set stay as they were changed here, until there is another set.
        if (set != null && !next.equals(key)) {
            key = next;
            kind = step.optString("k");
            each = step.optBoolean("each");
            picked = "r";
            reps = set.optDouble(field(), 10);
            weight = set.optDouble("w", 0);
        }
        if (set == null) key = "";
        if (step != null && Moves.missing(step.optString("id"), now)) tap.need(step.optString("id"));
        describe();
        invalidate();
    }

    /** Brief where the set still stands on the screen. */
    void wrong(String text, String brief) {
        wrong = text;
        this.brief = brief;
        waiting = false;
        sent = "";
        describe();
        invalidate();
    }

    void turn(int steps) {
        if (key.isEmpty() || restEnd > 0 || !running || waiting || asking) return;
        change(steps, false);
        performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK);
    }

    private void change(int steps, boolean wide) {
        if (picked.equals("w")) weight = Math.max(0, Math.min(999, Math.round((weight + steps * (wide ? 2.5 : 0.5)) * 100) / 100.0));
        else reps = Math.max(1, Math.min(field().equals("s") ? 3600 : 999, reps + steps * (field().equals("s") ? 5 : 1)));
        describe();
        invalidate();
    }

    private void act(String what) {
        performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY);
        if (what.equals("less")) change(-1, true);
        else if (what.equals("more")) change(1, true);
        else if (what.equals("r") || what.equals("w")) picked = what;
        else if (what.equals("stop?")) asking = true;
        else if (what.equals("back")) asking = false;
        else if (!waiting) {
            JSONObject o = new JSONObject();
            try {
                if (what.equals("stop")) o.put("start", state.optLong("start"));
                if (what.equals("set")) o.put("key", key).put("set", new JSONObject().put(field(), reps).put("w", weight));
            } catch (JSONException e) {
                return;
            }
            waiting = true;
            wrong = "";
            asking = false;
            sent = what;
            tap.ask(what, o);
        }
        invalidate();
    }

    @Override
    public boolean onTouchEvent(MotionEvent e) {
        float z = getWidth() / 240f, x = e.getX() / z, y = e.getY() / z;
        if (e.getAction() == MotionEvent.ACTION_DOWN) {
            pressed = null;
            for (Spot s : spots) if (s.at.contains(x, y)) pressed = s.what;
        } else if (e.getAction() == MotionEvent.ACTION_UP) {
            String was = pressed;
            pressed = null;
            for (Spot s : spots) if (s.at.contains(x, y) && s.what.equals(was)) {
                act(was);
                break;
            }
        } else if (e.getAction() == MotionEvent.ACTION_CANCEL) {
            pressed = null;
        }
        invalidate();
        return true;
    }

    /** With TalkBack: a double tap does what the large button does. */
    @Override
    public boolean performClick() {
        super.performClick();
        if (state == null) act("hello"); else if (restEnd > 0) act("go"); else if (!running) act("start"); else if (!key.isEmpty()) act("set"); else act("rest");
        return true;
    }

    private void describe() {
        JSONObject step = state == null ? null : state.optJSONObject("step");
        setContentDescription(!wrong.isEmpty() ? wrong : state == null ? Lang.t("Verbinde mit dem Handy") : restEnd > 0 ? Lang.t("Pause läuft. Doppeltippen: weiter") : !running ? Lang.t("Bereit. Doppeltippen: Training starten")
                : step == null ? Lang.t("Training läuft. Doppeltippen: Pause starten") : step.optString("n") + ", " + step.optString("label") + ", " + number(reps) + " " + unit() + (two() ? ", " + number(weight) + Lang.t(" Kilogramm") : "") + Lang.t(". Doppeltippen: Satz fertig"));
    }

    /** Two numbers to set: a weight, and how often or how long. */
    private boolean two() { return kind.equals("w") || kind.equals("h"); }

    private String field() { return kind.equals("h") ? "s" : kind.equals("s") || kind.equals("m") ? kind : "r"; }

    private String unit() { return field().equals("s") ? each && !two() ? Lang.t("Sek. je Seite") : Lang.t("Sek.") : kind.equals("m") ? Lang.t("Min.") : each ? Lang.t("je Seite") : Lang.t("Wdh."); }

    static String number(double v) { return v == Math.rint(v) ? String.valueOf((long) v) : Lang.comma(String.valueOf(v)); }

    static String clock(long ms) {
        long s = Math.max(0, ms) / 1000;
        return s >= 3600 ? s / 3600 + ":" + two(s / 60 % 60) + ":" + two(s % 60) : s / 60 + ":" + two(s % 60);
    }

    private static String two(long n) { return n < 10 ? "0" + n : String.valueOf(n); }

    // The drawing.
    @Override
    protected void onDraw(Canvas c) {
        long now = SystemClock.elapsedRealtime();
        if (restEnd > 0 && now >= restEnd) {
            restEnd = 0;
            tap.over();
            describe();
        }
        if (awake != restEnd > 0) tap.awake(awake = restEnd > 0);
        String name = state == null ? "wait" : asking && running ? "stop" : now - savedAt < 750 ? "saved" : restEnd > 0 ? "rest" : !running ? state.has("sum") ? "end" : "ready" : state.optJSONObject("step") != null ? "set" : "free";
        if (!name.equals(screen)) {
            screen = name;
            screenAt = now;
        }
        float in = ease((now - screenAt) / 450f); // how far this screen has come in
        spots.clear();
        c.save();
        c.scale(getWidth() / 240f, getWidth() / 240f);
        c.drawCircle(120, 120, 120, ground);
        if (name.equals("wait")) {
            body(c, 120, 26, 76, null, in, now);
            title(c, wrong.isEmpty() ? Lang.t("Verbinde mit dem Handy") : wrong, 126, 16, 3);
            if (!wrong.isEmpty()) button(c, Lang.t("Nochmal"), "hello", NONE, 194, 118, true); else dots(c, now);
        } else if (name.equals("stop")) {
            icon(c, STOP, 120, 46, 15, HOT);
            title(c, Lang.t("Training beenden?"), 88, 19, 2);
            text(c, clock(now - began), 120, 110, 15, SOFT, false, 120);
            button(c, Lang.t("Beenden"), "stop", NONE, 144, 150, true);
            button(c, Lang.t("Zurück"), "back", NONE, 190, 118, false);
        } else if (name.equals("saved")) {
            saved(c, now);
        } else if (name.equals("rest")) {
            pause(c, now, in);
        } else if (name.equals("ready") || name.equals("end")) {
            ready(c, now, in);
        } else if (name.equals("set")) {
            set(c, now, in);
        } else {
            free(c, now, in);
        }
        if (noteEnd > now && !name.equals("saved")) confetti(c, now - noteStart);
        c.restore();
        next(now, name);
    }

    /** As often as something moves, and no more. */
    private void next(long now, String name) {
        removeCallbacks(tick);
        boolean moves = ValueAnimator.areAnimatorsEnabled();
        if (name.equals("saved") || name.equals("wait") && wrong.isEmpty() || now - screenAt < 500 || noteEnd > now && now - noteStart < 2800) postDelayed(tick, 25);
        else if (restEnd > 0) postDelayed(tick, Math.min(moves ? 50 : 200, Math.max(20, restEnd - now)));
        else if (name.equals("set") && moves) postDelayed(tick, 50);
        else if (running) postDelayed(tick, 1000 - (now - began) % 1000 + 5);
    }

    private static float ease(float u) {
        float v = 1 - Math.max(0, Math.min(1, u));
        return 1 - v * v * v;
    }

    private void ready(Canvas c, long now, float in) {
        JSONObject sum = state.optJSONObject("sum"), step = state.optJSONObject("step");
        int last = state.optInt("last"), ex = state.optInt("ex"), left = state.optInt("left");
        body(c, 92, 20, 106, sum == null ? null : sum.optJSONObject("heat"), in, now);
        body(c, 148, -20, 106, sum == null ? null : sum.optJSONObject("heat"), in, now);
        text(c, sum == null ? Lang.t("Bereit") : last + " min", 120, 148, 25, WHITE, true, 190);
        String under = !wrong.isEmpty() ? brief : sum != null ? sum.optInt("sets") > 0 ? count(sum.optInt("sets"), Lang.t("Satz"), Lang.t("Sätze")) + (sum.optLong("kg") > 0 ? ", " + thousands(sum.optLong("kg")) + " kg" : "") : Lang.t("Gespeichert")
                : step == null ? Lang.t("Ohne Tagesplan") : left > 0 ? count(ex, Lang.t("Übung"), Lang.t("Übungen")) + ", " + count(left, Lang.t("Satz"), Lang.t("Sätze")) : Lang.t("Zuerst ") + step.optString("n");
        text(c, under, 120, 164, 14, wrong.isEmpty() ? SOFT : ACCENT, false, 180);
        button(c, sum == null ? Lang.t("Start") : Lang.t("Neu starten"), "start", PLAY, 189, sum == null ? 122 : 156, sum == null);
        small(c, Lang.t("Pause ") + clock(state.optLong("pause", 45) * 1000), "rest", CLOCK);
    }

    private void set(Canvas c, long now, float in) {
        JSONObject step = state.optJSONObject("step");
        progress(c, now, in);
        // As large as it fits under the ring: the upper corners of its field must stay inside.
        Moves m = Moves.of(step.optString("id"));
        double shape = m == null ? 0.31 : m.shape(), a = shape * shape / 4 + 1, h = Math.min(64, (Math.sqrt(90 * 90 + 4 * a * (112 * 112 - 45 * 45)) - 90) / (2 * a));
        figure(c, step, now, (float) (120 - shape * h / 2), (float) (75 - h), (float) (shape * h), (float) h);
        text(c, step.optString("n"), 120, 91, 16, WHITE, true, 192);
        if (!wrong.isEmpty() || noteEnd > now) text(c, !wrong.isEmpty() ? brief : note, 120, 106, 13, ACCENT, true, 196);
        else sets(c, step, 102);
        boolean two = two();
        value(c, two ? 87 : 120, number(reps), unit(), "r");
        if (two) value(c, 153, number(weight), "kg", "w");
        disc(c, 29, "less");
        disc(c, 211, "more");
        button(c, Lang.t("Satz fertig"), "set", CHECK, 184, 154, true);
        small(c, clock(now - began), "stop?", STOP);
    }

    private void free(Canvas c, long now, float in) {
        progress(c, now, in);
        float beat = (float) (0.5 + 0.5 * Math.cos(now / 1000.0 * Math.PI));
        body(c, 120, 22, 62, null, in, now);
        text(c, clock(now - began), 120, 128, 40, WHITE, true, 200);
        paint.setColor(alpha(ACCENT, 0.35f + 0.65f * beat));
        c.drawCircle(120, 96 - 4, 3, paint);
        text(c, !wrong.isEmpty() ? brief : noteEnd > now ? note : Lang.t("Übung am Handy wählen"), 120, 148, 14, !wrong.isEmpty() || noteEnd > now ? ACCENT : SOFT, false, 190);
        button(c, Lang.t("Pause ") + clock(state.optLong("pause", 45) * 1000), "rest", CLOCK, 182, 142, true);
        small(c, Lang.t("Ende"), "stop?", STOP);
    }

    /** The ring empties and turns warm for the last seconds. In it what comes next. */
    private void pause(Canvas c, long now, float in) {
        long left = restEnd - now, all = Math.max(left, state.optLong("restLen", 45) * 1000);
        float part = in * left / all, warm = Math.max(0, Math.min(1, 1 - (left - 3000) / 7000f));
        arc(c, 111, 10, 0, 1, BOX);
        int color = blend(ACCENT, WARM, warm);
        for (int n = 0; n < 48; n++) { // from pale to full, so that it looks like it runs
            float a = part * n / 48, b = part * (n + 1) / 48;
            arc(c, 111, 10, a, b, blend(blend(color, BOX, 0.45f), color, (n + 1) / 48f));
        }
        double turn = Math.PI * 2 * part - Math.PI / 2;
        paint.setColor(WHITE);
        c.drawCircle(120 + 111 * (float) Math.cos(turn), 120 + 111 * (float) Math.sin(turn), 6.5f, paint);
        float jump = left < 3000 ? 1 + 0.1f * (1 - Math.min(1, (1000 - left % 1000) / 350f)) : 1;
        text(c, clock(left + 999), 120, 74 + 6 * (jump - 1), 48 * jump, left < 3000 ? color : WHITE, true, 180);
        JSONObject step = state.optJSONObject("step");
        if (step != null) {
            figure(c, step, now, 50, 82, 140, 73);
            boolean says = noteEnd > now;
            text(c, says ? note : step.optString("n"), 120, 170, says ? 14 : 15, says ? ACCENT : WHITE, true, 182);
            text(c, step.optString("text") + (step.optInt("of") > 0 ? Lang.t(", Satz ") + step.optInt("no") + Lang.t(" von ") + step.optInt("of") : ""), 120, 186, 13, SOFT, false, 160);
        } else {
            body(c, 120, 92, 74, null, 1, now);
            if (noteEnd > now) text(c, note, 120, 184, 14, ACCENT, true, 170);
        }
        paint.setColor("go".equals(pressed) ? WHITE : waiting ? BOX : ACCENT);
        c.drawCircle(120, 209, 15.5f, paint);
        icon(c, SKIP, 120, 209, 7, waiting ? SOFT : ON_ACCENT);
        spots.add(new Spot(76, 190, 164, 240, "go"));
    }

    /** The tap has arrived: a check that draws itself. */
    private void saved(Canvas c, long now) {
        float u = (now - savedAt) / 750f, grow = ease(u * 2.2f);
        paint.setColor(alpha(ACCENT, Math.max(0, 0.45f - u * 0.6f)));
        c.drawCircle(120, 120, 52 + 60 * ease(u * 1.2f), paint);
        paint.setColor(ACCENT);
        c.drawCircle(120, 120, 52 * grow, paint);
        float line = Math.max(0, Math.min(1, u * 2.4f - 0.35f)), first = Math.min(1, line / 0.36f), second = Math.max(0, (line - 0.36f) / 0.64f);
        if (line <= 0) return;
        path.reset();
        path.moveTo(98, 121);
        path.lineTo(98 + 15 * first, 121 + 15 * first);
        if (second > 0) path.lineTo(113 + 30 * second, 136 - 32 * second);
        stroke(ON_ACCENT, 8);
        c.drawPath(path, paint);
        paint.setStyle(Paint.Style.FILL);
    }

    // Parts of the pictures.
    /** All sets of the training around the rim: done, the one that comes, still open. */
    private void progress(Canvas c, long now, float in) {
        int done = state.optInt("done"), all = done + state.optInt("left");
        if (all < 2) {
            arc(c, 116, 4, 0, in, BOX);
            return;
        }
        if (all > 36) {
            arc(c, 116, 5, 0, 1, BOX);
            arc(c, 116, 5, 0, in * done / all, ACCENT);
            return;
        }
        float gap = 0.0125f + 0.006f, one = 1f / all;
        for (int n = 0; n < all; n++) {
            float a = n * one + gap / 2, b = (n + 1) * one - gap / 2;
            if (n > in * all) break;
            float glow = (float) (0.5 + 0.5 * Math.cos(now / 700.0 * Math.PI));
            arc(c, 116, 5, a, Math.max(a + 0.001f, b), n < done ? ACCENT : n == done ? blend(TRACK, WHITE, 0.35f + 0.65f * glow) : BOX);
        }
    }

    /** One dot for each set of this exercise. */
    private void sets(Canvas c, JSONObject step, float y) {
        int no = step.optInt("no"), of = step.optInt("of");
        if (of < 1 || of > 8) {
            text(c, step.optString("label"), 120, y + 4, 13, SOFT, false, 180);
            return;
        }
        float x = 120 - (of - 1) * 7f;
        for (int n = 1; n <= of; n++, x += 14) {
            if (n == no) {
                stroke(ACCENT, 2);
                c.drawCircle(x, y, 4, paint);
                paint.setStyle(Paint.Style.FILL);
            } else {
                paint.setColor(n < no ? ACCENT : TRACK);
                c.drawCircle(x, y, n < no ? 4 : 3, paint);
            }
        }
    }

    /** The exercise as it moves; without a drawing the body with its muscles. */
    private void figure(Canvas c, JSONObject step, long now, float x, float y, float w, float h) {
        Moves m = Moves.of(step.optString("id"));
        if (m != null) {
            m.draw(c, paint, ValueAnimator.areAnimatorsEnabled() ? now - screenAt : 0, x, y, w, h, INK);
            return;
        }
        JSONArray l = step.optJSONArray("m");
        if (l == null || l.length() == 0) return;
        boolean front = Body.front(l.optString(0));
        Body.draw(c, paint, front, x + w / 2, y, h, SKIN, id -> {
            for (int n = 0; n < l.length(); n++) if (l.optString(n).equals(id)) return n == 0 ? ACCENT : WARM;
            return TRACK;
        });
    }

    /** Front for a top above 0, back below. With heat: how much each muscle had to do. Without: what is planned. They light up one after the other. */
    private void body(Canvas c, float x, float top, float high, JSONObject heat, float in, long now) {
        JSONArray plan = state == null ? null : state.optJSONArray("m");
        Body.draw(c, paint, top > 0, x, Math.abs(top), high, SKIN, id -> {
            if (heat != null) return heat.has(id) ? blend(TRACK, heat(heat.optDouble(id)), in) : TRACK;
            for (int n = 0; plan != null && n < plan.length(); n++) if (plan.optString(n).equals(id)) return blend(TRACK, ACCENT, Math.max(0, Math.min(1, in * 2 - (float) n / plan.length())));
            if (state == null) return blend(TRACK, MUSCLE, (float) (0.5 + 0.5 * Math.cos(now / 600.0 * Math.PI)));
            return TRACK;
        });
    }

    /** The scale of the shared picture: pale, orange, red. */
    static int heat(double u) { return u < 0.5 ? blend(PALE, 0xFFFCAC48, (float) (u * 2)) : blend(0xFFFCAC48, HOT, (float) Math.min(1, u * 2 - 1)); }

    private void value(Canvas c, float x, String v, String unit, String what) {
        boolean on = picked.equals(what) || !two();
        if (on && two()) {
            paint.setColor(alpha(ACCENT, 0.13f));
            c.drawRoundRect(new RectF(x - 31, 111, x + 31, 158), 13, 13, paint);
        }
        paint.setTypeface(BOLD);
        paint.setTextSize(31);
        text(c, v, x, 140, Math.min(31, 31 * 57 / paint.measureText(v)), on ? ACCENT : WHITE, true, 90); // a number is never cut
        text(c, unit, x, 154, 12, on ? ACCENT : SOFT, false, two() ? 58 : 90);
        spots.add(new Spot(x - 33, 108, x + 33, 162, what));
    }

    private void disc(Canvas c, float x, String what) {
        boolean down = what.equals(pressed);
        paint.setColor(down ? TRACK : BOX);
        c.drawCircle(x, 135, down ? 19 : 18, paint);
        stroke(WHITE, 2.6f);
        c.drawLine(x - 6, 135, x + 6, 135, paint);
        if (what.equals("more")) c.drawLine(x, 129, x, 141, paint);
        paint.setStyle(Paint.Style.FILL);
        spots.add(new Spot(x - 26, 108, x + 25, 162, what));
    }

    private void button(Canvas c, String label, String what, int sign, float y, float w, boolean main) {
        boolean down = what.equals(pressed);
        float h = down ? 18.5f : 19;
        RectF r = new RectF(120 - w / 2, y - h, 120 + w / 2, y + h);
        int ink = waiting ? SOFT : main ? ON_ACCENT : WHITE;
        paint.setColor(waiting ? BOX : down ? main ? WHITE : TRACK : main ? ACCENT : BOX);
        c.drawRoundRect(r, h, h, paint);
        if (waiting) {
            long now = SystemClock.elapsedRealtime();
            for (int n = -1; n < 2; n++) {
                paint.setColor(alpha(SOFT, (float) (0.35 + 0.65 * Math.max(0, Math.cos((now / 180.0 - n) % (Math.PI * 2))))));
                c.drawCircle(120 + n * 12, y, 3.2f, paint);
            }
        } else {
            paint.setTypeface(BOLD);
            paint.setTextSize(17);
            float wide = Math.min(paint.measureText(label), w - (sign == NONE ? 20 : 42)), shift = sign == NONE ? 0 : 11;
            if (sign != NONE) icon(c, sign, 120 - wide / 2 - shift + 3, y, 7, ink);
            text(c, label, 120 + shift, y + 6, 17, ink, true, wide + 1);
        }
        spots.add(new Spot(r.left - 4, r.top - 3, r.right + 4, r.bottom + 3, what));
    }

    /** A sign and a word at the lower edge. Its field reaches to the rim. */
    private void small(Canvas c, String label, String what, int sign) {
        int ink = what.equals(pressed) ? WHITE : SOFT;
        paint.setTypeface(PLAIN);
        paint.setTextSize(12);
        float wide = paint.measureText(label);
        icon(c, sign, 120 - wide / 2 - 4, 219.5f, 4.5f, ink);
        text(c, label, 120 + 5, 224, 12, ink, false, 84);
        spots.add(new Spot(66, 208, 174, 240, what));
    }

    private void icon(Canvas c, int sign, float x, float y, float r, int color) {
        paint.setColor(color);
        path.reset();
        if (sign == PLAY || sign == SKIP) {
            float back = sign == SKIP ? 0.25f * r : 0;
            path.moveTo(x - 0.6f * r - back, y - 0.9f * r);
            path.lineTo(x + 0.95f * r - back, y);
            path.lineTo(x - 0.6f * r - back, y + 0.9f * r);
            path.close();
            c.drawPath(path, paint);
            if (sign == SKIP) c.drawRect(x + 0.72f * r, y - 0.9f * r, x + 1.05f * r, y + 0.9f * r, paint);
        } else if (sign == STOP) {
            c.drawRoundRect(new RectF(x - 0.8f * r, y - 0.8f * r, x + 0.8f * r, y + 0.8f * r), 0.25f * r, 0.25f * r, paint);
        } else if (sign == CHECK) {
            path.moveTo(x - 0.9f * r, y + 0.05f * r);
            path.lineTo(x - 0.25f * r, y + 0.7f * r);
            path.lineTo(x + 0.95f * r, y - 0.65f * r);
            stroke(color, 0.36f * r);
            c.drawPath(path, paint);
        } else if (sign == CLOCK) {
            stroke(color, 0.3f * r);
            c.drawCircle(x, y, 0.9f * r, paint);
            c.drawLine(x, y, x, y - 0.5f * r, paint);
            c.drawLine(x, y, x + 0.4f * r, y + 0.15f * r, paint);
        }
        paint.setStyle(Paint.Style.FILL);
    }

    private void dots(Canvas c, long now) {
        for (int n = -1; n < 2; n++) {
            paint.setColor(alpha(ACCENT, (float) (0.25 + 0.75 * Math.max(0, Math.cos((now / 220.0 - n) % (Math.PI * 2))))));
            c.drawCircle(120 + n * 14, 186, 4, paint);
        }
    }

    private void confetti(Canvas c, long ms) {
        if (ms > 2800 || !ValueAnimator.areAnimatorsEnabled()) return;
        int[] colors = {ACCENT, WHITE, MUSCLE, WARM};
        for (int n = 0; n < 34; n++) {
            float u = (ms - n % 9 * 70) / (1500f + n % 5 * 220);
            if (u < 0 || u > 1) continue;
            c.save();
            c.translate(n * 37 % 100 * 2.4f + 8 * (float) Math.sin(u * 7 + n), -12 + 264 * u);
            c.rotate((n % 2 == 0 ? 1 : -1) * (u * 520 + n * 30));
            paint.setColor(alpha(colors[n % 4], u > 0.8f ? (1 - u) * 5 : 1));
            c.drawRect(-3, -5, 3, 5, paint);
            c.restore();
        }
    }

    /** Part of a ring, from 0 at the top once around to 1. */
    private void arc(Canvas c, float r, float w, float from, float to, int color) {
        if (to <= from) return;
        stroke(color, w);
        ring.set(120 - r, 120 - r, 120 + r, 120 + r);
        c.drawArc(ring, from * 360 - 90, (to - from) * 360, false, paint);
        paint.setStyle(Paint.Style.FILL);
    }

    private void stroke(int color, float w) {
        paint.setColor(color);
        paint.setStyle(Paint.Style.STROKE);
        paint.setStrokeWidth(w);
        paint.setStrokeCap(Paint.Cap.ROUND);
        paint.setStrokeJoin(Paint.Join.ROUND);
    }

    private static int alpha(int color, float a) { return (color & 0xFFFFFF) | Math.round(255 * Math.max(0, Math.min(1, a))) << 24; }

    private static int blend(int a, int b, float u) {
        int out = 0xFF;
        for (int s = 16; s >= 0; s -= 8) out = out << 8 | Math.round((a >> s & 255) + ((b >> s & 255) - (a >> s & 255)) * u);
        return out;
    }

    private static String count(int n, String one, String many) { return n + " " + (n == 1 ? one : many); }

    static String thousands(long n) { return n < 1000 ? String.valueOf(n) : thousands(n / 1000) + (Lang.english() ? "," : ".") + String.valueOf(1000 + n % 1000).substring(1); }

    private int title(Canvas c, String s, float y, float size, int most) {
        paint.setTypeface(BOLD);
        paint.setTextSize(size);
        List<String> lines = new ArrayList<>();
        String line = "";
        for (String word : s.split(" ")) {
            String longer = line.isEmpty() ? word : line + " " + word;
            if (!line.isEmpty() && paint.measureText(longer) > 180) {
                lines.add(line);
                line = word;
            } else {
                line = longer;
            }
        }
        lines.add(line);
        while (lines.size() > most) lines.set(lines.size() - 2, lines.get(lines.size() - 2) + " " + lines.remove(lines.size() - 1));
        for (int n = 0; n < lines.size(); n++) text(c, lines.get(n), 120, y + n * size * 1.15f, size, WHITE, true, 190);
        return lines.size();
    }

    /** One line around x. Too long: first smaller, then cut. */
    private void text(Canvas c, String s, float x, float y, float size, int color, boolean bold, float most) {
        paint.setColor(color);
        paint.setTypeface(bold ? BOLD : PLAIN);
        paint.setTextSize(size);
        float w = paint.measureText(s);
        if (w > most) {
            paint.setTextSize(Math.max(size * 0.78f, size * most / w));
            while (s.length() > 2 && paint.measureText(s) > most) s = s.substring(0, s.length() - 2) + "…";
        }
        c.drawText(s, x - paint.measureText(s) / 2, y, paint);
    }
}
