# SPDX-FileCopyrightText: 2026 Robert Aufschläger
# SPDX-License-Identifier: MIT
"""Everything for development, on Windows, macOS and Linux.

python dev.py preview                  the pages in the browser, with invented data. Press F5 after a change
python dev.py publish NAME             once at the start: creates the GitHub repository and uploads everything
python dev.py version 2.3 "What is new"  new version: raise the number, commit, push. GitHub builds the APK
python dev.py check                    looks for files that do not belong in the repository
python dev.py build                    build the APK on this computer (needs the Android SDK, docs/BUILD.md)
python dev.py key                      create the key that signs the APK
python dev.py to-phone                 install the built APK over USB (needs adb)
python dev.py to-watch [FILE]          install the app for the watch over Wi-Fi (needs adb, docs/WATCH.md)"""
import base64, http.server, json, os, re, shutil, subprocess as sp, sys, time, webbrowser

os.chdir(os.path.dirname(os.path.abspath(__file__)))
MANIFEST = "AndroidManifest.xml"
text = lambda f: open(f, encoding="utf-8").read()

def run(*a, **k):
    return sp.run(a, check=True, text=True, **k)

def out(*a):
    return sp.run(a, check=True, text=True, stdout=sp.PIPE).stdout.strip()

def need(tool, how):
    if not shutil.which(tool): sys.exit(f"{tool} is missing. Install it with: {how}")

def preview():
    first = dict(chat={}, start=0, fresh=0, picks=[], log=[], ready=True, asked=True, allowed=True, tile=True, meds=None, medlog=[], weights=[], names=False, ex=[], own=[], goal=None, plan=None)
    class Page(http.server.BaseHTTPRequestHandler):
        def do_GET(self):
            path, _, ask = self.path.partition("?")
            if path != "/": return self.send_error(404)
            run(sys.executable, "make.py", "--page", "build/preview.html", *(["en"] if ask == "en" else []))
            a, _, b = text("test/phone.js").rpartition("%s")
            page = text("build/preview.html").replace("<head>", f"<head><script>{text('test/personal.js')}\n{a}{json.dumps(first)}{b}</script>", 1).encode()
            self.send_response(200); self.send_header("Content-Type", "text/html; charset=utf-8"); self.send_header("Content-Length", str(len(page))); self.end_headers(); self.wfile.write(page)
        def log_message(self, *a): pass
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 8000), Page)
    print("Preview: http://127.0.0.1:8000 (stop with Ctrl+C). Phone size: F12 in the browser, then the device icon. In English: http://127.0.0.1:8000/?en"); webbrowser.open("http://127.0.0.1:8000")
    try: server.serve_forever()
    except KeyboardInterrupt: pass

