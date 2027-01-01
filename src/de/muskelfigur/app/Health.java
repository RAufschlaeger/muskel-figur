// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
package de.muskelfigur.app;

import android.content.Context;
import android.content.pm.PackageManager;
import android.health.connect.AggregateRecordsGroupedByDurationResponse;
import android.health.connect.AggregateRecordsGroupedByPeriodResponse;
import android.health.connect.AggregateRecordsRequest;
import android.health.connect.AggregateRecordsResponse;
import android.health.connect.HealthConnectException;
import android.health.connect.HealthConnectManager;
import android.health.connect.LocalTimeRangeFilter;
import android.health.connect.ReadRecordsRequestUsingFilters;
import android.health.connect.ReadRecordsResponse;
import android.health.connect.TimeInstantRangeFilter;
import android.health.connect.TimeRangeFilter;
import android.health.connect.datatypes.ActiveCaloriesBurnedRecord;
import android.health.connect.datatypes.AggregationType;
import android.health.connect.datatypes.BodyFatRecord;
import android.health.connect.datatypes.DistanceRecord;
import android.health.connect.datatypes.ElevationGainedRecord;
import android.health.connect.datatypes.ExerciseSessionRecord;
import android.health.connect.datatypes.FloorsClimbedRecord;
import android.health.connect.datatypes.HeartRateRecord;
import android.health.connect.datatypes.HeartRateVariabilityRmssdRecord;
import android.health.connect.datatypes.InstantRecord;
import android.health.connect.datatypes.OxygenSaturationRecord;
import android.health.connect.datatypes.Record;
import android.health.connect.datatypes.RespiratoryRateRecord;
import android.health.connect.datatypes.RestingHeartRateRecord;
import android.health.connect.datatypes.SleepSessionRecord;
import android.health.connect.datatypes.SpeedRecord;
import android.health.connect.datatypes.StepsCadenceRecord;
import android.health.connect.datatypes.StepsRecord;
import android.health.connect.datatypes.Vo2MaxRecord;
import android.health.connect.datatypes.WeightRecord;
import android.os.OutcomeReceiver;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.Period;
import java.time.ZoneId;
import java.time.zone.ZoneOffsetTransition;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.Executor;
import java.util.concurrent.ForkJoinPool;
import java.util.concurrent.TimeUnit;
import java.util.function.Function;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Reads from Health Connect, on this phone (Android 14 on), what the watch and Samsung Health put there. It writes nothing. Only used from API 34. */
final class Health {
    static final String HISTORY = "android.permission.health.READ_HEALTH_DATA_HISTORY";
    static final String[] ASK = {"READ_STEPS", "READ_EXERCISE", "READ_DISTANCE", "READ_HEART_RATE", "READ_RESTING_HEART_RATE", "READ_HEART_RATE_VARIABILITY", "READ_SLEEP", "READ_OXYGEN_SATURATION",
            "READ_RESPIRATORY_RATE", "READ_ACTIVE_CALORIES_BURNED", "READ_FLOORS_CLIMBED", "READ_VO2_MAX", "READ_SPEED", "READ_ELEVATION_GAINED", "READ_WEIGHT", "READ_BODY_FAT", "READ_HEALTH_DATA_HISTORY"};
    private static final Executor DIRECT = ForkJoinPool.commonPool();
    private static boolean running;

    private Health() {}

    /** Hands the answer of the phone over to the thread that waits for it. */
    static final class Answer<T> implements OutcomeReceiver<T, HealthConnectException> {
        final CompletableFuture<T> done = new CompletableFuture<>();

        @Override
        public void onResult(T value) { done.complete(value); }

        @Override
        public void onError(HealthConnectException e) { done.completeExceptionally(e); }

        T get() throws Exception {
            try {
                return done.get(90, TimeUnit.SECONDS);
            } catch (ExecutionException e) {
                throw e.getCause() instanceof Exception ? (Exception) e.getCause() : e;
            }
        }
    }

