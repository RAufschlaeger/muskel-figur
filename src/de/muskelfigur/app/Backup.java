// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
package de.muskelfigur.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.util.Base64;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.security.GeneralSecurityException;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Keeps all that the app holds on the person's own OpenClaw server, next to the chat (the plugin in openclaw-backup/ takes it), and brings it back. */
final class Backup {
    /** What belongs to this phone or this moment, and not to the person. */
    private static final List<String> LEFT_OUT = Arrays.asList("start", "rest", "restLen", "coach", "tapped", "freshwins", "pics", "musclesOf", "watch", "watchSeen", "watchError", "nudgeplan", "agentday", "fresh", "hcAt", "hcDay", "hcGranted", "hcError", "medlast", "nudged", "requested", "photofresh", "phototarget", "newVersion", "newUrl", "newAt", "newError");
    private static final String BEFORE = "before-restore.bin";
    private static boolean busy;

    private Backup() {}

    /** Something the person can mend, with a word for the page: plugin, choose, password, off. */
    private static final class Need extends IOException {
        final String what;

        Need(String what, String say) {
            super(say);
            this.what = what;
        }
    }

    static SharedPreferences prefs(Context c) { return c.getApplicationContext().getSharedPreferences("backup", Context.MODE_PRIVATE); }

    static boolean on(Context c) { return prefs(c).getBoolean("on", false); }

    static String state(Context c) {
        SharedPreferences p = prefs(c);
        boolean now;
        synchronized (Backup.class) { now = busy; }
        try {
            return new JSONObject().put("on", on(c)).put("busy", now).put("at", p.getLong("at", 0)).put("since", p.getLong("since", 0)).put("error", p.getString("error", "")).put("need", p.getString("need", "")).put("locked", !p.getString("pass", "").isEmpty())
                    .put("list", new JSONArray(p.getString("list", "[]"))).put("undo", new File(c.getFilesDir(), BEFORE).exists()).put("said", p.getString("said", "")).toString();
        } catch (JSONException e) {
            return "{}";
        }
    }

    /** Null keeps the password as it is. A new one means that all goes up again. */
    static String turnOn(Context c, String password) {
        SharedPreferences.Editor e = prefs(c).edit().putBoolean("on", true).putString("need", "").putString("error", "");
        if (prefs(c).getLong("since", 0) == 0) e.putLong("since", System.currentTimeMillis());
        if (password != null) {
            try {
                e.putString("pass", password.isEmpty() ? "" : Chat.lock(password)).putString("salt", Base64.encodeToString(Crypt.random(16), Base64.NO_WRAP)).putString("hash", "").putString("sent", "[]").putBoolean("anew", true);
            } catch (Exception x) {
                return Lang.t("Das Passwort ließ sich nicht sicher speichern.");
            }
        }
        e.commit();
        BackupJob.plan(c);
        return "";
    }

    static void turnOff(Context c) {
        prefs(c).edit().putBoolean("on", false).putString("need", "").putString("error", "").putLong("since", 0).commit();
        BackupJob.plan(c);
    }

    /** The person looked at the backup of an earlier installation and wants to go on without it. It stays, under its days. */
    static void goOn(Context c) { prefs(c).edit().putBoolean("known", true).putString("need", "").commit(); }

    static void start(MainActivity a, String what, String day, String password) {
        Context c = a.getApplicationContext();
        new Thread(() -> {
            if (what.equals("save")) save(c, true); else if (what.equals("restore")) restore(c, day, password); else if (what.equals("undo")) undo(c); else if (what.equals("wipe")) wipe(c);
            boolean done = !prefs(c).getString("said", "").isEmpty();
            a.runOnUiThread(() -> { if (done && (what.equals("restore") || what.equals("undo"))) a.reload(); else a.refresh(); });
        }).start();
        new android.os.Handler(android.os.Looper.getMainLooper()).postDelayed(a::refresh, 400); // the page shows that it runs
    }

