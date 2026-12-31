// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
package de.muskelfigur.app;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.Uri;
import java.io.IOException;
import java.net.HttpURLConnection;
import java.net.URL;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Looks for a newer release in the GitHub repository that this app was built from (Repo.NAME). It sends nothing about the person, and the browser does the download. */
final class Updates {
    private static volatile boolean busy;

    private Updates() {}

    static String version(Context c) {
        try {
            return c.getPackageManager().getPackageInfo(c.getPackageName(), 0).versionName;
        } catch (PackageManager.NameNotFoundException e) {
            return "0";
        }
    }

    /** Off until the person says yes. Who used an app that already asked GitHub before there was this question keeps it on. */
    private static boolean auto(SharedPreferences p) { return p.getBoolean("newAuto", p.getLong("newAt", 0) != 0); }

    static String state(Context c) {
        SharedPreferences p = Store.prefs(c);
        String latest = p.getString("newVersion", "");
        try {
            return new JSONObject().put("version", version(c)).put("repo", Repo.NAME).put("auto", auto(p)).put("ask", !Repo.NAME.isEmpty() && !p.contains("newAuto") && p.getLong("newAt", 0) == 0).put("latest", latest).put("newer", !latest.isEmpty() && Link.newer(latest, version(c)))
                    .put("at", p.getLong("newAt", 0)).put("error", p.getString("newError", "")).put("busy", busy).toString();
        } catch (JSONException e) {
            return "{}";
        }
    }

    /** Once a day by itself where the person allowed it, or when the person asks. */
    static void check(MainActivity a, boolean asked) {
        Context c = a.getApplicationContext();
        SharedPreferences p = Store.prefs(c);
        if (Repo.NAME.isEmpty() || busy || !asked && (!auto(p) || Math.abs(System.currentTimeMillis() - p.getLong("newAt", 0)) < 86400000L)) return;
        busy = true;
        new Thread(() -> {
            String error = "";
            SharedPreferences.Editor e = p.edit();
            try {
                HttpURLConnection u = (HttpURLConnection) new URL("https://api.github.com/repos/" + Repo.NAME + "/releases/latest").openConnection();
                u.setConnectTimeout(15000);
                u.setReadTimeout(15000);
                u.setRequestProperty("Accept", "application/vnd.github+json");
                u.setRequestProperty("User-Agent", "Muskel-Figur");
                int code = u.getResponseCode();
                if (code == 404) {
                    error = Lang.t("Noch keine Version veröffentlicht.");
                } else if (code != 200) {
                    error = Lang.t("GitHub antwortet gerade nicht (") + code + ").";
                } else {
                    JSONObject o = new JSONObject(Chat.read(u.getInputStream()));
                    JSONArray files = o.getJSONArray("assets");
                    String url = "";
                    for (int n = 0; n < files.length(); n++) {
                        String f = files.getJSONObject(n).getString("browser_download_url");
                        if (f.startsWith("https://github.com/" + Repo.NAME + "/releases/download/") && f.endsWith("/Muskel-Figur.apk")) url = f;
                    }
                    if (url.isEmpty()) error = Lang.t("Die neueste Version enthält keine APK."); else e.putString("newVersion", o.getString("tag_name").replaceFirst("^v", "")).putString("newUrl", url);
                }
                u.disconnect();
            } catch (IOException x) {
                error = Lang.t("Keine Verbindung zu GitHub.");
            } catch (JSONException x) {
                error = Lang.t("Die Antwort von GitHub war nicht lesbar.");
            }
            e.putLong("newAt", System.currentTimeMillis()).putString("newError", error).commit();
            busy = false;
            a.runOnUiThread(a::refresh);
        }).start();
    }

    /** Opens the download, or else the page of the repository, in the browser. */
    static void open(MainActivity a, boolean download) {
        if (Repo.NAME.isEmpty()) return;
        String url = download ? Store.prefs(a).getString("newUrl", "") : "";
        a.open(new Intent(Intent.ACTION_VIEW, Uri.parse(url.isEmpty() ? "https://github.com/" + Repo.NAME : url)));
    }
}
