// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
package de.muskelfigur.app;

import java.net.URI;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** The address of the person's own chat server. No Android here, so that a plain test can run it. */
final class Link {

    private Link() {}

    /** What was typed, as https://host[:port][/path]/v1, or null. Without encryption only within the own network. */
    static String base(String typed) {
        String s = typed == null ? "" : typed.trim();
        if (s.isEmpty() || s.matches(".*\\s.*")) return null;
        boolean named = s.matches("(?i)[a-z][a-z0-9+.-]*://.*");
        if (!named) s = (near(host("http://" + s)) && !host("http://" + s).endsWith(".ts.net") ? "http://" : "https://") + s;
        s = s.replaceAll("/+$", "").replaceAll("(/v1)?(/(chat/completions|models|responses))?$", "").replaceAll("/+$", "");
        try {
            URI u = new URI(s);
            String scheme = u.getScheme() == null ? "" : u.getScheme().toLowerCase(), h = u.getHost();
            if (h == null || u.getUserInfo() != null || u.getQuery() != null || u.getFragment() != null) return null;
            if (!scheme.equals("https") && !(scheme.equals("http") && near(h.toLowerCase()))) return null;
            return s + "/v1";
        } catch (Exception e) {
            return null;
        }
    }

    /** Where the gateway hands out a file of the agent's workspace, or null. The base is what base() made, the model "openclaw/<agent>". */
    static String picture(String base, String model, String path) {
        if (!base.endsWith("/v1") || !path.matches("(?i)(/|~/|[a-z]:[\\\\/])[^\\n]{1,500}\\.(png|jpe?g|webp|gif|svg|html?)")) return null;
        try {
            String agent = model.matches("openclaw/[\\w.-]+") && !model.equals("openclaw/default") ? "&agentId=" + model.substring(9) : "";
            return base.substring(0, base.length() - 3) + "/__openclaw__/assistant-media?source=" + java.net.URLEncoder.encode(path, "UTF-8") + agent;
        } catch (java.io.UnsupportedEncodingException e) {
            return null;
        }
    }

    /** Whether version a ("2.10") comes after b ("2.9"). */
    static boolean newer(String a, String b) {
        String[] x = a.split("[^0-9]+"), y = b.split("[^0-9]+");
        for (int n = 0; n < Math.max(x.length, y.length); n++) {
            long p = part(x, n), q = part(y, n);
            if (p != q) return p > q;
        }
        return false;
    }

    private static long part(String[] v, int n) { return n < v.length && v[n].matches("\\d{1,9}") ? Long.parseLong(v[n]) : 0; }

    private static String host(String url) {
        try {
            String h = new URI(url).getHost();
            return h == null ? "" : h.toLowerCase();
        } catch (Exception e) {
            return "";
        }
    }

    /** This phone, the home network, or a Tailscale network (100.64.0.0/10). */
    static boolean near(String h) {
        if (h.equals("localhost") || h.endsWith(".local") || h.endsWith(".ts.net") || h.endsWith(".fritz.box")) return true;
        Matcher m = Pattern.compile("(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})").matcher(h);
        if (!m.matches()) return false;
        int a = Integer.parseInt(m.group(1)), b = Integer.parseInt(m.group(2));
        return a == 10 || a == 127 || a == 192 && b == 168 || a == 172 && b >= 16 && b < 32 || a == 100 && b >= 64 && b < 128;
    }
}