    /** Returns false where it is worth to try again later. */
    static boolean save(Context c, boolean asked) {
        if (!on(c) || !begin()) return true;
        boolean fine = true;
        SharedPreferences p = prefs(c);
        SharedPreferences.Editor e = p.edit();
        try {
            JSONObject there = look(c, e);
            if (!p.getBoolean("known", false) && there.getJSONArray("data").length() > 0) throw new Need("choose", Lang.t("Auf dem Server liegt schon ein Backup."));
            String password = password(c);
            byte[] salt = Base64.decode(p.getString("salt", ""), Base64.NO_WRAP), all = collect(c).toString().getBytes(StandardCharsets.UTF_8);
            String hash = Crypt.sha(all), day = LocalDate.now().toString();
            Set<String> remote = names(there.getJSONArray("photos")), sent = names(new JSONArray(p.getString("sent", "[]"))), mine = photos(c);
            boolean anew = p.getBoolean("anew", false);
            // The photos first: a state never names one that is not there.
            for (String id : mine) {
                if (!anew && remote.contains(id)) continue;
                File f = Photos.file(c, id);
                if (f == null || !f.exists()) continue;
                put(c, "/photo/" + id, day, Crypt.pack(Files.readAllBytes(f.toPath()), password, salt));
            }
            if (there.getJSONArray("data").length() == 0 || !hash.equals(p.getString("hash", ""))) put(c, "/data", day, Crypt.pack(all, password, salt));
            // What the person deleted here goes there too. Photos that this phone never sent stay.
            for (String id : sent) if (!mine.contains(id) && remote.contains(id)) call(c, "DELETE", "/photo/" + id, day, null);
            look(c, e);
            e.putString("hash", hash).putString("sent", new JSONArray(mine).toString()).putBoolean("known", true).putBoolean("anew", false).putLong("at", System.currentTimeMillis()).putString("error", "").putString("need", "");
        } catch (Exception x) {
            fine = x instanceof Need;
            explain(e, x);
        } finally {
            e.putString("said", "").commit();
            end();
        }
        return fine;
    }

    private static void restore(Context c, String day, String password) {
        if (!day.matches("\\d{4}-\\d{2}-\\d{2}") || !begin()) return;
        SharedPreferences.Editor e = prefs(c).edit().putString("error", "").putString("need", "").putString("said", "");
        try {
            byte[] b = call(c, "GET", "/data/" + day, day, null);
            String pass = password.isEmpty() ? password(c) : password;
            if (Crypt.locked(b) && pass.isEmpty()) throw new Need("password", Lang.t("Dieses Backup ist mit einem Passwort geschützt."));
            JSONObject o = open(b, pass);
            // All photos are fetched before anything is replaced.
            Set<String> want = names(o.getJSONArray("photos"));
            int missing = 0;
            for (String id : want) {
                File f = Photos.file(c, id);
                if (f == null || f.exists()) continue;
                try {
                    write(f, Crypt.unpack(call(c, "GET", "/photo/" + id, day, null), pass));
                } catch (Missing | GeneralSecurityException x) {
                    missing++;
                }
            }
            write(new File(c.getFilesDir(), BEFORE), Crypt.pack(collect(c).toString().getBytes(StandardCharsets.UTF_8), "", new byte[16]));
            fill(c, o);
            if (Crypt.locked(b) && prefs(c).getString("pass", "").isEmpty()) e.putString("pass", Chat.lock(pass)).putString("salt", Base64.encodeToString(Crypt.random(16), Base64.NO_WRAP)).putBoolean("anew", true);
            e.putBoolean("known", true).putString("hash", "").putString("sent", new JSONArray(want).toString()).putString("said", Lang.t("Stand vom ") + (Lang.english() ? day : day.substring(8) + "." + day.substring(5, 7) + ".") + Lang.t(" wiederhergestellt.") + (missing == 0 ? "" : " " + missing + (missing == 1 ? Lang.t(" Foto fehlte") : Lang.t(" Fotos fehlten")) + Lang.t(" auf dem Server.")));
        } catch (Exception x) {
            explain(e, x);
        } finally {
            e.commit();
            end();
        }
    }

    /** Back to what was here before the last restore. */
    private static void undo(Context c) {
        File f = new File(c.getFilesDir(), BEFORE);
        if (!f.exists() || !begin()) return;
        SharedPreferences.Editor e = prefs(c).edit().putString("error", "").putString("said", "");
        try {
            fill(c, open(Files.readAllBytes(f.toPath()), ""));
            f.delete();
            e.putString("hash", "").putString("sent", "[]").putString("said", Lang.t("Der vorherige Stand ist zurück."));
        } catch (Exception x) {
            explain(e, x);
        } finally {
            e.commit();
            end();
        }
    }

