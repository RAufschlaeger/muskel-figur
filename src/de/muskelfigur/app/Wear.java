// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
package de.muskelfigur.app;

import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.ServiceConnection;
import android.os.Binder;
import android.os.Bundle;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.IBinder;
import android.os.Parcel;
import android.os.RemoteException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

/**
 * Short messages between phone and watch, over the Data Layer of the Google Play services that both have. In both apps.
 * Written by hand instead of Google's client library: ask for the service, ask which devices are there, send. Nothing leaves the two devices.
 * Play services deliver only between apps with the same package name and the same signing key. What arrives, arrives in WearIn.
 */
final class Wear {
    static final String PATH = "/muskelfigur", APP = PATH + "/app", GMS = "com.google.android.gms";
    private static final String BROKER = "com.google.android.gms.common.internal.IGmsServiceBroker", READY = "com.google.android.gms.common.internal.IGmsCallbacks";
    private static final String SERVICE = "com.google.android.gms.wearable.internal.IWearableService", ANSWER = "com.google.android.gms.wearable.internal.IWearableCallbacks";
    // Numbers of the calls, one more than in the interface descriptions of the microG project.
    private static final int GET_SERVICE = 46, SEND = 12, NODES = 15, ON_SERVICE = 1, ON_SERVICE_INFO = 3, ON_SENT = 7, ON_NODES = 10, ON_STATUS = 11;
    private static final int WEARABLE = 14, CLIENT = 12451000; // the service, and the version that all newer client libraries name
    static final String ALONE = "alone", MISSING = "missing", SILENT = "silent"; // no device there, no Play services, no answer from them

    /** An empty error: at least one device took it. That says not yet that the app there has read it. */
    interface Done { void done(String error); }

    /** One field of a message: read it from where the parcel stands. */
    interface Field { void at(int id, Parcel p); }

    private static final class Job {
        final String node, path;
        final byte[] data;
        Done done;
        int open;
        boolean took;

        Job(String node, String path, byte[] data, Done done) {
            this.node = node;
            this.path = path;
            this.data = data;
            this.done = done;
        }

        void end(String error) {
            Done d = done;
            done = null;
            if (d != null) d.done(error);
        }
    }

    // All of this happens on one thread of its own.
    private static Handler own;
    private static IBinder service;
    private static ServiceConnection line;
    private static final List<Job> WAITING = new ArrayList<>();

    private Wear() {}

    private static synchronized Handler own() {
        if (own == null) {
            HandlerThread t = new HandlerThread("wear");
            t.start();
            own = new Handler(t.getLooper());
        }
        return own;
    }

    /** To one device, or to all that are connected where node is null. The answer comes on another thread. */
    static void send(Context c, String node, String text, Done done) { send(c, node, PATH, text.getBytes(StandardCharsets.UTF_8), done); }

    /** One message holds up to 100 KB. */
    static void send(Context c, String node, String path, byte[] data, Done done) {
        Context app = c.getApplicationContext();
        Job j = new Job(node, path, data, done);
        own().post(() -> {
            WAITING.add(j);
            own().postDelayed(() -> {
                WAITING.remove(j);
                if (j.done == null) return;
                close(app); // the next one tries it from the start
                j.end(SILENT);
            }, 6000);
            if (service != null && service.isBinderAlive()) flush(); else if (line == null || service != null) connect(app);
            own().removeCallbacksAndMessages(WAITING);
            own().postDelayed(() -> close(app), WAITING, 60000);
        });
    }

    private static void connect(Context app) {
        close(app);
        ServiceConnection mine = line = new ServiceConnection() {
            @Override
            public void onServiceConnected(ComponentName n, IBinder b) {
                own().post(() -> { if (line == this) ask(app, b); });
            }

            @Override
            public void onServiceDisconnected(ComponentName n) { own().post(() -> { if (line == this) service = null; }); }
        };
        boolean there;
        try {
            there = app.bindService(new Intent("com.google.android.gms.wearable.BIND").setPackage(GMS), mine, Context.BIND_AUTO_CREATE);
        } catch (SecurityException e) {
            there = false;
        }
        if (!there) fail(app, MISSING);
    }

    private static void close(Context app) {
        ServiceConnection old = line;
        line = null;
        service = null;
        if (old == null) return;
        try {
            app.unbindService(old);
        } catch (IllegalArgumentException e) { /* it was never bound */ }
    }

    private static void fail(Context app, String error) {
        close(app);
        List<Job> all = new ArrayList<>(WAITING);
        WAITING.clear();
        for (Job j : all) j.end(error);
    }

    private static void ask(Context app, IBinder broker) {
        Binder ready = new Answer(READY) {
            @Override
            void got(int code, Parcel p) {
                if (code != ON_SERVICE && code != ON_SERVICE_INFO) return;
                int status = p.readInt();
                IBinder b = p.readStrongBinder();
                own().post(() -> {
                    if (status != 0 || b == null) {
                        fail(app, "Dienst " + status);
                        return;
                    }
                    service = b;
                    flush();
                });
            }
        };
        call(broker, BROKER, GET_SERVICE, p -> {
            p.writeStrongBinder(ready);
            p.writeInt(1);
            request(p, app.getPackageName());
        }, e -> fail(app, e));
    }

