// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
package de.muskelfigur.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** The buttons of the notification. After a restart or an update it puts the notification back. */
public final class ActionReceiver extends BroadcastReceiver {
    static final String START = "de.muskelfigur.app.START";
    static final String STOP = "de.muskelfigur.app.STOP";
    static final String SET = "de.muskelfigur.app.SET";
    static final String GO = "de.muskelfigur.app.GO";

    @Override
    public void onReceive(Context c, Intent i) {
        if (START.equals(i.getAction())) Store.begin(c);
        else if (STOP.equals(i.getAction())) Store.end(c);
        else if (SET.equals(i.getAction())) Coach.done(c);
        else if (GO.equals(i.getAction())) Rest.stop(c);
        else Store.changed(c);
    }
}
