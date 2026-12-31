// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
package de.muskelfigur.app;

import android.content.Context;
import android.content.SharedPreferences;

/** German or English, as the phone says it. Until it has said so once, as the watch itself. The texts: see the class of the same name for the phone. */
final class Lang {
    private static String code = "de";

    private Lang() {}

    static void of(Context c, String said) {
        SharedPreferences p = c.getSharedPreferences("lang", Context.MODE_PRIVATE);
        String now = said.isEmpty() ? p.getString("code", c.getResources().getConfiguration().getLocales().get(0).getLanguage()) : said;
        if (!said.isEmpty() && !said.equals(p.getString("code", ""))) p.edit().putString("code", said).commit();
        code = now.equals("de") ? "de" : "en";
    }

    static boolean english() { return code.equals("en"); }

    static String t(String german) {
        if (!english()) return german;
        String s = Words.EN.get(german);
        return s == null ? german : s;
    }

    static String comma(String number) { return english() ? number : number.replace('.', ','); }
}
