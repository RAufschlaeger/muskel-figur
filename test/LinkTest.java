// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
package de.muskelfigur.app;
public class LinkTest {
    static void t(String in, String out) { String r = Link.base(in); if (out == null ? r != null : !out.equals(r)) throw new AssertionError(in + " -> " + r); }
    public static void main(String[] a) {
        t("https://pc.netz.ts.net", "https://pc.netz.ts.net/v1"); t("pc.netz.ts.net/", "https://pc.netz.ts.net/v1"); t("192.168.1.5:18789", "http://192.168.1.5:18789/v1"); t("100.101.1.2:18789", "http://100.101.1.2:18789/v1");
        t("http://10.0.0.2:18789/v1/chat/completions", "http://10.0.0.2:18789/v1"); t("https://x.de/claw/v1/", "https://x.de/claw/v1"); t("example.com", "https://example.com/v1"); t("http://example.com", null); t("http://8.8.8.8", null); t("http://192.168.1.5.evil.com", null);
        t("http://evil.com@192.168.1.1", null); t("https://a@b.de", null); t("http://100.200.0.1", null); t("file:///etc", null); t("", null); t("a b", null); t("https://b.de/?q=1", null); t("http://172.32.0.1", null); t("http://172.16.0.1", "http://172.16.0.1/v1");
        for (String[] v : new String[][] {{"2.10", "2.9"}, {"3", "2.9.9"}, {"2.2.1", "2.2"}}) if (!Link.newer(v[0], v[1]) || Link.newer(v[1], v[0])) throw new AssertionError(v[0]);
        if (Link.newer("2.2", "2.2") || Link.newer("2.2.0", "2.2") || Link.newer("", "2.2")) throw new AssertionError("same");
        String b = "https://pc.netz.ts.net:8443/v1", m = "https://pc.netz.ts.net:8443/__openclaw__/assistant-media?source=";
        if (!(m + "%2Fw%2Fa+b%26c.png&agentId=health").equals(Link.picture(b, "openclaw/health", "/w/a b&c.png")) || !(m + "%7E%2Fa.SVG").equals(Link.picture(b, "openclaw/default", "~/a.SVG")) || !(m + "%2Fa.svg").equals(Link.picture(b, "", "/a.svg"))) throw new AssertionError("picture");
        for (String p : new String[] {"https://x.de/a.png", "/etc/passwd", "a.png", "/a.png\n/b", ""}) if (Link.picture(b, "openclaw/health", p) != null) throw new AssertionError(p);
        System.out.println("Link ok");
    }
}
