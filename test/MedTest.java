// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
package de.muskelfigur.app;
import java.time.*; import java.util.*;
public class MedTest {
  static ZoneId Z = ZoneId.of("Europe/Berlin"); static LocalDate D = LocalDate.of(2026, 12, 28); static List<MedPlan.Item> items = new ArrayList<>(); static Set<String> done = new HashSet<>();
  static MedPlan.Item item(String id, int t) { MedPlan.Item i = new MedPlan.Item(); i.id = i.name = id; i.time = t; items.add(i); return i; }
  static long t(int h, int m) { return MedPlan.at(D, h * 60 + m, Z); }
  static String next(int h, int m) { long n = MedPlan.next(items, done, t(h, m), Z); return n == 0 ? "-" : Instant.ofEpochMilli(n).atZone(Z).toLocalDateTime().toString().substring(8); }
  static String open(int h, int m) { StringBuilder b = new StringBuilder(); for (MedPlan.Item i : MedPlan.open(items, done, t(h, m), Z)) b.append(i.id).append(' '); return b.toString().trim(); }
  static void is(String a, String b) { if (!a.equals(b)) throw new AssertionError(a + " / " + b); }
  public static void main(String[] x) {
    MedPlan.Item a = item("a", 420), b = item("b", 465), c = item("c", 1230);
    is(next(6, 0), "28T07:00"); is(open(7, 0), "a"); is(next(7, 0), "28T07:45"); is(open(8, 0), "a b"); is(open(10, 0), "b"); done.add("b 2026-12-28"); is(open(8, 0), "a"); is(next(12, 0), "28T20:30"); is(next(21, 0), "29T07:00");
    if (!MedPlan.rings(MedPlan.open(items, done, t(7, 0), Z), t(6, 59), t(7, 0), Z) || MedPlan.rings(MedPlan.open(items, done, t(7, 5), Z), t(7, 0), t(7, 5), Z)) throw new AssertionError();
    a.remind = b.remind = false; c.days = 1 << 2; is(next(6, 0), "30T20:30"); c.days = 127; c.every = 5; c.first = D; is(next(6, 0), "28T20:30"); is(next(21, 0), "02T20:30"); is(open(20, 45), "c"); c.first = D.minusDays(1); is(open(20, 45), ""); is(next(6, 0), "01T20:30"); c.first = D.plusDays(40); c.every = 30; if (MedPlan.next(items, done, t(6, 0), Z) != MedPlan.at(D.plusDays(40), 1230, Z)) throw new AssertionError(); c.first = D.minusDays(1); c.every = 90; if (MedPlan.next(items, done, t(6, 0), Z) != MedPlan.at(D.plusDays(89), 1230, Z)) throw new AssertionError();
    List<MedPlan.Item> l = new ArrayList<>(); for (int m : new int[] {600, 630}) { MedPlan.Item i = new MedPlan.Item(); i.id = "n" + m; i.time = m; i.days = 1; l.add(i); }
    if (MedPlan.rung(l, t(9, 0), t(10, 5), 45 * 60000L, Z).size() != 1 || MedPlan.rung(l, t(10, 2), t(10, 5), 45 * 60000L, Z).size() != 0 || MedPlan.rung(l, 0, t(10, 40), 45 * 60000L, Z).size() != 2 || MedPlan.rung(l, 0, t(11, 0), 45 * 60000L, Z).size() != 1 || MedPlan.rung(l, 0, MedPlan.at(D.plusDays(1), 632, Z), 45 * 60000L, Z).size() != 0) throw new AssertionError("rung");
    c.remind = false; is(next(6, 0), "-"); is(MedPlan.dayOf(MedPlan.at(D, 60, Z), Z).toString(), "2026-12-28"); System.out.println("Meds ok"); } }