    static boolean has(Context c, String permission) {
        return c.checkSelfPermission(permission.startsWith("android") ? permission : "android.permission.health." + permission) == PackageManager.PERMISSION_GRANTED;
    }

    static boolean connected(Context c) {
        for (String p : ASK) if (!p.equals("READ_HEALTH_DATA_HISTORY") && has(c, p)) return true;
        return false;
    }

    /** Reads in the background; the whole time when asked or when more became visible, else the last days. */
    static void sync(MainActivity a, boolean all) {
        synchronized (Health.class) {
            if (running) return;
            running = true;
        }
        Context c = a.getApplicationContext();
        new Thread(() -> {
            String error = "";
            try {
                error = read(c, all);
            } catch (Exception e) {
                error = String.valueOf(e.getMessage());
            } finally {
                synchronized (Health.class) { running = false; }
            }
            Store.prefs(c).edit().putLong("hcAt", System.currentTimeMillis()).putString("hcError", error).commit();
            a.runOnUiThread(a::refresh);
        }).start();
    }

    private static String read(Context c, boolean all) throws JSONException {
        HealthConnectManager m = c.getSystemService(HealthConnectManager.class);
        ZoneId z = ZoneId.systemDefault();
        LocalDate today = LocalDate.now(z);
        boolean history = has(c, HISTORY);
        StringBuilder granted = new StringBuilder();
        for (String p : ASK) if (has(c, p)) granted.append(p).append(' ');
        boolean more = !granted.toString().equals(Store.prefs(c).getString("hcGranted", ""));
        String last = Store.prefs(c).getString("hcDay", "");
        LocalDate from = all || more || last.isEmpty() ? (history ? today.minusMonths(12).withDayOfMonth(1) : today.minusDays(29)) : LocalDate.parse(last).minusDays(7);
        JSONObject days = new JSONObject(Store.prefs(c).getString("vitals", "{}"));
        List<String> failed = new ArrayList<>();

        Function<Long, Double> whole = v -> (double) v;
        if (has(c, "READ_STEPS")) daily(m, days, "s", StepsRecord.STEPS_COUNT_TOTAL, whole, from, today, failed);
        if (has(c, "READ_DISTANCE")) daily(m, days, "d", DistanceRecord.DISTANCE_TOTAL, v -> v.getInMeters(), from, today, failed);
        if (has(c, "READ_FLOORS_CLIMBED")) daily(m, days, "f", FloorsClimbedRecord.FLOORS_CLIMBED_TOTAL, v -> v, from, today, failed);
        if (has(c, "READ_ACTIVE_CALORIES_BURNED")) daily(m, days, "a", ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL, v -> v.getInCalories() / 1000, from, today, failed);
        if (has(c, "READ_RESTING_HEART_RATE")) daily(m, days, "r", RestingHeartRateRecord.BPM_AVG, whole, from, today, failed);
        if (has(c, "READ_WEIGHT")) daily(m, days, "kg", WeightRecord.WEIGHT_AVG, v -> v.getInGrams() / 1000, from, today, failed);
        if (has(c, "READ_HEART_RATE")) night(m, days, from, today, z, failed);
        Instant start = from.atStartOfDay(z).toInstant(), end = Instant.now();
        if (has(c, "READ_OXYGEN_SATURATION")) mean(m, days, "o", OxygenSaturationRecord.class, r -> r.getPercentage().getValue(), start, end, z, failed);
        if (has(c, "READ_HEART_RATE_VARIABILITY")) mean(m, days, "h", HeartRateVariabilityRmssdRecord.class, HeartRateVariabilityRmssdRecord::getHeartRateVariabilityMillis, start, end, z, failed);
        if (has(c, "READ_RESPIRATORY_RATE")) mean(m, days, "b", RespiratoryRateRecord.class, RespiratoryRateRecord::getRate, start, end, z, failed);
        if (has(c, "READ_VO2_MAX")) mean(m, days, "v", Vo2MaxRecord.class, Vo2MaxRecord::getVo2MillilitersPerMinuteKilogram, start, end, z, failed);
        if (has(c, "READ_BODY_FAT")) mean(m, days, "bf", BodyFatRecord.class, r -> r.getPercentage().getValue(), start, end, z, failed);
        if (has(c, "READ_SLEEP")) sleep(m, days, start, end, z, failed);
        Store.put(c, "vitals", days.toString());

        JSONArray sport = new JSONArray(Store.prefs(c).getString("sport", "[]"));
        if (has(c, "READ_EXERCISE")) {
            sport = sessions(m, sport, start, end, failed);
            Store.put(c, "sport", sport.toString());
            details(c, m, sport, failed);
            Store.put(c, "sport", sport.toString());
            if (more) for (int n = 0; n < sport.length(); n++) sport.getJSONObject(n).remove("rk"); // may now show more
            runs(c, m, sport);
            Store.put(c, "sport", sport.toString());
        }
        if (failed.isEmpty()) Store.prefs(c).edit().putString("hcDay", today.toString()).putString("hcGranted", granted.toString()).commit();
        return String.join(", ", failed);
    }

