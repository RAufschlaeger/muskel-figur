# SPDX-FileCopyrightText: 2026 Robert Aufschläger
# SPDX-License-Identifier: MIT
"""The logic without Android, on a plain JVM: sessions, reminders, addresses, versions. Run: python3 test/logic.py (needs a JDK)."""
import os, subprocess as sp, tempfile
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = "src/de/muskelfigur/app/"
with tempfile.TemporaryDirectory() as d:
    sp.run(["javac", "-encoding", "UTF-8", "-d", d] + [SRC + n + ".java" for n in ("Core", "MedPlan", "Link", "Run")] + ["test/" + n + ".java" for n in ("CoreTest", "MedTest", "LinkTest", "RunTest")], check=True)
    for t in ("CoreTest", "MedTest", "LinkTest", "RunTest"): sp.run(["java", "-cp", d, "de.muskelfigur.app." + t], check=True)
