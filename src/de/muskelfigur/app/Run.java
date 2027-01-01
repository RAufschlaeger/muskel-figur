// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
package de.muskelfigur.app;

import java.util.ArrayList;
import java.util.List;

/** What a run looked like: the time and the pulse of each kilometer and the pulse over time. Only numbers, no places. */
final class Run {
    /** Longer without a value means: paused. */
    static final long GAP = 90000;

    final List<int[]> km = new ArrayList<>(); // seconds and mean pulse (0: unknown) of each whole kilometer
    int[] rest; // meters, seconds and pulse of what came after the last one
    int moving; // seconds without the pauses

    /** Speed in m/s at some moments, in order, as stretches {from, to, meters}. */
    static List<double[]> stretches(List<double[]> speed) {
        List<double[]> out = new ArrayList<>();
        for (int n = 1; n < speed.size(); n++) {
            double[] a = speed.get(n - 1), b = speed.get(n);
            if (b[0] > a[0] && b[0] - a[0] <= GAP) out.add(new double[] {a[0], b[0], (a[1] + b[1]) / 2 * (b[0] - a[0]) / 1000});
        }
        return out;
    }

    /** total: meters of the whole workout, 0 if unknown. null if the stretches are too coarse or do not fit to it. */
    static Run of(List<double[]> way, List<double[]> pulse, double total) {
        double sum = 0, time = 0;
        for (double[] w : way) {
            if (w[1] - w[0] > 240000) return null; // one value for many minutes says nothing about a kilometer
            sum += w[2];
            time += w[1] - w[0];
        }
        if (sum < 200) return null;
        double fit = total > 0 ? total / sum : 1;
        if (fit < 0.8 || fit > 1.25) return null;
        Run r = new Run();
        r.moving = (int) Math.round(time / 1000);
        double left = 1000, spent = 0;
        double[] beat = new double[2]; // sum and number of the pulse values, without those of a pause
        for (double[] w : way) {
            double at = w[0], m = w[2] * fit;
            while (m >= left) {
                double t = (w[1] - at) * left / m;
                add(beat, pulse, at, at + t);
                at += t;
                m -= left;
                r.km.add(new int[] {(int) Math.round((spent + t) / 1000), mean(beat)});
                left = 1000;
                spent = 0;
                beat = new double[2];
            }
            left -= m;
            spent += w[1] - at;
            add(beat, pulse, at, w[1]);
        }
        if (left < 950) r.rest = new int[] {(int) Math.round(1000 - left), (int) Math.round(spent / 1000), mean(beat)};
        return r;
    }

    /** values are in order of time. */
    private static void add(double[] beat, List<double[]> values, double from, double to) {
        int a = 0, b = values.size();
        while (a < b) {
            int mid = (a + b) / 2;
            if (values.get(mid)[0] < from) a = mid + 1; else b = mid;
        }
        for (; a < values.size() && values.get(a)[0] < to; a++) {
            beat[0] += values.get(a)[1];
            beat[1]++;
        }
    }

    private static int mean(double[] beat) { return beat[1] == 0 ? 0 : (int) Math.round(beat[0] / beat[1]); }

    static int mean(List<double[]> values, double from, double to) {
        double[] beat = new double[2];
        add(beat, values, from, to);
        return mean(beat);
    }

    /** Minutes that one point of the curve stands for: at most 120 points. */
    static int step(long start, long end) { return Math.max(1, (int) Math.ceil((end - start) / 60000.0 / 120)); }

    static int[] curve(List<double[]> pulse, long start, long end) {
        long step = step(start, end) * 60000L;
        int[] out = new int[(int) ((end - start + step - 1) / step)];
        for (int n = 0; n < out.length; n++) out[n] = mean(pulse, start + n * step, start + (n + 1) * step);
        return out;
    }
}
