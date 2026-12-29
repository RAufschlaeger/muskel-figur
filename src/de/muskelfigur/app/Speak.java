// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
package de.muskelfigur.app;

import android.content.Context;
import android.speech.tts.TextToSpeech;
import java.util.Locale;

/** The voice of the phone, for the camera page: whoever stands two metres away cannot read the screen. Without a German voice it stays silent. */
final class Speak {
    private static TextToSpeech voice;
    private static boolean ready;
    private static String waiting;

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
            voice.speak(text, TextToSpeech.QUEUE_FLUSH, null, "pose");
        } else {
            waiting = text;
        }
    }

    private static synchronized void began(int status) {
        if (status != TextToSpeech.SUCCESS || voice == null || voice.setLanguage(Locale.GERMANY) < TextToSpeech.LANG_AVAILABLE) return;
        ready = true;
        if (waiting != null) voice.speak(waiting, TextToSpeech.QUEUE_FLUSH, null, "pose");
        waiting = null;
    }

    static synchronized void close() {
        if (voice != null) voice.shutdown();
        voice = null;
        ready = false;
        waiting = null;
    }
}
