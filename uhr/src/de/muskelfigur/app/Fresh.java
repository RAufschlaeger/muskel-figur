// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
package de.muskelfigur.app;

import android.app.PendingIntent;
import android.content.ActivityNotFoundException;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInstaller;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import java.io.IOException;
import java.io.OutputStream;
import org.json.JSONException;
import org.json.JSONObject;

/** A newer version of this app, sent by the phone. It goes to Android's own installer, which takes it only with the same package name and the same signing key. */
public final class Fresh extends BroadcastReceiver {

    static void take(Context c, String node, byte[] apk) {
        try {
            if (!c.getPackageManager().canRequestPackageInstalls()) {
                say(c, node, open(c, new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + c.getPackageName()))) ? "allow" : "nopage");
                return;
            }
            PackageInstaller all = c.getPackageManager().getPackageInstaller();
            PackageInstaller.SessionParams p = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
            p.setAppPackageName(c.getPackageName());
            p.setSize(apk.length);
            int id = all.createSession(p);
            try (PackageInstaller.Session s = all.openSession(id)) {
                try (OutputStream o = s.openWrite("app", 0, apk.length)) {
                    o.write(apk);
                    s.fsync(o);
                }
                Intent back = new Intent(c, Fresh.class).putExtra("node", node);
                s.commit(PendingIntent.getBroadcast(c, id, back, PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0)).getIntentSender());
            }
        } catch (IOException | RuntimeException e) {
            say(c, node, Lang.t("Fehler auf der Uhr: ") + e.getClass().getSimpleName() + (e.getMessage() == null ? "" : ": " + e.getMessage()));
        }
    }

    /** What the installer says: it wants to ask the person, or it failed. After a success this app is gone, and the new one starts with the next tap. */
    @Override
    public void onReceive(Context c, Intent i) {
        int status = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
        String node = i.getStringExtra("node");
        if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
            Intent ask = i.getParcelableExtra(Intent.EXTRA_INTENT);
            if (ask == null || !open(c, ask)) say(c, node, Lang.t("Die Uhr zeigt die Frage zur Installation nicht."));
        } else if (status == PackageInstaller.STATUS_FAILURE_ABORTED) {
            say(c, node, "stopped");
        } else if (status != PackageInstaller.STATUS_SUCCESS) {
            say(c, node, Lang.t("Installation fehlgeschlagen (") + status + "): " + i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE));
        }
    }

    private static boolean open(Context c, Intent i) {
        try {
            c.startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            return true;
        } catch (ActivityNotFoundException | SecurityException e) {
            return false;
        }
    }

    private static void say(Context c, String node, String what) {
        try {
            Wear.send(c, node, new JSONObject().put("do", "app").put("said", what).toString(), error -> { });
        } catch (JSONException e) { /* then the phone hears nothing */ }
    }
}
