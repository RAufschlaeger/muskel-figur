// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
package de.muskelfigur.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.ConnectException;
import java.net.HttpURLConnection;
import java.net.SocketTimeoutException;
import java.net.URL;
import java.net.UnknownHostException;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** The chat: the only part of the app that uses the network, and only to the service that the person set up. The access key never goes back to the page. */
final class Chat {
    private static volatile boolean busy;
    private static volatile int turn;
    private static volatile boolean telling;

    private Chat() {}

    static SharedPreferences prefs(Context c) { return c.getApplicationContext().getSharedPreferences("chat", Context.MODE_PRIVATE); }

    static String state(Context c) {
        SharedPreferences p = prefs(c);
        try {
            return new JSONObject().put("kind", p.getString("kind", "")).put("url", p.getString("url", "")).put("model", p.getString("model", "")).put("ready", !p.getString("key", "").isEmpty())
                    .put("msgs", new JSONArray(p.getString("msgs", "[]"))).put("share", new JSONObject(p.getString("share", "{}"))).put("models", new JSONArray(p.getString("models", "[]")))
                    .put("id", p.getString("id", "")).put("sent", p.getString("sent", "")).put("error", p.getString("error", "")).put("busy", busy).put("telling", telling).put("told", p.getString("told", "")).put("toldAt", p.getLong("toldAt", 0)).put("toldError", p.getString("toldError", "")).toString();
        } catch (JSONException e) {
            return "{\"kind\":\"\",\"url\":\"\",\"model\":\"\",\"ready\":false,\"msgs\":[],\"share\":{},\"models\":[],\"id\":\"\",\"sent\":\"\",\"error\":\"\",\"busy\":false}";
        }
    }

    /** Sets the service. An empty key keeps the old one, but never for another address. Returns "" or what is wrong. */
    static synchronized String connect(Context c, String kind, String typed, String model, String key) {
        boolean other = "other".equals(kind);
        String url = Link.base(typed);
        if (url == null) return Lang.t("Die Adresse passt nicht. Ohne https geht es nur im eigenen WLAN oder über Tailscale.");
        SharedPreferences p = prefs(c);
        boolean same = url.equals(p.getString("url", ""));
        key = key.trim();
        if (key.isEmpty() && !(same && !p.getString("key", "").isEmpty())) {
            if (!other) return Lang.t("Das Gateway-Token fehlt.");
            key = "none"; // many local servers want no key
        }
        if (!key.matches("[\\x21-\\x7E]*")) return Lang.t("Der Schlüssel enthält ungültige Zeichen.");
        SharedPreferences.Editor e = p.edit().putString("kind", other ? "other" : "claw").putString("url", url).putString("model", model.trim()).putString("error", "");
        if (!same) e.remove("errand-plan").remove("errand-pic").remove("errand-look").remove("told").remove("toldAt").remove("toldError").putString("models", "[]").putString("msgs", "[]").putString("sent", "").putString("id", String.valueOf(System.currentTimeMillis()));
        try {
            if (!key.isEmpty()) e.putString("key", lock(key));
        } catch (Exception x) {
            return Lang.t("Der Schlüssel ließ sich nicht sicher speichern.");
        }
        turn++;
        busy = false;
        e.commit();
        return "";
    }

    static synchronized void put(Context c, String key, String value) {
        if (key.equals("msgs") || key.equals("share") || key.equals("model") || key.equals("sent") || key.equals("error")) prefs(c).edit().putString(key, value).commit();
    }

    static synchronized void fresh(Context c, boolean forget) {
        turn++;
        busy = false;
        Pictures.clear(c);
        SharedPreferences.Editor e = prefs(c).edit();
        if (forget) e.clear(); else e.putString("msgs", "[]").putString("sent", "").putString("error", "").putString("id", String.valueOf(System.currentTimeMillis()));
        e.commit();
    }

    /** Asks for the list of models or agents: this also tests the access. */
    static void models(MainActivity a) { start(a, null, null); }

    /** Sends the request that the page made, and adds the answer to the talk, even if the page is gone by then. */
    static void ask(MainActivity a, String body, String mark) { start(a, body, mark); }

