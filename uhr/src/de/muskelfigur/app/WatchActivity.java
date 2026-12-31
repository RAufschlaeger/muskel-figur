// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
package de.muskelfigur.app;

import android.app.Activity;
import android.content.pm.PackageManager;
import android.media.AudioAttributes;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.view.InputDevice;
import android.view.MotionEvent;
import android.view.Window;
import android.view.WindowManager;
import org.json.JSONException;
import org.json.JSONObject;

/** The one page of the watch. All numbers live on the phone: this asks for them, shows them (Face) and sends back what was tapped. */
public final class WatchActivity extends Activity implements Face.Tap {
    static WatchActivity open;
    private static final long[] OVER = {0, 350, 150, 350, 150, 350}, GOOD = {0, 60, 80, 60, 80, 180};
    private final Handler clock = new Handler(Looper.getMainLooper());
    private Face face;
    private float turned;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        Lang.of(this, "");
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        face = new Face(this, this);
        setContentView(face);
        face.requestFocus();
    }

    @Override
    protected void onStart() {
        super.onStart();
        open = this;
        hello();
    }

    private void hello() {
        try {
            ask("hello", new JSONObject().put("app", getPackageManager().getPackageInfo(getPackageName(), 0).versionName));
        } catch (JSONException | PackageManager.NameNotFoundException e) {
            ask("hello", null);
        }
    }

    @Override
    protected void onStop() {
        clock.removeCallbacksAndMessages(null);
        open = null;
        // The phone then sends its notifications here again.
        Wear.send(this, Peer.phone, "{\"do\":\"bye\"}", error -> { });
        super.onStop();
    }

    void got(String text) {
        try {
            JSONObject o = new JSONObject(text);
            if (o.has("pic")) {
                Moves.keep(o.getString("pic"), o.optJSONObject("d"));
                face.invalidate();
                return;
            }
            clock.removeCallbacksAndMessages(null);
            Lang.of(this, o.optString("lang"));
            face.show(o);
            if (!o.optString("note").isEmpty()) shake(GOOD);
        } catch (JSONException e) {
            face.wrong(Lang.t("Die Antwort war nicht lesbar."), Lang.t("Antwort nicht lesbar"));
        }
    }

    @Override
    public void ask(String what, JSONObject more) {
        JSONObject o = more == null ? new JSONObject() : more;
        try {
            o.put("do", what);
        } catch (JSONException e) {
            return;
        }
        // The first time to all devices: the one that answers is the phone.
        Wear.send(this, Peer.phone, o.toString(), error -> clock.post(() -> { if (!error.isEmpty()) failed(error); }));
        clock.removeCallbacksAndMessages(null);
        clock.postDelayed(() -> failed(""), 7000);
    }

    /** Without a waiting time and without a word when it fails: there is a picture to take its place. */
    @Override
    public void need(String id) {
        try {
            Wear.send(this, Peer.phone, new JSONObject().put("do", "pic").put("id", id).toString(), error -> { });
        } catch (JSONException e) { /* then without */ }
    }

    private void failed(String error) {
        if (open != this) return;
        clock.removeCallbacksAndMessages(null);
        Peer.phone = null;
        if (error.isEmpty()) face.wrong(Lang.t("Keine Antwort. Ist Muskel Figur auf dem Handy aktuell?"), Lang.t("Keine Antwort, nochmal"));
        else if (error.equals(Wear.ALONE)) face.wrong(Lang.t("Handy nicht verbunden. Ist Bluetooth an?"), Lang.t("Handy nicht verbunden"));
        else if (error.equals(Wear.MISSING) || error.equals(Wear.SILENT)) face.wrong(Lang.t("Google Play-Dienste antworten nicht."), Lang.t("Play-Dienste antworten nicht"));
        else face.wrong(Lang.t("Fehler: ") + error, error);
    }

    @Override
    public void over() { shake(OVER); }

    /** The countdown stays on the screen. Otherwise the watch may go to sleep as usual. */
    @Override
    public void awake(boolean on) { if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); }

    private void shake(long[] how) {
        Vibrator v = getSystemService(Vibrator.class);
        if (v != null) v.vibrate(VibrationEffect.createWaveform(how, -1), new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build());
    }

    /** Bezel or crown: one notch is one step, clockwise is more. */
    @Override
    public boolean dispatchGenericMotionEvent(MotionEvent e) {
        if (e.getAction() != MotionEvent.ACTION_SCROLL || !e.isFromSource(InputDevice.SOURCE_ROTARY_ENCODER)) return super.dispatchGenericMotionEvent(e);
        turned -= e.getAxisValue(MotionEvent.AXIS_SCROLL);
        int steps = (int) turned;
        if (steps != 0) {
            turned -= steps;
            face.turn(steps);
        }
        return true;
    }
}