    private static void set(JSONObject days, String day, String key, double value) throws JSONException {
        JSONObject d = days.optJSONObject(day);
        if (d == null) days.put(day, d = new JSONObject());
        d.put(key, Math.round(value * 10) / 10.0);
    }

    /** One value for each day. The phone itself takes out what two apps counted twice. */
    private static <T> void daily(HealthConnectManager m, JSONObject days, String key, AggregationType<T> type, Function<T, Double> value, LocalDate from, LocalDate to, List<String> failed) {
        try {
            TimeRangeFilter range = new LocalTimeRangeFilter.Builder().setStartTime(from.atStartOfDay()).setEndTime(to.plusDays(1).atStartOfDay()).build();
            Answer<List<AggregateRecordsGroupedByPeriodResponse<T>>> answer = new Answer<>();
            m.aggregateGroupByPeriod(new AggregateRecordsRequest.Builder<T>(range).addAggregationType(type).build(), Period.ofDays(1), DIRECT, answer);
            for (AggregateRecordsGroupedByPeriodResponse<T> g : answer.get()) {
                T v = g.get(type);
                if (v != null) set(days, g.getStartTime().toLocalDate().toString(), key, value.apply(v));
            }
        } catch (Exception e) {
            failed.add(key + ": " + e.getMessage());
        }
    }

    /** The mean pulse from midnight to 6, in pieces between two changes of the clock. */
    private static void night(HealthConnectManager m, JSONObject days, LocalDate from, LocalDate to, ZoneId z, List<String> failed) {
        try {
            for (LocalDate a = from; !a.isAfter(to); ) {
                Instant start = a.atStartOfDay(z).toInstant();
                ZoneOffsetTransition change = z.getRules().nextTransition(start);
                LocalDate b = to.plusDays(1);
                if (change != null && change.getInstant().atZone(z).toLocalDate().isBefore(b)) b = change.getInstant().atZone(z).toLocalDate();
                if (!b.isAfter(a)) b = a.plusDays(1); // the day of the change itself
                TimeRangeFilter range = new TimeInstantRangeFilter.Builder().setStartTime(start).setEndTime(b.atStartOfDay(z).toInstant()).build();
                Answer<List<AggregateRecordsGroupedByDurationResponse<Long>>> answer = new Answer<>();
                m.aggregateGroupByDuration(new AggregateRecordsRequest.Builder<Long>(range).addAggregationType(HeartRateRecord.BPM_AVG).build(), Duration.ofHours(6), DIRECT, answer);
                for (AggregateRecordsGroupedByDurationResponse<Long> g : answer.get()) {
                    Long v = g.get(HeartRateRecord.BPM_AVG);
                    if (v != null && g.getStartTime().atZone(z).getHour() == 0) set(days, g.getStartTime().atZone(z).toLocalDate().toString(), "n", v);
                }
                a = b;
            }
        } catch (Exception e) {
            failed.add("n: " + e.getMessage());
        }
    }

