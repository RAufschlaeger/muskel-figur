// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
package de.muskelfigur.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.util.Base64;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.json.JSONException;
import org.json.JSONObject;

/** Picture files that the agent names in an answer. They come from its own gateway and from nowhere else, and the gateway decides which files it hands out. Copies are in the cache of the app. */
final class Pictures {
    private static final Map<String, String> STATE = new ConcurrentHashMap<>(); // "" while it loads, else what went wrong

    private Pictures() {}

    private static File dir(Context c) { return new File(c.getCacheDir(), "pictures"); }

    /** The key names the message and the place in it. Returns {data, w, h} or {text} or {error} or {wait}. */
    static String get(MainActivity a, String key, String path) {
        try {
            if (!key.matches("\\d{1,15}-\\d{1,3}")) return "{}";
            File raster = new File(dir(a), key + ".img"), words = new File(dir(a), key + ".txt");
            if (raster.exists()) {
                byte[] b = Files.readAllBytes(raster.toPath());
                BitmapFactory.Options o = new BitmapFactory.Options();
                o.inJustDecodeBounds = true;
                BitmapFactory.decodeByteArray(b, 0, b.length, o);
                if (o.outWidth > 0) return new JSONObject().put("data", "data:" + o.outMimeType + ";base64," + Base64.encodeToString(b, Base64.NO_WRAP)).put("w", o.outWidth).put("h", o.outHeight).toString();
            }
            if (words.exists()) return new JSONObject().put("text", new String(Files.readAllBytes(words.toPath()), StandardCharsets.UTF_8)).toString();
            String s = STATE.putIfAbsent(key, "");
            if (s == null) load(a, key, path);
            return s == null || s.isEmpty() ? "{\"wait\":true}" : new JSONObject().put("error", s).toString();
        } catch (IOException | JSONException e) {
            return "{\"error\":\"" + Lang.t("Das Bild ließ sich nicht lesen.") + "\"}";
        }
    }

    static void again(String key) { STATE.remove(key); }

    static void clear(Context c) {
        STATE.clear();
        File[] all = dir(c).listFiles();
        if (all != null) for (File f : all) f.delete();
    }

    private static void load(MainActivity a, String key, String path) {
        Context c = a.getApplicationContext();
        new Thread(() -> {
            String error = "";
            try {
                SharedPreferences p = Chat.prefs(c);
                String url = Link.picture(p.getString("url", ""), p.getString("model", ""), path);
                if (url == null || !"claw".equals(p.getString("kind", ""))) throw new IOException(Lang.t("Dieses Bild kann die App nicht laden."));
                byte[] b = Chat.file(c, url);
                boolean text = path.toLowerCase().matches(".*\\.(svg|html?)");
                if (!text) b = small(b);
                dir(c).mkdirs();
                File part = new File(dir(c), key + ".part");
                try (FileOutputStream o = new FileOutputStream(part)) { o.write(b); }
                if (!part.renameTo(new File(dir(c), key + (text ? ".txt" : ".img")))) throw new IOException(Lang.t("Kein Platz für das Bild."));
            } catch (java.net.UnknownHostException | java.net.ConnectException | java.net.SocketTimeoutException e) {
                error = Lang.t("Bild nicht geladen: Dein Agent ist gerade nicht erreichbar.");
            } catch (IOException e) {
                error = e.getMessage() == null ? Lang.t("Das Bild ließ sich nicht laden.") : e.getMessage();
            } catch (Exception | OutOfMemoryError e) {
                error = Lang.t("Das Bild ließ sich nicht laden.");
            }
            if (error.isEmpty()) STATE.remove(key); else STATE.put(key, error);
            a.runOnUiThread(a::refresh);
        }).start();
    }

    /** No side longer than 1600, so that a large picture does not fill the memory. */
    private static byte[] small(byte[] b) throws IOException {
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inJustDecodeBounds = true;
        BitmapFactory.decodeByteArray(b, 0, b.length, o);
        int longest = Math.max(o.outWidth, o.outHeight);
        if (longest <= 0) throw new IOException(Lang.t("Die Datei ist kein Bild, das die App lesen kann."));
        if (longest <= 1600) return b;
        o.inJustDecodeBounds = false;
        o.inSampleSize = Integer.highestOneBit(longest / 1600);
        Bitmap m = BitmapFactory.decodeByteArray(b, 0, b.length, o);
        if (m == null) throw new IOException(Lang.t("Die Datei ist kein Bild, das die App lesen kann."));
        double z = Math.min(1, 1600.0 / Math.max(m.getWidth(), m.getHeight()));
        m = Bitmap.createScaledBitmap(m, Math.max(1, (int) (m.getWidth() * z)), Math.max(1, (int) (m.getHeight() * z)), true);
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        m.compress(m.hasAlpha() ? Bitmap.CompressFormat.PNG : Bitmap.CompressFormat.JPEG, 88, out);
        return out.toByteArray();
    }
}
