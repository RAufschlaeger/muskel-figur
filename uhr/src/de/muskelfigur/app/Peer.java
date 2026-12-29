// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
package de.muskelfigur.app;

import android.content.Context;
import android.os.Handler;
import android.os.Looper;

/** The phone, seen from the watch: what arrives is the state to show. Without the app on the screen nobody needs it. */
final class Peer {
    private static final Handler MAIN = new Handler(Looper.getMainLooper());
    static volatile String phone; // the device that answered last

    private Peer() {}

    static void got(Context c, String node, String text) {
        phone = node;
        MAIN.post(() -> { if (WatchActivity.open != null) WatchActivity.open.got(text); });
    }

    /** A newer version of this app. */
    static void app(Context c, String node, byte[] apk) { MAIN.post(() -> Fresh.take(c, node, apk)); }
}
