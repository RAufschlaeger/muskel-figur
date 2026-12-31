// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
package de.muskelfigur.app;

import android.app.Application;
import android.content.Context;
import java.util.Locale;

/**
 * German or English. All texts are written in German, and lang/en.json has the English ones: make.py makes Words.java and a second page from it.
 * As chosen in the settings, else as the phone: German where it speaks German, English everywhere else.
 */
public final class Lang extends Application {
    private static Context app;

    @Override
    public void onCreate() {
        super.onCreate();
        app = this;
    }

    /** "de", "en", or "" for the language of the phone. */
    static String chosen() { return app == null ? "de" : Store.prefs(app).getString("lang", ""); }

    static String code() {
        String s = chosen();
        if (s.isEmpty()) s = app.getResources().getConfiguration().getLocales().get(0).getLanguage();
        return s.equals("de") ? "de" : "en";
    }

    static boolean english() { return code().equals("en"); }

    /** The language to speak and to listen to, in the kind that the phone uses if it is the same one. */
    static Locale voice() {
        Locale phone = app == null ? Locale.GERMANY : app.getResources().getConfiguration().getLocales().get(0);
        return phone.getLanguage().equals(code()) && !phone.getCountry().isEmpty() ? phone : english() ? Locale.US : Locale.GERMANY;
    }

    /** make.py stops where one of these texts is not in the table. */
    static String t(String german) {
        if (!english()) return german;
        String s = Words.EN.get(german);
        return s == null ? german : s;
    }

    /** A number as it is written: 2,5 or 2.5. */
    static String comma(String number) { return english() ? number : number.replace('.', ','); }
}