# Names and contents that must never be published.
BAD_NAMES = re.compile(r"\.(pem|jks|keystore|p12|apk|csv|env)$|meine-daten|(^|/)(personal|privat)/|-privat\b", re.I)
BAD_TEXT = [("private key", re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----")), ("imported own data", re.compile(r'^\s*\{\s*"app"\s*:\s*"muskel-figur"')),
            ("Tailscale address", re.compile(r"\b[\w-]+\.tail[0-9a-f]{4,}\.ts\.net", re.I)), ("token", re.compile(r'"token"\s*:\s*"[0-9A-Za-z_-]{20,}"')), ("GitHub token", re.compile(r"\bgh[pousr]_[0-9A-Za-z]{30,}"))]

def check():
    """Looks at what Git would publish."""
    found = []
    for f in out("git", "-c", "core.quotepath=off", "ls-files", "--cached", "--others", "--exclude-standard").splitlines():
        if BAD_NAMES.search(f): found.append(f"{f}: does not belong in the repository"); continue
        try: t = text(f)
        except (UnicodeDecodeError, FileNotFoundError, IsADirectoryError): continue
        found += [f"{f}: {what}" for what, r in BAD_TEXT if r.search(t)]
    if found: sys.exit("Stopped, nothing uploaded:\n  " + "\n  ".join(found))
    print("Check passed: no keys, data or addresses found.")

def now():
    return re.search(r'android:versionName="([\d.]+)"', text(MANIFEST))[1]

def release(v):
    run("git", "tag", "-a", "v" + v, "-m", "Version " + v)
    first = not out("git", "ls-remote", "--heads", "origin")
    run("git", "push", "-u", "origin", "HEAD")
    if first: time.sleep(20) # together with the very first push GitHub overlooks the tag, and there would be no release
    run("git", "push", "origin", "v" + v)
    print(f"Version {v} is uploaded. GitHub now builds the APK, usually within a few minutes. Follow it in the repository under Actions.")

def version(v, what):
    need("git", "winget install Git.Git")
    if not re.fullmatch(r"\d+(\.\d+){1,2}", v): sys.exit("The version has to look like 2.3 or 2.3.1.")
    num = lambda x: ([int(n) for n in x.split(".")] + [0, 0])[:3]
    if num(v) < num(now()): sys.exit(f"The version must not be lower than {now()}.")
    if out("git", "tag", "-l", "v" + v): sys.exit(f"Version {v} already exists.")
    check(); run(sys.executable, "make.py", "--page", "build/preview.html"); run(sys.executable, "make.py", "--page", "build/preview-en.html", "en"); run(sys.executable, "lang.py")
    code = lambda t: int(re.search(r'android:versionCode="(\d+)"', t)[1])
    tags = [t for t in out("git", "tag", "-l", "v*").split() if re.fullmatch(r"v\d+(\.\d+){1,2}", t)]; last = max(tags, key=lambda t: num(t[1:]), default="")
    if last and num(v) < num(last[1:]): sys.exit(f"{last[1:]} is already published. Take a higher number.")
    # the same number where the files already carry it but nobody has published it; always above what is out, also where older files came back into this folder
    new = max(code(text(MANIFEST)) + (num(v) > num(now())), code(out("git", "show", last + ":" + MANIFEST)) + 1 if last else 0)
    m = re.sub(r'android:versionCode="\d+"', f'android:versionCode="{new}"', text(MANIFEST)); m = re.sub(r'android:versionName="[\d.]+"', f'android:versionName="{v}"', m)
    with open(MANIFEST, "w", encoding="utf-8", newline="\n") as f: f.write(m)
    run("git", "add", "-A"); run("git", "commit", "-m", f"Version {v}: {what}"); release(v)

def publish(name):
    need("git", "winget install Git.Git"); need("gh", "winget install GitHub.cli")
    if not re.fullmatch(r"[A-Za-z0-9._-]+", name): sys.exit("The name may only contain letters, digits, dot, minus and underscore.")
    if sp.run(["gh", "auth", "status"], stdout=sp.DEVNULL, stderr=sp.DEVNULL).returncode: sys.exit("Sign in first: gh auth login -s workflow")
    run("gh", "auth", "setup-git")
    if not os.path.exists("signing-key.pem"): sys.exit("signing-key.pem is missing. Put your key into this folder or create a new one: python dev.py key")
    if not os.path.isdir(".git"): run("git", "init", "-b", "main")
    if "origin" in out("git", "remote").split(): sys.exit(f'This folder already belongs to a repository. New version: python dev.py version {now()} "What is new"')
    # commits carry a name and an address for good: take those that GitHub gives out for this
    me = json.loads(out("gh", "api", "user")); run("git", "config", "user.name", me["login"]); run("git", "config", "user.email", f'{me["id"]}+{me["login"]}@users.noreply.github.com')
    check(); run("git", "add", "-A")
    if out("git", "status", "--porcelain"): run("git", "commit", "-m", "Muskel Figur " + now())
    run("gh", "repo", "create", name, "--public", "--source", ".", "--remote", "origin", "--description", "Open source strength training app for Android and Wear OS, in English and German. No account, no ads.")
    # nice to have: it goes on without them
    quiet = dict(stdout=sp.DEVNULL, stderr=sp.DEVNULL); at = f'{me["login"]}/{name}'
    sp.run(["gh", "repo", "edit", at, "--add-topic", "android,wear-os,galaxy-watch,strength-training,workout-tracker,health-connect,openclaw", "--enable-wiki=false"], **quiet)
    if sp.run(["gh", "api", "-X", "PUT", f"repos/{at}/private-vulnerability-reporting"], **quiet).returncode: print("One more thing to turn on at GitHub: Settings, Advanced Security, Private vulnerability reporting. Then others can report vulnerabilities to you in private.")
    run("gh", "secret", "set", "SIGNING_KEY", input=base64.b64encode(open("signing-key.pem", "rb").read()).decode()); release(now())
    print(f'On the phone: https://github.com/{me["login"]}/{name}/releases/latest')

def watch(apk):
    """The watch has no USB: pair it once over Wi-Fi, connect, install."""
    need("adb", "winget install Google.PlatformTools")
    name = "Muskel-Figur-Uhr.apk"; apk = apk or next((f for f in (name, os.path.join(os.path.expanduser("~"), "Downloads", name)) if os.path.exists(f)), "")
    if not os.path.exists(apk): sys.exit(f"{name} is missing. Download it from the latest release into this folder or build it: python dev.py build")
    there = lambda: [d for d in re.findall(r"^(\S+)\tdevice$", out("adb", "devices").replace("\r", ""), re.M) if "watch" in out("adb", "-s", d, "shell", "getprop", "ro.build.characteristics")]
    if not there():
        print("Watch and PC have to be in the same Wi-Fi. On the watch: Settings, Developer options, Wireless debugging (German: Kabelloses Debugging).")
        a = input("The first time: tap \"Pair new device\" there and enter the address, for example 192.168.1.20:37123. Already paired: just Enter. ").strip()
        if a: run("adb", "pair", a, input("The code with 6 digits: ").strip())
        run("adb", "connect", input("Now the address from the page before. The number after the colon is a different one: ").strip())
    if not there(): sys.exit("No watch found. Turn wireless debugging on the watch off and on again and run the command once more.")
    run("adb", "-s", there()[0], "install", "-r", apk)
    # so that later versions can come from the phone: some watches have no page for this
    sp.run(["adb", "-s", there()[0], "shell", "appops", "set", "de.muskelfigur.app", "REQUEST_INSTALL_PACKAGES", "allow"])
    print("Done. Open Muskel Figur on the watch. Turn wireless debugging off again afterwards, that saves battery.")

def key():
    if os.path.exists("signing-key.pem"): sys.exit("signing-key.pem already exists.")
    run(sys.executable, "make.py", "--key")

if __name__ == "__main__":
    # the German names from before version 4.8 still work
    old = {"vorschau": "preview", "veroeffentlichen": "publish", "pruefen": "check", "schluessel": "key", "bauen": "build", "aufs-handy": "to-phone", "auf-die-uhr": "to-watch"}
    a = sys.argv[1:]; a[:1] = [old.get(x, x) for x in a[:1]]
    if a == ["preview"]: preview()
    elif a[:1] == ["publish"] and len(a) == 2: publish(a[1])
    elif a[:1] == ["version"] and len(a) == 3: version(a[1], a[2])
    elif a == ["check"]: check()
    elif a == ["key"]: key()
    elif a == ["build"]: run(sys.executable, "make.py")
    elif a == ["to-phone"]: need("adb", "winget install Google.PlatformTools"); run("adb", "install", "-r", "Muskel-Figur.apk")
    elif a[:1] == ["to-watch"] and len(a) < 3: watch(a[1] if len(a) == 2 else "")
    else: print(__doc__)