    private static <T extends Record> List<T> all(HealthConnectManager m, Class<T> type, Instant start, Instant end) throws Exception {
        List<T> out = new ArrayList<>();
        long page = -1;
        do {
            ReadRecordsRequestUsingFilters.Builder<T> b = new ReadRecordsRequestUsingFilters.Builder<>(type)
                    .setTimeRangeFilter(new TimeInstantRangeFilter.Builder().setStartTime(start).setEndTime(end).build()).setPageSize(1000);
            if (page != -1) b.setPageToken(page);
            Answer<ReadRecordsResponse<T>> answer = new Answer<>();
            m.readRecords(b.build(), DIRECT, answer);
            ReadRecordsResponse<T> r = answer.get();
            out.addAll(r.getRecords());
            page = r.getNextPageToken();
        } while (page != -1 && out.size() < 60000);
        return out;
    }

    private static <T extends InstantRecord> void mean(HealthConnectManager m, JSONObject days, String key, Class<T> type, Function<T, Double> value, Instant start, Instant end, ZoneId z, List<String> failed) {
        try {
            Map<String, double[]> sums = new HashMap<>();
            for (T r : all(m, type, start, end)) {
                double[] s = sums.computeIfAbsent(r.getTime().atZone(z).toLocalDate().toString(), k -> new double[2]);
                s[0] += value.apply(r);
                s[1]++;
            }
            for (Map.Entry<String, double[]> e : sums.entrySet()) set(days, e.getKey(), key, e.getValue()[0] / e.getValue()[1]);
        } catch (Exception e) {
            failed.add(key + ": " + e.getMessage());
        }
    }

    /** Minutes asleep, deep and REM, for the day of waking up. If two apps wrote the night, the longer one counts. */
    private static void sleep(HealthConnectManager m, JSONObject days, Instant start, Instant end, ZoneId z, List<String> failed) {
        try {
            Map<String, Map<String, double[]>> nights = new HashMap<>();
            for (SleepSessionRecord r : all(m, SleepSessionRecord.class, start, end)) {
                double[] s = nights.computeIfAbsent(r.getEndTime().atZone(z).toLocalDate().toString(), k -> new HashMap<>())
                        .computeIfAbsent(r.getMetadata().getDataOrigin().getPackageName(), k -> new double[3]);
                double awake = 0;
                for (SleepSessionRecord.Stage t : r.getStages()) {
                    double min = Duration.between(t.getStartTime(), t.getEndTime()).toMinutes();
                    if (t.getType() == SleepSessionRecord.StageType.STAGE_TYPE_SLEEPING_DEEP) s[1] += min;
                    else if (t.getType() == SleepSessionRecord.StageType.STAGE_TYPE_SLEEPING_REM) s[2] += min;
                    else if (t.getType() == SleepSessionRecord.StageType.STAGE_TYPE_AWAKE || t.getType() == SleepSessionRecord.StageType.STAGE_TYPE_AWAKE_IN_BED
                            || t.getType() == SleepSessionRecord.StageType.STAGE_TYPE_AWAKE_OUT_OF_BED) awake += min;
                }
                s[0] += Duration.between(r.getStartTime(), r.getEndTime()).toMinutes() - awake;
            }
            for (Map.Entry<String, Map<String, double[]>> n : nights.entrySet()) {
                double[] best = new double[3];
                for (double[] s : n.getValue().values()) if (s[0] > best[0]) best = s;
                set(days, n.getKey(), "sl", best[0]);
                if (best[1] > 0) set(days, n.getKey(), "dp", best[1]);
                if (best[2] > 0) set(days, n.getKey(), "rm", best[2]);
            }
        } catch (Exception e) {
            failed.add("sl: " + e.getMessage());
        }
    }

