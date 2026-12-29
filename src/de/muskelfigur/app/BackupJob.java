// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
package de.muskelfigur.app;

import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;

/** Runs the backup by itself: shortly after the app was left, and twice a day. The phone waits for a network and tries again where the server was out of reach. */
public final class BackupJob extends JobService {
    private static final int DAILY = 1, SOON = 2;

    private static JobInfo.Builder job(Context c, int id) { return new JobInfo.Builder(id, new ComponentName(c, BackupJob.class)).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY); }

    static void plan(Context c) {
        JobScheduler s = c.getSystemService(JobScheduler.class);
        if (!Backup.on(c)) {
            s.cancel(DAILY);
            s.cancel(SOON);
        } else if (s.getPendingJob(DAILY) == null) {
            s.schedule(job(c, DAILY).setPeriodic(12 * 3600000L).setPersisted(true).build());
        }
    }

    static void soon(Context c) {
        if (Backup.on(c)) c.getSystemService(JobScheduler.class).schedule(job(c, SOON).setMinimumLatency(2000).setBackoffCriteria(5 * 60000L, JobInfo.BACKOFF_POLICY_EXPONENTIAL).build());
    }

    @Override
    public boolean onStartJob(JobParameters p) {
        new Thread(() -> {
            boolean fine = Backup.save(getApplicationContext(), false);
            jobFinished(p, !fine && p.getJobId() == SOON);
        }).start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters p) { return p.getJobId() == SOON; }
}
