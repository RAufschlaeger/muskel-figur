// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
package de.muskelfigur.app;

import java.util.ArrayList;
import java.util.List;

public class RunTest {
    static void is(Object a, Object b) { if (!a.equals(b)) throw new AssertionError(a + " instead of " + b); }

    public static void main(String[] x) {
        long s = 1767283200000L;
        List<double[]> v = new ArrayList<>(), p = new ArrayList<>();
        // 1 km in 400 s, 1 km in 250 s, a pause of 5 min, 500 m in 200 s
        long t = s;
        for (int n = 0; n <= 400; n += 5) v.add(new double[] {t + n * 1000, 2.5});
        for (int n = 401; n <= 650; n++) v.add(new double[] {t + n * 1000, 4});
        t += 950000;
        for (int n = 0; n <= 200; n++) v.add(new double[] {t + n * 1000, 2.5});
        for (int n = 0; n < 1150; n += 10) p.add(new double[] {s + n * 1000, n < 400 ? 130 : n < 650 ? 160 : 140});
        Run r = Run.of(Run.stretches(v), p, 2500);
        is(r.km.size(), 2);
        if (Math.abs(r.km.get(0)[0] - 400) > 1 || Math.abs(r.km.get(1)[0] - 250) > 1) throw new AssertionError(r.km.get(0)[0] + " " + r.km.get(1)[0]);
        is(r.km.get(0)[1], 130); if (Math.abs(r.km.get(1)[1] - 160) > 1) throw new AssertionError(r.km.get(1)[1]);
        if (Math.abs(r.rest[0] - 500) > 3 || Math.abs(r.rest[1] - 200) > 2) throw new AssertionError(r.rest[0] + " " + r.rest[1]);
        is(r.moving, 850);
        is(Run.of(Run.stretches(v), p, 5000) == null, true); // does not fit to the distance
        List<double[]> one = new ArrayList<>(); one.add(new double[] {s, s + 1800000, 5000});
        is(Run.of(one, p, 5000) == null, true); // one distance for the whole run: no made up kilometers
        is(Run.of(new ArrayList<>(), p, 0) == null, true);
        int[] c = Run.curve(p, s, s + 1150000); is(c.length, 20); is(c[0], 130); is(c[19], 140);
        is(Run.step(s, s + 7200000), 1); is(Run.step(s, s + 7260000), 2); is(Run.curve(new ArrayList<>(), s, s + 60000)[0], 0);
        System.out.println("Run ok");
    }
}