    /** Tells the agent the state of the app, apart from the talk. The mark is kept when it worked. */
    static void tell(MainActivity a, String body, String mark) {
        Context c = a.getApplicationContext();
        String url;
        synchronized (Chat.class) {
            url = prefs(c).getString("url", "");
            if (telling || !"claw".equals(prefs(c).getString("kind", ""))) return;
            telling = true;
        }
        new Thread(() -> {
            String error = "";
            try {
                Cheer.fromAgent(c, call(url, "/chat/completions", open(prefs(c).getString("key", "")), body).getJSONArray("choices").getJSONObject(0).getJSONObject("message").optString("content"));
            } catch (UnknownHostException | ConnectException | SocketTimeoutException e) {
                error = Lang.t("Gerade nicht erreichbar. Die App versucht es beim nächsten Öffnen wieder.");
            } catch (IOException e) {
                error = e.getMessage() == null ? Lang.t("Verbindung unterbrochen.") : e.getMessage();
            } catch (Exception e) {
                error = Lang.t("Die Mitteilung hat nicht geklappt.");
            }
            synchronized (Chat.class) {
                telling = false;
                if (url.equals(prefs(c).getString("url", ""))) {
                    SharedPreferences.Editor e = prefs(c).edit().putString("toldError", error);
                    if (error.isEmpty()) e.putString("told", mark).putLong("toldAt", System.currentTimeMillis());
                    e.commit();
                }
            }
            a.runOnUiThread(a::refresh);
        }).start();
    }

    private static final Set<String> OUT = ConcurrentHashMap.newKeySet();

    /** What is asked apart from the talk: "plan", a suggestion for the training, "pic", the picture of a finished one, and "look", photos to describe. {busy, key, at, text, error}: the key says what the answer is for. */
    static String errand(Context c, String what) {
        try {
            return new JSONObject(prefs(c).getString("errand-" + what, "{\"key\":\"\",\"at\":0,\"text\":\"\",\"error\":\"\"}")).put("busy", OUT.contains(what)).toString();
        } catch (JSONException e) {
            return "{\"busy\":false,\"key\":\"\",\"at\":0,\"text\":\"\",\"error\":\"\"}";
        }
    }

    static void errandGo(MainActivity a, String what, String body, String key) {
        Context c = a.getApplicationContext();
        String url = prefs(c).getString("url", "");
        boolean pic = what.equals("pic");
        if (!pic && !what.equals("plan") && !what.equals("look") || url.isEmpty() || pic && !"claw".equals(prefs(c).getString("kind", "")) || !OUT.add(what)) return;
        keep(c, what, key, "", what.equals("plan") ? "" : Lang.t("Wurde unterbrochen.")); // stands only if the phone ends the app meanwhile
        new Thread(() -> {
            String error = "", text = "";
            try {
                text = call(url, "/chat/completions", open(prefs(c).getString("key", "")), body).getJSONArray("choices").getJSONObject(0).getJSONObject("message").optString("content");
                if (pic) Cheer.fromAgent(c, text);
                else if (text.trim().isEmpty() || text.length() > 20000) error = Lang.t("Die Antwort war leer oder viel zu lang.");
            } catch (UnknownHostException | ConnectException | SocketTimeoutException e) {
                error = Lang.t("Gerade nicht erreichbar.") + (url.contains(".ts.net") ? Lang.t(" Ist Tailscale auf dem Handy an?") : "");
            } catch (IOException e) {
                error = e.getMessage() == null ? Lang.t("Verbindung unterbrochen.") : e.getMessage();
            } catch (Exception e) {
                error = Lang.t("Die Antwort war nicht lesbar.");
            }
            if (url.equals(prefs(c).getString("url", ""))) keep(c, what, key, pic || !error.isEmpty() ? "" : text, error); // not if the service changed meanwhile
            OUT.remove(what);
            a.runOnUiThread(a::refresh);
        }).start();
    }

