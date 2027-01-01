// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
package de.muskelfigur.app;

import android.Manifest;
import android.app.Activity;
import android.app.NotificationManager;
import android.app.StatusBarManager;
import android.content.ComponentName;
import android.content.ContentValues;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.drawable.Icon;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.provider.Settings;
import android.util.Base64;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebView;
import android.widget.Toast;
import java.io.OutputStream;

/** Shows the page in assets/index.html and gives it the few things that only the phone can do. */
public final class MainActivity extends Activity implements SharedPreferences.OnSharedPreferenceChangeListener {
    private WebView web;
    private boolean shown;
    private PermissionRequest waiting;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.ground));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setBlockNetworkLoads(true); // the page itself never goes online, only Chat does
        web.getSettings().setMediaPlaybackRequiresUserGesture(false);
        web.setWebChromeClient(new WebChromeClient() { // the camera page: only this page, only pictures, and only with the permission of the phone
            @Override
            public void onPermissionRequest(PermissionRequest r) {
                boolean video = java.util.Arrays.equals(r.getResources(), new String[] {PermissionRequest.RESOURCE_VIDEO_CAPTURE});
                if (!video || !"file".equals(r.getOrigin().getScheme())) r.deny();
                else if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) r.grant(r.getResources());
                else {
                    if (waiting != null) waiting.deny();
                    waiting = r;
                    requestPermissions(new String[] {Manifest.permission.CAMERA}, 4);
                }
            }

            @Override
            public void onPermissionRequestCanceled(PermissionRequest r) { if (waiting == r) waiting = null; }
        });
        web.addJavascriptInterface(new Bridge(this), "Phone");
        setContentView(web);
        web.loadUrl(page() + tab(getIntent()));
        Store.prefs(this).registerOnSharedPreferenceChangeListener(this);
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        shown = Rest.shown = true;
        Store.changed(this);
        Meds.update(this);
        Nudge.update(this);
        BackupJob.plan(this);
        Cheer.update(this);
        if (linked(this) && System.currentTimeMillis() - Store.prefs(this).getLong("hcAt", 0) > 5 * 60000L) Health.sync(this, false);
        Updates.check(this, false);
        refresh();
    }

    static boolean linked(android.content.Context c) { return Build.VERSION.SDK_INT >= 34 && Health.connected(c); }

    /** The reminder opens its own page. */
    private static String tab(Intent i) { return "meds".equals(i.getStringExtra("tab")) ? "#meds" : "posture".equals(i.getStringExtra("tab")) ? "#posture" : "week".equals(i.getStringExtra("tab")) ? "#week" : "wins".equals(i.getStringExtra("tab")) ? "#wins" : "android.intent.action.VIEW_PERMISSION_USAGE".equals(i.getAction()) ? "#fit" : ""; }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        if (!tab(i).isEmpty()) web.evaluateJavascript("window.show && show('" + tab(i).substring(1) + "')", null);
    }

    @Override
    protected void onPause() {
        shown = Rest.shown = false;
        Listen.stop(this);
        Speak.say(this, "");
        web.evaluateJavascript("typeof camStop === 'function' && camStop()", null);
        BackupJob.soon(this);
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        Store.prefs(this).unregisterOnSharedPreferenceChangeListener(this);
        web.destroy();
        Speak.close();
        super.onDestroy();
    }

    @Override
    public void onSharedPreferenceChanged(SharedPreferences p, String key) {
        // Ended at the lock screen or on the watch: the page keeps the picture even while it is not in front.
        if ("start".equals(key) && !shown && p.getLong("fresh", 0) != 0) web.evaluateJavascript("window.finished && finished()", null);
        if ("start".equals(key) || "medlog".equals(key) || "tapped".equals(key) || "watchSaid".equals(key) || "watchApp".equals(key)) refresh();
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] names, int[] results) {
        if (code == 2 && linked(this)) Health.sync(this, true);
        boolean yes = results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED;
        if (code == 3) {
            if (yes) Photos.pick(this, true, Store.prefs(this).getString("phototarget", "chat")); else Toast.makeText(this, Lang.t("Ohne Kamera-Erlaubnis geht das Fotografieren nicht. Die Galerie geht weiter."), Toast.LENGTH_LONG).show();
        }
        if (code == 5) {
            if (yes) Listen.start(this); else Listen.denied(this);
            return;
        }
        if (code == 4 && waiting != null) {
            if (yes) waiting.grant(waiting.getResources()); else waiting.deny();
            waiting = null;
            return;
        }
        Store.changed(this);
        refresh();
    }

    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (result == RESULT_OK && code == Personal.PICK && data != null) Personal.arrived(this, data.getData());
        if (result == RESULT_OK && (code == Photos.CAMERA || code == Photos.GALLERY)) Photos.arrived(this, code, data);
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        web.evaluateJavascript("window.back ? back() : false", handled -> {
            if (!"true".equals(handled)) moveTaskToBack(true);
        });
    }

    void refresh() {
        if (shown) web.evaluateJavascript("window.refresh && refresh()", null);
    }

    private static String page() { return "file:///android_asset/" + (Lang.english() ? "index-en.html" : "index.html"); }

    void reload() { web.reload(); }

    /** The other language: the page comes again, and so does what stands in notifications and on the watch. */
    void changed() {
        web.loadUrl(page() + "#setup");
        Notifier.update(this);
        Meds.update(this);
        Peer.push(this);
    }

    /** Words, or the end of them, for the chat. */
    void heard() { web.evaluateJavascript("window.heard && heard()", null); }

    boolean allowed() {
        return getSystemService(NotificationManager.class).areNotificationsEnabled();
    }

    void open(Intent i) {
        try {
            startActivity(i);
        } catch (RuntimeException e) {
            Toast.makeText(this, Lang.t("Das lässt sich hier nicht öffnen."), Toast.LENGTH_LONG).show();
        }
    }

    Intent notificationSettings() {
        return new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName());
    }

    /** What the page may call. */
    static final class Bridge {
        private final MainActivity a;

        Bridge(MainActivity a) { this.a = a; }

        /** The break between two sets. */
        @JavascriptInterface
        public void restStart(int seconds) { Rest.start(a, seconds); }

        /** The sets that are left of the plan, for the notification. */
        @JavascriptInterface
        public void coach(String steps) {
            Coach.put(a, steps);
            if (Store.start(a) != 0) Notifier.update(a);
        }

        @JavascriptInterface
        public void restStop() { Rest.stop(a); }

        @JavascriptInterface
        public String state() {
            SharedPreferences p = Store.prefs(a);
            synchronized (Store.class) {
                return "{\"rest\":" + Rest.until(a) + ",\"restLen\":" + p.getInt("restLen", 45) + ",\"start\":" + p.getLong("start", 0) + ",\"fresh\":" + p.getLong("fresh", 0) + ",\"picks\":" + p.getString("picks", "[]")
                        + ",\"ex\":" + p.getString("ex", "[]") + ",\"goal\":" + p.getString("goal", "null") + ",\"plan\":" + p.getString("plan", "null") + ",\"own\":" + p.getString("own", "[]") + ",\"log\":" + p.getString("log", "[]") + ",\"ready\":" + p.getBoolean("ready", true) + ",\"asked\":" + p.getBoolean("asked", false)
                        + ",\"allowed\":" + a.allowed() + ",\"weekly\":" + p.getBoolean("weekly", true) + ",\"tile\":" + (Build.VERSION.SDK_INT >= 33) + "}";
            }
        }

        @JavascriptInterface
        public String fit() {
            SharedPreferences p = Store.prefs(a);
            return "{\"supported\":" + (Build.VERSION.SDK_INT >= 34) + ",\"connected\":" + linked(a) + ",\"history\":" + (Build.VERSION.SDK_INT >= 34 && Health.has(a, Health.HISTORY))
                    + ",\"detail\":" + (Build.VERSION.SDK_INT >= 34 && Health.has(a, "READ_SPEED")) + ",\"days\":" + p.getString("vitals", "{}") + ",\"sport\":" + p.getString("sport", "[]") + ",\"at\":" + p.getLong("hcAt", 0) + ",\"error\":" + org.json.JSONObject.quote(p.getString("hcError", "")) + "}";
        }

        @JavascriptInterface
        public void connect() {
            if (Build.VERSION.SDK_INT < 34) return;
            String[] all = new String[Health.ASK.length];
            for (int n = 0; n < all.length; n++) all[n] = "android.permission.health." + Health.ASK[n];
            a.runOnUiThread(() -> a.requestPermissions(all, 2));
        }

        @JavascriptInterface
        public void hcOpen() { a.runOnUiThread(() -> a.open(new Intent("android.health.connect.action.HEALTH_HOME_SETTINGS"))); }

        @JavascriptInterface
        public void hcSync() {
            if (!linked(a)) return;
            Health.sync(a, true);
            a.runOnUiThread(() -> Toast.makeText(a, Lang.t("Wird gelesen. Das kann etwas dauern."), Toast.LENGTH_SHORT).show());
        }

        @JavascriptInterface
        public String health() { synchronized (Store.class) { return Meds.state(a); } }

        /** The remedies, their ticks, and the weights. */
        @JavascriptInterface
        public void put(String key, String json) {
            if (!key.equals("meds") && !key.equals("medlog") && !key.equals("weights") && !key.equals("photos") && !key.equals("photofresh") && !key.equals("posture") && !key.equals("wins") && !key.equals("pics") && !key.equals("musclesOf")) return;
            Store.put(a, key, json);
            if (key.startsWith("med")) Meds.update(a);
            if (key.equals("posture")) Nudge.update(a);
        }

        /** The backup on the person's own server. */
        @JavascriptInterface
        public String backup() { return Backup.state(a); }

        @JavascriptInterface
        public String backupOn(String password, boolean keep) { return Backup.turnOn(a, keep ? null : password); }

        @JavascriptInterface
        public void backupOff() { Backup.turnOff(a); }

        @JavascriptInterface
        public void backupGoOn() { Backup.goOn(a); }

        @JavascriptInterface
        public void backupDo(String what, String day, String password) { Backup.start(a, what, day, password); }

        /** The app on the watch: when it was here last. */
        @JavascriptInterface
        public String watch() { return Peer.about(a); }

        /** What was reached and celebrated, and what came up while the page slept. */
        @JavascriptInterface
        public String wins() { return Store.prefs(a).getString("wins", "{}"); }

        @JavascriptInterface
        public String freshWins() { return Cheer.fresh(a); }

        @JavascriptInterface
        public void nudges(String json) { Cheer.plan(a, json); }

        @JavascriptInterface
        public void buzz() { Cheer.buzz(a); }

        @JavascriptInterface
        public void speak(String text) { Speak.say(a, text); }

        /** Talking instead of typing. */
        @JavascriptInterface
        public String voice() { return Listen.state(a); }

        @JavascriptInterface
        public void voiceStart() { a.runOnUiThread(() -> Listen.start(a)); }

        @JavascriptInterface
        public void voiceStop() { a.runOnUiThread(() -> Listen.stop(a)); }

        @JavascriptInterface
        public void voiceTaken() { Listen.taken(); }

        /** "de", "en", or "" for the language of the phone. The page comes again in the other one. */
        @JavascriptInterface
        public String lang() { return Lang.chosen(); }

        @JavascriptInterface
        public void langSet(String code) {
            Store.prefs(a).edit().putString("lang", code.equals("de") || code.equals("en") ? code : "").commit();
            a.runOnUiThread(a::changed);
        }

        /** The reminder of the week that ends. */
        @JavascriptInterface
        public void weekly(boolean on) {
            Store.prefs(a).edit().putBoolean("weekly", on).commit();
            Nudge.update(a);
        }

        /** The habits for posture, and when to remind of them. */
        @JavascriptInterface
        public String posture() { return Nudge.state(a); }

        @JavascriptInterface
        public void names(boolean on) { Store.prefs(a).edit().putBoolean("mednames", on).commit(); Meds.update(a); }

        @JavascriptInterface
        public void battery() { a.runOnUiThread(() -> a.open(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", a.getPackageName(), null)))); }

        /** The chat, and the service behind it. */
        @JavascriptInterface
        public String chat() { return Chat.state(a); }

        @JavascriptInterface
        public String chatConnect(String kind, String url, String model, String key) { return Chat.connect(a, kind, url, model, key); }

        @JavascriptInterface
        public void chatPut(String key, String value) { Chat.put(a, key, value); }

        @JavascriptInterface
        public void chatNew(boolean forget) { Chat.fresh(a, forget); }

        @JavascriptInterface
        public void chatModels() { Chat.models(a); }

        @JavascriptInterface
        public void chatTell(String body, String mark) { Chat.tell(a, body, mark); }

        /** A picture file that an answer of the agent names. */
        @JavascriptInterface
        public String picture(String key, String path) { return Pictures.get(a, key, path); }

        @JavascriptInterface
        public void pictureAgain(String key) { Pictures.again(key); }

        @JavascriptInterface
        public String photos() { return Photos.state(a); }

        @JavascriptInterface
        public String photo(String id, int px) { return Photos.read(a, id, px); }

        @JavascriptInterface
        public String photoSave(String base64) { return Photos.save(a, base64); }

        @JavascriptInterface
        public int photoOut(String json, boolean share) { return Photos.out(a, json, share); }

        @JavascriptInterface
        public void photoDelete(String id) { Photos.delete(a, id); }

        @JavascriptInterface
        public void pick(boolean camera, String target) { a.runOnUiThread(() -> Photos.pick(a, camera, target)); }

        @JavascriptInterface
        public void chatAsk(String body, String mark) { Chat.ask(a, body, mark); }

        @JavascriptInterface
        public String personal() { return Personal.read(a); }

        @JavascriptInterface
        public void pickPersonal() { a.runOnUiThread(() -> Personal.pick(a)); }

        @JavascriptInterface
        public void dropPersonal() { Store.put(a, "personal", ""); }

        @JavascriptInterface
        public String about() { return Updates.state(a); }

        @JavascriptInterface
        public void checkUpdate() { Updates.check(a, true); }

        @JavascriptInterface
        public void updateAuto(boolean on) { Store.prefs(a).edit().putBoolean("newAuto", on).commit(); }

        @JavascriptInterface
        public void openUpdate(boolean download) { a.runOnUiThread(() -> Updates.open(a, download)); }

        /** Sends the app for the watch, which is part of this one, to the watch. */
        @JavascriptInterface
        public void watchUpdate() { Peer.update(a); }

        @JavascriptInterface
        public void copy(String text) {
            a.runOnUiThread(() -> {
                a.getSystemService(android.content.ClipboardManager.class).setPrimaryClip(android.content.ClipData.newPlainText("Muskel Figur", text));
                Toast.makeText(a, Lang.t("Kopiert"), Toast.LENGTH_SHORT).show();
            });
        }

        @JavascriptInterface
        public void begin() { Store.begin(a); }

        @JavascriptInterface
        public void end() { Store.end(a); }

        @JavascriptInterface
        public void picks(String json) {
            Store.put(a, "picks", json);
            if (Store.start(a) != 0) Notifier.update(a);
        }

        @JavascriptInterface
        public void log(String json) { Store.put(a, "log", json); }

        /** The exercises of the running session, and those that the person added to the list. */
        @JavascriptInterface
        public void ex(String json) { Store.put(a, "ex", json); }

        /** The muscles that the person chose, without those that an exercise added. */
        @JavascriptInterface
        public void goal(String json) { Store.put(a, "goal", json); }

        /** The week: its days if changed, and whether suggestions show. */
        @JavascriptInterface
        public void plan(String json) { Store.put(a, "plan", json); }

        @JavascriptInterface
        public void own(String json) { Store.put(a, "own", json); }

        /** The last session has been looked at: the notification goes back to "ready". */
        @JavascriptInterface
        public void seen() {
            Store.prefs(a).edit().putLong("fresh", 0).commit();
            Notifier.update(a);
        }

        @JavascriptInterface
        public void ready(boolean on) {
            Store.prefs(a).edit().putBoolean("ready", on).commit();
            Notifier.update(a);
        }

        @JavascriptInterface
        public void asked() { Store.prefs(a).edit().putBoolean("asked", true).commit(); }

        @JavascriptInterface
        public void allow() {
            a.runOnUiThread(() -> {
                boolean first = !Store.prefs(a).getBoolean("requested", false);
                if (Build.VERSION.SDK_INT >= 33 && a.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
                        && (first || a.shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS))) {
                    Store.prefs(a).edit().putBoolean("requested", true).commit();
                    a.requestPermissions(new String[] {Manifest.permission.POST_NOTIFICATIONS}, 1);
                } else {
                    a.open(a.notificationSettings());
                }
            });
        }

        @JavascriptInterface
        public void settings() { a.runOnUiThread(() -> a.open(a.notificationSettings())); }

        @JavascriptInterface
        public void tile() {
            if (Build.VERSION.SDK_INT < 33) return;
            a.runOnUiThread(() -> a.getSystemService(StatusBarManager.class).requestAddTileService(
                    new ComponentName(a, TimerTile.class), Lang.t("Training"),
                    Icon.createWithResource(a, R.drawable.ic_dumbbell), a.getMainExecutor(), result -> {
                        if (result == StatusBarManager.TILE_ADD_REQUEST_RESULT_TILE_ALREADY_ADDED)
                            Toast.makeText(a, Lang.t("Die Kachel ist schon da."), Toast.LENGTH_SHORT).show();
                    }));
        }

        /** Under Pictures or, for a table, under Download, each in a folder of the app. */
        private Uri write(String base64, String name, String type) throws java.io.IOException {
            ContentValues v = new ContentValues();
            v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
            boolean picture = type.startsWith("image/");
            v.put(MediaStore.MediaColumns.MIME_TYPE, type);
            v.put(MediaStore.MediaColumns.RELATIVE_PATH, (picture ? "Pictures" : "Download") + "/Muskel Figur");
            Uri uri = a.getContentResolver().insert(picture ? MediaStore.Images.Media.EXTERNAL_CONTENT_URI : MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
            if (uri == null) throw new java.io.IOException();
            try (OutputStream out = a.getContentResolver().openOutputStream(uri)) {
                out.write(Base64.decode(base64, Base64.DEFAULT));
            }
            return uri;
        }

        /** The picture of a finished training, without the share sheet. */
        @JavascriptInterface
        public boolean keep(String base64, String name) {
            try {
                write(base64, name, "image/png");
                return true;
            } catch (java.io.IOException | RuntimeException e) {
                return false;
            }
        }

        /** What is asked of the person's own AI apart from the talk (Chat.errand). */
        @JavascriptInterface
        public String errand(String what) { return Chat.errand(a, what); }

        @JavascriptInterface
        public void errandGo(String what, String body, String key) { Chat.errandGo(a, what, body, key); }

        /** Saves a picture or a table, and opens the share sheet. */
        @JavascriptInterface
        public void share(String base64, String name, String type) {
            try {
                Uri uri = write(base64, name, type);
                Intent send = new Intent(Intent.ACTION_SEND).setType(type).putExtra(Intent.EXTRA_STREAM, uri)
                        .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                send.setClipData(android.content.ClipData.newRawUri(null, uri));
                a.runOnUiThread(() -> a.open(Intent.createChooser(send, Lang.t("Training teilen"))));
            } catch (Exception e) {
                a.runOnUiThread(() -> Toast.makeText(a, Lang.t("Die Datei konnte nicht gespeichert werden."), Toast.LENGTH_LONG).show());
            }
        }
    }
}
