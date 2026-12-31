// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
package de.muskelfigur.app;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.widget.Toast;
import java.io.IOException;
import java.io.InputStream;
import org.json.JSONException;
import org.json.JSONObject;

/** A file of the person's own: values from before the app, exercises, hints. It stays in the app's storage and leaves the phone only as part of what the person shares with the chat. */
final class Personal {
    static final int PICK = 13;

    private Personal() {}

    static String read(Context c) { return Store.prefs(c).getString("personal", ""); }

    @SuppressWarnings("deprecation")
    static void pick(MainActivity a) {
        try {
            a.startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).setType("*/*").addCategory(Intent.CATEGORY_OPENABLE), PICK);
        } catch (RuntimeException e) {
            Toast.makeText(a, Lang.t("Die Dateiauswahl lässt sich nicht öffnen."), Toast.LENGTH_LONG).show();
        }
    }

    static void arrived(MainActivity a, Uri from) {
        if (from == null) return;
        new Thread(() -> {
            String say = Lang.t("Eigene Daten importiert");
            try (InputStream in = a.getContentResolver().openInputStream(from)) {
                JSONObject o = new JSONObject(Chat.read(in)); // 2 MB at most
                if (!"muskel-figur".equals(o.optString("app"))) throw new JSONException("another file");
                Store.put(a, "personal", o.toString());
            } catch (IOException | JSONException | RuntimeException e) {
                say = Lang.t("Das ist keine passende Datei.");
            }
            String text = say;
            a.runOnUiThread(() -> {
                Toast.makeText(a, text, Toast.LENGTH_LONG).show();
                a.reload();
            });
        }).start();
    }
}