    private static synchronized void keep(Context c, String what, String key, String text, String error) {
        try {
            prefs(c).edit().putString("errand-" + what, new JSONObject().put("key", key).put("at", System.currentTimeMillis()).put("text", text).put("error", error).toString()).commit();
        } catch (JSONException e) { /* only texts */ }
    }

    private static void start(MainActivity a, String body, String mark) {
        Context c = a.getApplicationContext();
        int mine;
        synchronized (Chat.class) {
            if (busy) return;
            busy = true;
            mine = ++turn;
            prefs(c).edit().putString("error", "").commit();
        }
        new Thread(() -> {
            String error = "", text = null;
            JSONArray list = null;
            try {
                SharedPreferences p = prefs(c);
                JSONObject o = call(p.getString("url", ""), body == null ? "/models" : "/chat/completions", open(p.getString("key", "")), body);
                if (body == null) {
                    list = new JSONArray();
                    JSONArray data = o.getJSONArray("data");
                    for (int n = 0; n < data.length(); n++) list.put(data.getJSONObject(n).getString("id").replaceFirst("^models/", ""));
                } else {
                    JSONObject m = o.getJSONArray("choices").getJSONObject(0).getJSONObject("message");
                    text = m.isNull("content") ? "" : m.getString("content").trim();
                    if (text.isEmpty()) error = Lang.t("Die Antwort war leer. Versuche es noch einmal.");
                }
            } catch (JSONException e) {
                error = Lang.t("Die Antwort des Dienstes war nicht lesbar. Prüfe Adresse und Freigabe.");
            } catch (UnknownHostException e) {
                error = Lang.t("Adresse nicht gefunden. Prüfe Internet, WLAN oder Tailscale.");
            } catch (SocketTimeoutException e) {
                error = Lang.t("Keine Antwort in der erwarteten Zeit.");
            } catch (ConnectException e) {
                error = Lang.t("Der Dienst ist nicht erreichbar. Läuft er, und bist du im richtigen Netz?");
            } catch (IOException e) {
                error = e.getMessage() == null ? Lang.t("Verbindung unterbrochen.") : e.getMessage();
            } catch (Exception e) {
                error = Lang.t("Der gespeicherte Schlüssel ist nicht mehr lesbar. Gib ihn neu ein.");
            }
            synchronized (Chat.class) {
                if (mine != turn) return; // a new talk or service began meanwhile
                busy = false;
                SharedPreferences p = prefs(c);
                SharedPreferences.Editor e = p.edit().putString("error", error);
                try {
                    if (list != null) e.putString("models", list.toString());
                    if (text != null && !text.isEmpty()) {
                        e.putString("msgs", new JSONArray(p.getString("msgs", "[]")).put(new JSONObject().put("r", "assistant").put("t", text).put("at", System.currentTimeMillis())).toString());
                        if (mark != null) e.putString("sent", mark);
                    }
                } catch (JSONException x) {
                    e.putString("error", Lang.t("Der Verlauf war nicht lesbar."));
                }
                e.commit();
            }
            a.runOnUiThread(a::refresh);
        }).start();
    }

    private static JSONObject call(String base, String path, String key, String body) throws Exception {
        HttpURLConnection u = (HttpURLConnection) new URL(base + path).openConnection();
        try {
            u.setInstanceFollowRedirects(false); // the key goes to this address and no other
            u.setConnectTimeout(15000);
            u.setReadTimeout(body == null ? 30000 : 600000);
            u.setRequestProperty("Authorization", "Bearer " + key);
            u.setRequestProperty("Accept", "application/json");
            if (body != null) {
                byte[] b = body.getBytes(StandardCharsets.UTF_8);
                u.setRequestMethod("POST");
                u.setDoOutput(true);
                u.setFixedLengthStreamingMode(b.length);
                u.setRequestProperty("Content-Type", "application/json; charset=utf-8");
                try (OutputStream o = u.getOutputStream()) { o.write(b); }
            }
            int code = u.getResponseCode();
            String text = read(code < 400 ? u.getInputStream() : u.getErrorStream());
            if (code >= 200 && code < 300) return new JSONObject(text);
            throw new IOException(reason(code, text));
        } finally {
            u.disconnect();
        }
    }

