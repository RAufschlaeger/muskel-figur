// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
package de.muskelfigur.app;

import android.app.Service;
import android.content.Intent;
import android.os.Binder;
import android.os.IBinder;
import android.os.Parcel;
import android.os.RemoteException;
import java.util.Arrays;

/** Play services wake this with a message of the other device. Nobody else may. In both apps; Peer says what a message does. */
public final class WearIn extends Service {
    private static final String LISTENER = "com.google.android.gms.wearable.internal.IWearableListener";
    private static final String EVENTS = "com.google.android.gms.wearable."; // MESSAGE_RECEIVED, BIND_LISTENER
    private static final int ON_MESSAGE = 2;
    private volatile int known = -1;

    private final Binder in = new Binder() {
        {
            attachInterface(null, LISTENER);
        }

        @Override
        protected boolean onTransact(int code, Parcel p, Parcel reply, int flags) throws RemoteException {
            if (code < FIRST_CALL_TRANSACTION || code > LAST_CALL_TRANSACTION) return super.onTransact(code, p, reply, flags);
            p.enforceInterface(LISTENER);
            int who = getCallingUid();
            if (who != known) {
                String[] names = getPackageManager().getPackagesForUid(who);
                if (names == null || !Arrays.asList(names).contains(Wear.GMS)) throw new SecurityException("Only for Play services");
                known = who;
            }
            if (code == ON_MESSAGE) message(p);
            if (reply != null) reply.writeNoException();
            return true;
        }
    };

    private void message(Parcel p) {
        String[] m = new String[2]; // path, sender
        byte[][] data = new byte[1][];
        if (p.readInt() != 0) Wear.fields(p, (id, q) -> {
            if (id == 3) m[0] = q.readString();
            if (id == 4) data[0] = q.createByteArray();
            if (id == 5) m[1] = q.readString();
        });
        if (m[1] == null || data[0] == null) return;
        if (Wear.PATH.equals(m[0])) Peer.got(getApplicationContext(), m[1], new String(data[0], java.nio.charset.StandardCharsets.UTF_8));
        else if (Wear.APP.equals(m[0])) Peer.app(getApplicationContext(), m[1], data[0]);
    }

    /** Since Android 13 an intent has to match a filter of the manifest: Play services then ask with the name of the event, no longer with BIND_LISTENER. Who may call is checked above, in each call. */
    @Override
    public IBinder onBind(Intent i) { return i != null && i.getAction() != null && i.getAction().startsWith(EVENTS) ? in : null; }
}