    /** The workouts since start, anew; older ones and known details stay. */
    private static JSONArray sessions(HealthConnectManager m, JSONArray old, Instant start, Instant end, List<String> failed) {
        try {
            Map<String, JSONObject> known = new HashMap<>();
            JSONArray out = new JSONArray();
            for (int n = 0; n < old.length(); n++) {
                JSONObject o = old.getJSONObject(n);
                known.put(o.getString("id"), o);
                if (o.getLong("at") < start.toEpochMilli()) out.put(o);
            }
            for (ExerciseSessionRecord r : all(m, ExerciseSessionRecord.class, start, end)) {
                if (r.getStartTime().isBefore(start)) continue;
                JSONObject o = new JSONObject().put("id", r.getMetadata().getId()).put("t", r.getExerciseType()).put("at", r.getStartTime().toEpochMilli())
                        .put("end", r.getEndTime().toEpochMilli()).put("o", r.getMetadata().getDataOrigin().getPackageName());
                if (r.getTitle() != null) o.put("n", r.getTitle().toString());
                JSONObject k = known.get(o.getString("id"));
                if (k != null && k.getLong("end") == o.getLong("end")) for (String key : new String[] {"d", "p", "x", "a", "k", "r", "rk"}) if (k.has(key)) o.put(key, k.get(key));
                out.put(o);
            }
            return out;
        } catch (Exception e) {
            failed.add("sport: " + e.getMessage());
            return old;
        }
    }

    private static <T> T within(HealthConnectManager m, AggregationType<T> type, TimeRangeFilter range) throws Exception {
        Answer<AggregateRecordsResponse<T>> answer = new Answer<>();
        m.aggregate(new AggregateRecordsRequest.Builder<T>(range).addAggregationType(type).build(), DIRECT, answer);
        return answer.get().get(type);
    }

    /** Distance, pulse and energy of each workout. The phone limits how much an app may read: what is left comes at the next time. */
    private static void details(Context c, HealthConnectManager m, JSONArray sport, List<String> failed) throws JSONException {
        int left = 120;
        for (int n = sport.length() - 1; n >= 0 && left > 0; n--) {
            JSONObject o = sport.getJSONObject(n);
            if (o.has("k") || o.getLong("end") <= o.getLong("at")) continue;
            left--;
            TimeRangeFilter range = new TimeInstantRangeFilter.Builder().setStartTime(Instant.ofEpochMilli(o.getLong("at"))).setEndTime(Instant.ofEpochMilli(o.getLong("end"))).build();
            try {
                if (has(c, "READ_DISTANCE")) {
                    android.health.connect.datatypes.units.Length v = within(m, DistanceRecord.DISTANCE_TOTAL, range);
                    if (v != null) o.put("d", Math.round(v.getInMeters()));
                }
                if (has(c, "READ_HEART_RATE")) {
                    Long mean = within(m, HeartRateRecord.BPM_AVG, range), max = within(m, HeartRateRecord.BPM_MAX, range);
                    if (mean != null) o.put("p", mean);
                    if (max != null) o.put("x", max);
                }
                if (has(c, "READ_ACTIVE_CALORIES_BURNED")) {
                    android.health.connect.datatypes.units.Energy v = within(m, ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL, range);
                    if (v != null) o.put("a", Math.round(v.getInCalories() / 1000));
                }
                if (System.currentTimeMillis() - o.getLong("end") > 2 * 86400000L) o.put("k", 1); // young ones may still get more from the watch
            } catch (Exception e) {
                return;
            }
        }
    }

    /** What an app wrote during the workout; of another app only if its own has nothing. */
    private static <T extends Record> List<T> during(HealthConnectManager m, Class<T> type, JSONObject o) throws Exception {
        List<T> all = all(m, type, Instant.ofEpochMilli(o.getLong("at")), Instant.ofEpochMilli(o.getLong("end"))), own = new ArrayList<>();
        for (T r : all) if (r.getMetadata().getDataOrigin().getPackageName().equals(o.optString("o"))) own.add(r);
        return own.isEmpty() ? all : own;
    }

    private static List<double[]> sorted(List<double[]> l, JSONObject o) throws JSONException {
        long a = o.getLong("at"), b = o.getLong("end");
        l.removeIf(v -> v[0] < a || v[0] > b);
        l.sort(Comparator.comparingDouble(v -> v[0]));
        return l;
    }

