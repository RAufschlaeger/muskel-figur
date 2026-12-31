// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
package de.muskelfigur.app;

import android.content.Context;
import android.speech.tts.TextToSpeech;

/** The voice of the phone, for the camera page, where whoever stands two metres away cannot read the screen, and for answers to spoken questions. Without a voice for the language it stays silent. */
final class Speak {
    private static TextToSpeech voice;
    private static boolean ready;
    private static String waiting, speaks = "";

    private Speak() {}

    /** Empty words stop it. */
    static synchronized void say(Context c, String text) {
        if (text.isEmpty()) {
            waiting = null;
            if (ready) voice.stop();
            return;
        }
        if (voice == null) {
            waiting = text;
            voice = new TextToSpeech(c.getApplicationContext(), status -> began(status));
        } else if (ready) {
            if (speaks.equals(Lang.code()) || tune()) voice.speak(text, TextToSpeech.QUEUE_FLUSH, null, "pose");
        } else {
            waiting = text;
        }
    }

    private static synchronized void began(int status) {
        if (status != TextToSpeech.SUCCESS || voice == null || !tune()) return;
        ready = true;
        if (waiting != null) voice.speak(waiting, TextToSpeech.QUEUE_FLUSH, null, "pose");
        waiting = null;
    }

    private static boolean tune() {
        boolean can = voice.setLanguage(Lang.voice()) >= TextToSpeech.LANG_AVAILABLE;
        speaks = can ? Lang.code() : "";
        return can;
    }

    static synchronized void close() {
        if (voice != null) voice.shutdown();
        voice = null;
        ready = false;
        waiting = null;
    }
}
