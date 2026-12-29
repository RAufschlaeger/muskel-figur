// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
package java.lang.invoke;

/** Only for the compiler (the SDK's core-lambda-stubs.jar): d8 replaces each lambda, so nothing of this is in the app. */
public class LambdaMetafactory {
    public static CallSite metafactory(MethodHandles.Lookup l, String n, MethodType a, MethodType b, MethodHandle h, MethodType c) { return null; }
    public static CallSite altMetafactory(MethodHandles.Lookup l, String n, MethodType a, Object... args) { return null; }
}