    /** A file from the gateway, by the access that the person set up. */
    static byte[] file(Context c, String url) throws Exception {
        HttpURLConnection u = (HttpURLConnection) new URL(url).openConnection();
        try {
            u.setInstanceFollowRedirects(false);
            u.setConnectTimeout(15000);
            u.setReadTimeout(60000);
            u.setRequestProperty("Authorization", "Bearer " + open(prefs(c).getString("key", "")));
            int code = u.getResponseCode();
            if (code == 404) throw new IOException(Lang.t("Bild nicht gefunden (404). Es muss im Arbeitsbereich deines Agenten liegen."));
            if (code != 200) throw new IOException(Lang.t("Das Bild ließ sich nicht laden (") + code + ").");
            return bytes(u.getInputStream(), 12000000, Lang.t("Das Bild ist zu groß."));
        } finally {
            u.disconnect();
        }
    }

    private static String reason(int code, String text) {
        String said = "";
        try {
            Object o = text.trim().startsWith("[") ? new JSONArray(text).get(0) : new JSONObject(text);
            Object e = ((JSONObject) o).opt("error");
            said = e instanceof JSONObject ? ((JSONObject) e).optString("message") : String.valueOf(e);
        } catch (Exception e) { /* no JSON: the number has to do */ }
        said = said.replaceAll("\\s+", " ");
        if (said.length() > 200) said = said.substring(0, 200) + "…";
        String own = code == 401 || code == 403 ? Lang.t("Der Schlüssel wurde abgelehnt.") : code == 404 ? Lang.t("Nicht gefunden. Ist die Schnittstelle eingeschaltet, und stimmt der Name?") : code == 429 ? Lang.t("Das Limit ist gerade erreicht. Warte etwas oder wähle ein anderes Modell.")
                : code >= 300 && code < 400 ? Lang.t("Die Adresse leitet weiter. Gib die endgültige Adresse ein.") : code >= 500 ? Lang.t("Der Dienst hat gerade ein Problem.") : Lang.t("Die Anfrage wurde abgelehnt.");
        return own + " (" + code + (said.isEmpty() || said.equals("null") ? "" : ": " + said) + ")";
    }

    static String read(InputStream in) throws IOException {
        return in == null ? "" : new String(bytes(in, 2000000, Lang.t("Die Antwort ist zu lang.")), StandardCharsets.UTF_8);
    }

    static byte[] bytes(InputStream in, int most, String tooLong) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] b = new byte[8192];
        try (InputStream i = in) {
            for (int n; (n = i.read(b)) > 0; ) {
                out.write(b, 0, n);
                if (out.size() > most) throw new IOException(tooLong);
            }
        }
        return out.toByteArray();
    }

    private static SecretKey secret() throws Exception {
        KeyStore s = KeyStore.getInstance("AndroidKeyStore");
        s.load(null);
        SecretKey k = (SecretKey) s.getKey("chat", null);
        if (k != null) return k;
        KeyGenerator g = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        g.init(new KeyGenParameterSpec.Builder("chat", KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT).setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build());
        return g.generateKey();
    }

    static String lock(String key) throws Exception {
        Cipher x = Cipher.getInstance("AES/GCM/NoPadding");
        x.init(Cipher.ENCRYPT_MODE, secret());
        return Base64.encodeToString(x.getIV(), Base64.NO_WRAP) + ":" + Base64.encodeToString(x.doFinal(key.getBytes(StandardCharsets.UTF_8)), Base64.NO_WRAP);
    }

    static String open(String locked) throws Exception {
        String[] p = locked.split(":");
        Cipher x = Cipher.getInstance("AES/GCM/NoPadding");
        x.init(Cipher.DECRYPT_MODE, secret(), new GCMParameterSpec(128, Base64.decode(p[0], Base64.NO_WRAP)));
        return new String(x.doFinal(Base64.decode(p[1], Base64.NO_WRAP)), StandardCharsets.UTF_8);
    }
}