    static void request(Parcel p, String pack) {
        int all = begin(p, 0x4F45);
        number(p, 1, 6);
        number(p, 2, WEARABLE);
        number(p, 3, CLIENT);
        int f = begin(p, 4);
        p.writeString(pack);
        end(p, f);
        f = begin(p, 6);
        p.writeInt(0); // no scopes
        end(p, f);
        f = begin(p, 7);
        p.writeBundle(new Bundle());
        end(p, f);
        number(p, 12, 1);
        end(p, all);
    }

    private static void flush() {
        List<Job> all = new ArrayList<>(WAITING);
        WAITING.clear();
        for (Job j : all) if (j.node != null) one(j, j.node); else nodes(j);
    }

    private static void nodes(Job j) {
        Binder back = new Answer(ANSWER) {
            @Override
            void got(int code, Parcel p) {
                if (code == ON_STATUS) {
                    int status = status(p, 1);
                    own().post(() -> j.end("Geräte " + status));
                } else if (code == ON_NODES) {
                    List<String> ids = nodeIds(p);
                    own().post(() -> {
                        if (ids.isEmpty()) j.end(ALONE);
                        for (String id : ids) one(j, id);
                    });
                }
            }
        };
        call(service, SERVICE, NODES, p -> p.writeStrongBinder(back), j::end);
    }

    /** A code other than 0 in the answer gives an empty list too: nobody can be reached. */
    static List<String> nodeIds(Parcel p) {
        List<String> ids = new ArrayList<>();
        if (p.readInt() != 0) fields(p, (id, q) -> {
            if (id != 3) return;
            for (int n = q.readInt(); n > 0; n--) {
                if (q.readInt() != 0) fields(q, (i, r) -> { if (i == 2) ids.add(r.readString()); });
            }
        });
        return ids;
    }

    static int status(Parcel p, int field) {
        int[] s = {-1};
        if (p.readInt() != 0) fields(p, (id, q) -> { if (id == field) s[0] = q.readInt(); });
        return s[0];
    }

    private static void one(Job j, String node) {
        j.open++;
        Binder back = new Answer(ANSWER) {
            @Override
            void got(int code, Parcel p) {
                if (code != ON_SENT && code != ON_STATUS) return;
                int status = status(p, code == ON_SENT ? 2 : 1);
                own().post(() -> sent(j, status == 0 ? "" : status == 4000 ? ALONE : "Senden " + status));
            }
        };
        call(service, SERVICE, SEND, p -> {
            p.writeStrongBinder(back);
            p.writeString(node);
            p.writeString(j.path);
            p.writeByteArray(j.data);
        }, e -> sent(j, e));
    }

    private static void sent(Job j, String error) {
        j.open--;
        if (error.isEmpty()) j.end(""); else if (j.open <= 0) j.end(error);
    }

    // The language that Play services speak: numbered calls, and objects of numbered fields with their length in front.
    private interface Writer { void write(Parcel p); }

    private static void call(IBinder to, String what, int code, Writer w, Done wrong) {
        Parcel p = Parcel.obtain(), reply = Parcel.obtain();
        String error = "";
        try {
            if (to == null) throw new RemoteException("weg");
            p.writeInterfaceToken(what);
            w.write(p);
            to.transact(code, p, reply, 0);
            reply.readException();
        } catch (RemoteException | RuntimeException e) {
            error = e.getClass().getSimpleName() + (e.getMessage() == null ? "" : ": " + e.getMessage());
        } finally {
            p.recycle();
            reply.recycle();
        }
        if (!error.isEmpty()) wrong.done(error);
    }

    private abstract static class Answer extends Binder {
        private final String name;

        Answer(String name) {
            this.name = name;
            attachInterface(null, name);
        }

        abstract void got(int code, Parcel p);

        @Override
        protected boolean onTransact(int code, Parcel p, Parcel reply, int flags) throws RemoteException {
            if (code < FIRST_CALL_TRANSACTION || code > LAST_CALL_TRANSACTION) return super.onTransact(code, p, reply, flags);
            p.enforceInterface(name);
            got(code, p);
            if (reply != null) reply.writeNoException();
            return true;
        }
    }

    private static int begin(Parcel p, int id) {
        p.writeInt(0xFFFF0000 | id);
        p.writeInt(0);
        return p.dataPosition();
    }

    private static void end(Parcel p, int from) {
        int to = p.dataPosition();
        p.setDataPosition(from - 4);
        p.writeInt(to - from);
        p.setDataPosition(to);
    }

    private static void number(Parcel p, int id, int value) {
        p.writeInt(4 << 16 | id);
        p.writeInt(value);
    }

    private static int size(Parcel p, int head) { return (head & 0xFFFF0000) == 0xFFFF0000 ? p.readInt() : head >>> 16; }

    static void fields(Parcel p, Field f) {
        int all = size(p, p.readInt()), end = p.dataPosition() + all;
        while (p.dataPosition() < end) {
            int head = p.readInt(), size = size(p, head), next = p.dataPosition() + size;
            if (size > 0) f.at(head & 0xFFFF, p);
            p.setDataPosition(next);
        }
        p.setDataPosition(end);
    }
}