    /** Pulse over time, kilometers, steps and climb of the workouts of the last 60 days, as "r". The route stays where it is. */
    private static void runs(Context c, HealthConnectManager m, JSONArray sport) throws JSONException {
        int left = 20;
        long now = System.currentTimeMillis();
        List<JSONObject> newest = new ArrayList<>();
        for (int n = 0; n < sport.length(); n++) newest.add(sport.getJSONObject(n));
        newest.sort(Comparator.comparingLong(o -> -o.optLong("at")));
        for (JSONObject o : newest) {
            long at = o.getLong("at"), end = o.getLong("end");
            if (left == 0 || now - end > 60 * 86400000L) return;
            if (o.has("rk") || end <= at || end - at > 86400000L) continue;
            left--;
            try {
                JSONObject r = new JSONObject();
                List<double[]> pulse = new ArrayList<>(), speed = new ArrayList<>(), way = new ArrayList<>();
                if (has(c, "READ_HEART_RATE")) for (HeartRateRecord h : during(m, HeartRateRecord.class, o)) for (HeartRateRecord.HeartRateSample s : h.getSamples()) pulse.add(new double[] {s.getTime().toEpochMilli(), s.getBeatsPerMinute()});
                sorted(pulse, o);
                if (pulse.size() > 2) {
                    JSONArray h = new JSONArray();
                    for (int v : Run.curve(pulse, at, end)) h.put(v);
                    r.put("h", h).put("hs", Run.step(at, end));
                }
                if (has(c, "READ_SPEED")) for (SpeedRecord h : during(m, SpeedRecord.class, o)) for (SpeedRecord.SpeedRecordSample s : h.getSamples()) speed.add(new double[] {s.getTime().toEpochMilli(), s.getSpeed().getInMetersPerSecond()});
                Run run = Run.of(Run.stretches(sorted(speed, o)), pulse, o.optDouble("d", 0));
                if (run == null && has(c, "READ_DISTANCE")) {
                    for (DistanceRecord d : during(m, DistanceRecord.class, o)) way.add(new double[] {d.getStartTime().toEpochMilli(), d.getEndTime().toEpochMilli(), d.getDistance().getInMeters()});
                    run = Run.of(sorted(way, o), pulse, o.optDouble("d", 0));
                }
                if (run != null) {
                    JSONArray km = new JSONArray();
                    for (int[] k : run.km) km.put(new JSONArray().put(k[0]).put(k[1]));
                    r.put("km", km).put("mv", run.moving);
                    if (run.rest != null) r.put("rest", new JSONArray().put(run.rest[0]).put(run.rest[1]).put(run.rest[2]));
                }
                TimeRangeFilter range = new TimeInstantRangeFilter.Builder().setStartTime(Instant.ofEpochMilli(at)).setEndTime(Instant.ofEpochMilli(end)).build();
                if (has(c, "READ_STEPS")) {
                    Long steps = within(m, StepsRecord.STEPS_COUNT_TOTAL, range);
                    if (steps != null && steps > 0) r.put("st", steps);
                    double sum = 0;
                    int n = 0;
                    for (StepsCadenceRecord h : during(m, StepsCadenceRecord.class, o)) for (StepsCadenceRecord.StepsCadenceRecordSample s : h.getSamples()) if (s.getRate() > 0) {
                        sum += s.getRate();
                        n++;
                    }
                    if (n > 2) r.put("c", Math.round(sum / n));
                }
                if (has(c, "READ_ELEVATION_GAINED")) {
                    android.health.connect.datatypes.units.Length v = within(m, ElevationGainedRecord.ELEVATION_GAINED_TOTAL, range);
                    if (v != null) o.put("r", r.put("e", Math.round(v.getInMeters())));
                }
                o.put("r", r);
                if (now - end > 2 * 86400000L) o.put("rk", 1);
            } catch (Exception e) {
                return; // the phone limits how much an app may read: the rest comes at the next time
            }
        }
    }
}
