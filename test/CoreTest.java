// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
package de.muskelfigur.app;
public class CoreTest { public static void main(String[] a) {
  String one = Core.append("[]", 5, 1, "[]", "[]"), two = Core.append(one, 9, 72, "[\"lat\",\"waden\"]", "[{\"id\":\"a\"}]");
  System.out.println(two + " " + Core.count("[\"lat\",\"waden\"]") + Core.count("[]") + " " + Core.minutes(0, 20000) + Core.minutes(0, 90000));
  if (!two.equals("[{\"start\":9,\"min\":72,\"sel\":[\"lat\",\"waden\"],\"ex\":[{\"id\":\"a\"}]},{\"start\":5,\"min\":1,\"sel\":[],\"ex\":[]}]")) throw new AssertionError(two); } }