    private static void wipe(Context c) {
        if (!begin()) return;
        SharedPreferences.Editor e = prefs(c).edit();
        try {
            call(c, "DELETE", "", "", null);
            e.putBoolean("on", false).putString("list", "[]").putString("hash", "").putString("sent", "[]").putLong("at", 0).putLong("since", 0).putString("error", "").putString("need", "").putString("said", Lang.t("Das Backup auf dem Server ist gelöscht."));
        } catch (Exception x) {
            explain(e, x);
        } finally {
            e.commit();
            end();
            BackupJob.plan(c);
        }
    }

    private static synchronized boolean begin() {
        if (busy) return false;
        return busy = true;
    }

    private static synchronized void end() { busy = false; }

    private static void explain(SharedPreferences.Editor e, Exception x) {
        String say = x instanceof Need || x.getClass() == IOException.class || x instanceof Missing ? x.getMessage()
                : x instanceof GeneralSecurityException ? Lang.t("Das Passwort passt nicht zu diesem Backup.")
                : x instanceof IOException ? Lang.t("Dein Server ist gerade nicht erreichbar. Ist Tailscale an?") : Lang.t("Das Backup war nicht lesbar.");
        e.putString("error", say == null ? Lang.t("Verbindung unterbrochen.") : say).putString("need", x instanceof Need ? ((Need) x).what : x instanceof GeneralSecurityException ? "password" : "");
    }

    /** All settings and entries, with their kinds, in a fixed order. Never an access key. */
    private static JSONObject collect(Context c) throws JSONException {
        JSONObject all = new JSONObject();
        for (Map.Entry<String, ?> x : new TreeMap<String, Object>(Store.prefs(c).getAll()).entrySet()) {
            Object v = x.getValue();
            String kind = v instanceof String ? "s" : v instanceof Boolean ? "b" : v instanceof Integer ? "i" : v instanceof Long ? "l" : null;
            if (kind != null && !LEFT_OUT.contains(x.getKey())) all.put(x.getKey(), new JSONArray().put(kind).put(v));
        }
        SharedPreferences chat = Chat.prefs(c);
        return new JSONObject().put("app", "muskel-figur-backup").put("version", 1).put("training", all).put("photos", new JSONArray(photos(c)))
                .put("chat", new JSONObject().put("msgs", chat.getString("msgs", "[]")).put("share", chat.getString("share", "{}")));
    }

    private static JSONObject open(byte[] b, String password) throws IOException, GeneralSecurityException, JSONException {
        JSONObject o = new JSONObject(new String(Crypt.unpack(b, password), StandardCharsets.UTF_8));
        if (!"muskel-figur-backup".equals(o.optString("app"))) throw new IOException(Lang.t("Das ist kein Backup dieser App."));
        if (o.getInt("version") > 1) throw new IOException(Lang.t("Dieses Backup stammt aus einer neueren Version. Aktualisiere zuerst die App."));
        return o;
    }

    /** In one step: either all of it is replaced or nothing. */
    private static void fill(Context c, JSONObject o) throws JSONException {
        synchronized (Store.class) {
            SharedPreferences.Editor e = Store.prefs(c).edit();
            for (String k : Store.prefs(c).getAll().keySet()) if (!LEFT_OUT.contains(k)) e.remove(k);
            JSONObject all = o.getJSONObject("training");
            for (java.util.Iterator<String> i = all.keys(); i.hasNext(); ) {
                String k = i.next(), kind = all.getJSONArray(k).getString(0);
                JSONArray v = all.getJSONArray(k);
                if (LEFT_OUT.contains(k)) continue;
                if (kind.equals("s")) e.putString(k, v.getString(1)); else if (kind.equals("b")) e.putBoolean(k, v.getBoolean(1)); else if (kind.equals("i")) e.putInt(k, v.getInt(1)); else if (kind.equals("l")) e.putLong(k, v.getLong(1));
            }
            e.commit();
        }
        JSONObject chat = o.getJSONObject("chat");
        Chat.put(c, "msgs", chat.getString("msgs"));
        Chat.put(c, "share", chat.getString("share"));
        Store.changed(c);
        Meds.update(c);
        Nudge.update(c);
    }

