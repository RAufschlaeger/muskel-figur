// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
package de.muskelfigur.app;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import java.util.ArrayList;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Speech to text for the chat, only while the page asks for it. The app records nothing and keeps no sound: the speech service of the phone listens and hands over words.
 * It runs on the phone itself where the phone can do that (Android 12 and later). Else its service may send the sound to its maker, and the page asks for consent before.
 */
final class Listen {
    private static final int LANGUAGE_UNKNOWN = 12, LANGUAGE_MISSING = 13; // SpeechRecognizer.ERROR_LANGUAGE_..., Android 12 and later
    private static final long AGAIN = 86400000L; // how long the phone counts as unable after it said so
    private static SpeechRecognizer ear;
    private static volatile boolean on, done, here;
    private static volatile String text = "", error = "";

    private Listen() {}

    private static boolean local(Context c) {
        return Build.VERSION.SDK_INT >= 31 && SpeechRecognizer.isOnDeviceRecognitionAvailable(c) && System.currentTimeMillis() - Store.prefs(c).getLong("noear" + Lang.code(), 0) > AGAIN;
    }

    static String state(Context c) {
        boolean near = local(c);
        try {
            return new JSONObject().put("can", near || SpeechRecognizer.isRecognitionAvailable(c)).put("local", near).put("on", on).put("done", done).put("text", text).put("error", error).toString();
        } catch (JSONException e) {
            return "{}";
        }
    }

    /** The page took what was said. */
    static void taken() {
        done = false;
        text = error = "";
    }

    /** On the main thread, as the service wants it. */
    static void start(MainActivity a) {
        taken();
        if (a.checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            a.requestPermissions(new String[] {Manifest.permission.RECORD_AUDIO}, 5);
            return;
        }
        Speak.say(a, "");
        end();
        here = local(a);
        try {
            if (Build.VERSION.SDK_INT >= 31 && here) ear = SpeechRecognizer.createOnDeviceSpeechRecognizer(a);
            else ear = SpeechRecognizer.createSpeechRecognizer(a);
            ear.setRecognitionListener(new Ears(a));
            ear.startListening(asked(a));
            on = true;
        } catch (RuntimeException e) {
            end();
            error = Lang.t("Die Spracheingabe lässt sich auf diesem Handy nicht starten.");
        }
        a.heard();
    }

    private static Intent asked(Context c) {
        return new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM).putExtra(RecognizerIntent.EXTRA_LANGUAGE, Lang.voice().toLanguageTag())
                .putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true).putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, here).putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 2000).putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, c.getPackageName());
    }

    static void denied(MainActivity a) {
        error = Lang.t("Ohne Mikrofon-Erlaubnis geht die Spracheingabe nicht. Du kannst sie in den App-Infos erlauben.");
        a.heard();
    }

    /** The person had enough: what was understood so far stays in the field and is not sent. */
    static void stop(MainActivity a) {
        if (!on) return;
        end();
        a.heard();
    }

    private static void end() {
        on = false;
        if (ear != null) {
            ear.cancel();
            ear.destroy();
        }
        ear = null;
    }

    private static final class Ears implements RecognitionListener {
        private final MainActivity a;

        Ears(MainActivity a) { this.a = a; }

        private String best(Bundle b) {
            ArrayList<String> l = b == null ? null : b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
            return l == null || l.isEmpty() || l.get(0) == null ? "" : l.get(0).trim();
        }

        @Override
        public void onPartialResults(Bundle b) {
            String now = best(b);
            if (!on || now.isEmpty()) return;
            text = now;
            a.heard();
        }

        @Override
        public void onResults(Bundle b) {
            if (!on) return;
            String all = best(b);
            if (!all.isEmpty()) text = all;
            end();
            done = !text.isEmpty();
            if (!done) error = Lang.t("Ich habe nichts verstanden. Tippe noch einmal auf das Mikrofon.");
            a.heard();
        }

        @Override
        public void onError(int code) {
            if (!on) return;
            boolean fine = code == SpeechRecognizer.ERROR_NO_MATCH || code == SpeechRecognizer.ERROR_SPEECH_TIMEOUT || code == SpeechRecognizer.ERROR_AUDIO || code == SpeechRecognizer.ERROR_RECOGNIZER_BUSY || code == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS;
            if (here && !fine) { // the phone cannot do it alone: the next tap asks for the service
                if (code == LANGUAGE_MISSING && Build.VERSION.SDK_INT >= 33 && ear != null) ear.triggerModelDownload(asked(a));
                Store.prefs(a).edit().putLong("noear" + Lang.code(), System.currentTimeMillis()).commit();
            }
            end();
            error = code == LANGUAGE_MISSING ? Lang.t("Das Sprachpaket fehlt noch und wird geladen, wenn dein Handy das erlaubt. Tippe noch einmal, um solange den Sprachdienst zu nutzen.")
                    : code == LANGUAGE_UNKNOWN ? Lang.t("Dein Handy kann diese Sprache nicht selbst erkennen. Tippe noch einmal, um den Sprachdienst zu nutzen.")
                    : code == SpeechRecognizer.ERROR_NO_MATCH || code == SpeechRecognizer.ERROR_SPEECH_TIMEOUT ? Lang.t("Ich habe nichts verstanden. Tippe noch einmal auf das Mikrofon.")
                    : code == SpeechRecognizer.ERROR_NETWORK || code == SpeechRecognizer.ERROR_NETWORK_TIMEOUT ? Lang.t("Der Sprachdienst braucht gerade Internet.")
                    : code == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS ? Lang.t("Dem Sprachdienst deines Handys fehlt die Mikrofon-Erlaubnis.")
                    : code == SpeechRecognizer.ERROR_AUDIO || code == SpeechRecognizer.ERROR_RECOGNIZER_BUSY ? Lang.t("Das Mikrofon ist gerade belegt.")
                    : Lang.t("Die Spracheingabe hat nicht geklappt. Versuche es noch einmal.");
            a.heard();
        }

        @Override
        public void onReadyForSpeech(Bundle b) {}

        @Override
        public void onBeginningOfSpeech() {}

        @Override
        public void onRmsChanged(float loud) {}

        @Override
        public void onBufferReceived(byte[] sound) {}

        @Override
        public void onEndOfSpeech() {}

        @Override
        public void onEvent(int type, Bundle b) {}
    }
}
