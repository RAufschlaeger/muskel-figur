// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
package de.muskelfigur.app;

import android.content.ComponentName;
import android.content.Context;
import android.service.quicksettings.Tile;
import android.service.quicksettings.TileService;

/** The tile in the quick panel, which also opens over the lock screen. */
public final class TimerTile extends TileService {
    static void refresh(Context c) {
        try {
            requestListeningState(c, new ComponentName(c, TimerTile.class));
        } catch (RuntimeException e) {
            // The tile has not been added.
        }
    }

    @Override
    public void onStartListening() { draw(); }

    @Override
    public void onClick() {
        if (Store.start(this) == 0) Store.begin(this); else Store.end(this);
        draw();
    }

    private void draw() {
        Tile t = getQsTile();
        if (t == null) return;
        long start = Store.start(this);
        t.setState(start == 0 ? Tile.STATE_INACTIVE : Tile.STATE_ACTIVE);
        t.setLabel(Lang.t("Training"));
        t.setSubtitle(start == 0 ? Lang.t("Starten") : Lang.t("Seit ") + Notifier.clock(start));
        t.updateTile();
    }
}