    private static Set<String> photos(Context c) throws JSONException {
        JSONArray l = new JSONArray(Store.prefs(c).getString("photos", "[]"));
        Set<String> out = new java.util.TreeSet<>();
        for (int n = 0; n < l.length(); n++) out.add(l.getJSONObject(n).getString("id"));
        return out;
    }

    private static Set<String> names(JSONArray l) throws JSONException {
        Set<String> out = new HashSet<>();
        for (int n = 0; n < l.length(); n++) out.add(l.getString(n));
        return out;
    }

    private static void write(File f, byte[] b) throws IOException {
        File part = new File(f.getPath() + ".part");
        try (FileOutputStream o = new FileOutputStream(part)) { o.write(b); }
        if (!part.renameTo(f)) throw new IOException(Lang.t("Kein Platz auf dem Handy."));
    }

    private static String password(Context c) throws Exception {
        String p = prefs(c).getString("pass", "");
        return p.isEmpty() ? "" : Chat.open(p);
    }

    private static final class Missing extends IOException {
        Missing() { super(Lang.t("Dieser Stand liegt nicht mehr auf dem Server.")); }
    }

    /** What is there. Without the plugin the gateway answers with a page of its own. */
    private static JSONObject look(Context c, SharedPreferences.Editor e) throws Exception {
        try {
            JSONObject o = new JSONObject(new String(call(c, "GET", "", "", null), StandardCharsets.UTF_8));
            if (!"muskel-figur".equals(o.optString("backup"))) throw new JSONException("another service");
            e.putString("list", o.getJSONArray("data").toString());
            return o;
        } catch (JSONException | Missing x) {
            throw new Need("plugin", Lang.t("Auf dem Server fehlt noch die Erweiterung für Backups."));
        }
    }

    private static void put(Context c, String path, String day, byte[] b) throws Exception {
        JSONObject o = new JSONObject(new String(call(c, "PUT", path, day, b), StandardCharsets.UTF_8));
        if (!Crypt.sha(b).equals(o.optString("sha256"))) throw new IOException(Lang.t("Das Backup kam nicht vollständig an."));
    }

    private static byte[] call(Context c, String how, String path, String day, byte[] b) throws Exception {
        SharedPreferences p = Chat.prefs(c);
        String url = p.getString("url", "");
        if (!"claw".equals(p.getString("kind", "")) || !url.endsWith("/v1")) throw new Need("off", Lang.t("Verbinde zuerst im Chat deinen OpenClaw-Agenten."));
        HttpURLConnection u = (HttpURLConnection) new URL(url.substring(0, url.length() - 3) + "/muskel-figur/backup" + path).openConnection();
        try {
            u.setInstanceFollowRedirects(false); // the key goes to this address and no other
            u.setConnectTimeout(15000);
            u.setReadTimeout(60000);
            u.setRequestMethod(how);
            u.setRequestProperty("Authorization", "Bearer " + Chat.open(p.getString("key", "")));
            if (b != null) {
                u.setDoOutput(true);
                u.setFixedLengthStreamingMode(b.length);
                u.setRequestProperty("Content-Type", "application/octet-stream");
                u.setRequestProperty("X-Day", day);
                u.setRequestProperty("X-Sha256", Crypt.sha(b));
                try (OutputStream o = u.getOutputStream()) { o.write(b); }
            }
            int code = u.getResponseCode();
            if (code == 401 || code == 403) throw new IOException(Lang.t("Der Server hat das Token abgelehnt. Prüfe es in den Chat-Einstellungen."));
            if (code == 404) throw new Missing();
            if (code != 200) throw new IOException(code == 503 ? Lang.t("Dein Server startet gerade. Versuche es gleich noch einmal.") : Lang.t("Der Server hat das Backup nicht angenommen (") + code + ").");
            byte[] got = Chat.bytes(u.getInputStream(), 30000000, Lang.t("Das Backup ist zu groß."));
            String sum = u.getHeaderField("X-Sha256");
            if (sum != null && !sum.equals(Crypt.sha(got))) throw new IOException(Lang.t("Das Backup kam nicht vollständig an."));
            return got;
        } finally {
            u.disconnect();
        }
    }
}
