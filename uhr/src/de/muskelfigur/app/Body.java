// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
package de.muskelfigur.app;

import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;

/** The body with its muscles, front or back, from the shapes of the phone app (Shapes.java comes from make.py). One half is drawn twice. */
final class Body {
    interface Ink { int of(String muscle); }

    private static final class Part {
        final String id;
        final Path path;

        Part(String id, String d) {
            this.id = id;
            path = read(d);
        }
    }

    private static final Path HALF = read(Shapes.HALF);
    private static final Part[] FRONT = parts(Shapes.FRONT), BACK = parts(Shapes.BACK);

    private Body() {}

    private static Part[] parts(String[][] from) {
        Part[] all = new Part[from.length];
        for (int n = 0; n < from.length; n++) all[n] = new Part(from[n][0], from[n][1]);
        return all;
    }

    /** Only M, L, C and Z with absolute numbers, as the shapes are written. */
    static Path read(String d) {
        Path p = new Path();
        String[] t = d.trim().split("\\s+");
        char how = 'M';
        for (int n = 0; n < t.length; ) {
            char first = t[n].charAt(0);
            if (Character.isLetter(first)) {
                how = first;
                if (how == 'Z') {
                    p.close();
                    n++;
                    continue;
                }
                t[n] = t[n].substring(1);
                if (t[n].isEmpty()) n++;
            }
            if (how == 'C') {
                p.cubicTo(f(t[n]), f(t[n + 1]), f(t[n + 2]), f(t[n + 3]), f(t[n + 4]), f(t[n + 5]));
                n += 6;
            } else {
                if (how == 'M') p.moveTo(f(t[n]), f(t[n + 1])); else p.lineTo(f(t[n]), f(t[n + 1]));
                n += 2;
            }
        }
        return p;
    }

    private static float f(String s) { return Float.parseFloat(s); }

    static boolean front(String muscle) {
        for (Part p : FRONT) if (p.id.equals(muscle)) return true;
        return false;
    }

    /** With its middle at x, from top on, as high as given. */
    static void draw(Canvas c, Paint paint, boolean front, float x, float top, float high, int skin, Ink ink) {
        float z = high / 296;
        c.save();
        c.translate(x, top);
        c.scale(z, z);
        c.translate(-50, -3);
        paint.setStyle(Paint.Style.FILL);
        paint.setColor(skin);
        c.drawOval(38.5f, 4, 61.5f, 36, paint);
        for (int side = 0; side < 2; side++) {
            c.drawPath(HALF, paint);
            c.translate(100, 0);
            c.scale(-1, 1);
        }
        for (Part p : front ? FRONT : BACK) {
            paint.setColor(ink.of(p.id));
            for (int side = 0; side < 2; side++) {
                c.drawPath(p.path, paint);
                c.translate(100, 0);
                c.scale(-1, 1);
            }
        }
        c.restore();
    }
}
