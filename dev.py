# SPDX-FileCopyrightText: 2026 Robert Aufschläger
# SPDX-License-Identifier: MIT
"""Alles für die Entwicklung, unter Windows, macOS und Linux.

python dev.py vorschau                 Oberfläche im Browser, mit erfundenen Daten. Nach einer Änderung F5 drücken
python dev.py veroeffentlichen NAME    einmal am Anfang: legt das GitHub-Repository an und lädt alles hoch
python dev.py version 2.3 "Was neu ist"  neue Version: Nummer erhöhen, Commit, Push. GitHub baut die APK
python dev.py pruefen                  sucht nach Dateien, die nicht ins Repository gehören
python dev.py bauen                    APK auf diesem Rechner bauen (braucht das Android SDK, docs/BAUEN.md)
python dev.py aufs-handy               die gebaute APK per USB installieren (braucht adb)
python dev.py auf-die-uhr [DATEI]      die App für die Uhr über WLAN installieren (braucht adb, docs/UHR.md)"""
import base64, http.server, json, os, re, shutil, subprocess as sp, sys, time, webbrowser

os.chdir(os.path.dirname(os.path.abspath(__file__)))
MANIFEST = "AndroidManifest.xml"
text = lambda f: open(f, encoding="utf-8").read()

def run(*a, **k):
    return sp.run(a, check=True, text=True, **k)

def out(*a):
    return sp.run(a, check=True, text=True, stdout=sp.PIPE).stdout.strip()

def need(tool, how):
    if not shutil.which(tool): sys.exit(f"Es fehlt {tool}. Installiere es mit: {how}")

def preview():
    first = dict(chat={}, start=0, fresh=0, picks=[], log=[], ready=True, asked=True, allowed=True, tile=True, meds=None, medlog=[], weights=[], names=False, ex=[], own=[], goal=None, plan=None)
    class Page(http.server.BaseHTTPRequestHandler):
        def do_GET(self):
            path, _, ask = self.path.partition("?")
            if path != "/": return self.send_error(404)
            run(sys.executable, "make.py", "--page", "build/vorschau.html", *(["en"] if ask == "en" else []))
            a, _, b = text("test/phone.js").rpartition("%s")
            page = text("build/vorschau.html").replace("<head>", f"<head><script>{text('test/personal.js')}\n{a}{json.dumps(first)}{b}</script>", 1).encode()
            self.send_response(200); self.send_header("Content-Type", "text/html; charset=utf-8"); self.send_header("Content-Length", str(len(page))); self.end_headers(); self.wfile.write(page)
        def log_message(self, *a): pass
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 8000), Page)
    print("Vorschau: http://127.0.0.1:8000 (Ende mit Strg+C). Handygröße: im Browser F12, dann das Gerätesymbol. Auf Englisch: http://127.0.0.1:8000/?en"); webbrowser.open("http://127.0.0.1:8000")
    try: server.serve_forever()
    except KeyboardInterrupt: pass

# Names and contents that must never be published.
BAD_NAMES = re.compile(r"\.(pem|jks|keystore|p12|apk|csv|env)$|meine-daten|(^|/)(personal|privat)/|-privat\b", re.I)
BAD_TEXT = [("privater Schlüssel", re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----")), ("importierte eigene Daten", re.compile(r'^\s*\{\s*"app"\s*:\s*"muskel-figur"')),
            ("Tailscale-Adresse", re.compile(r"\b[\w-]+\.tail[0-9a-f]{4,}\.ts\.net", re.I)), ("Token", re.compile(r'"token"\s*:\s*"[0-9A-Za-z_-]{20,}"')), ("GitHub-Token", re.compile(r"\bgh[pousr]_[0-9A-Za-z]{30,}"))]

def check():
    """Looks at what Git would publish."""
    found = []
    for f in out("git", "-c", "core.quotepath=off", "ls-files", "--cached", "--others", "--exclude-standard").splitlines():
        if BAD_NAMES.search(f): found.append(f"{f}: gehört nicht ins Repository"); continue
        try: t = text(f)
        except (UnicodeDecodeError, FileNotFoundError, IsADirectoryError): continue
        found += [f"{f}: {what}" for what, r in BAD_TEXT if r.search(t)]
    if found: sys.exit("Gestoppt, nichts hochgeladen:\n  " + "\n  ".join(found))
    print("Prüfung in Ordnung: keine Schlüssel, Daten oder Adressen gefunden.")

def now():
    return re.search(r'android:versionName="([\d.]+)"', text(MANIFEST))[1]

def release(v):
    run("git", "tag", "-a", "v" + v, "-m", "Version " + v)
    first = not out("git", "ls-remote", "--heads", "origin")
    run("git", "push", "-u", "origin", "HEAD")
    if first: time.sleep(20) # together with the very first push GitHub overlooks the tag, and there would be no release
    run("git", "push", "origin", "v" + v)
    print(f"Version {v} ist hochgeladen. GitHub baut jetzt die APK, meist in ein paar Minuten. Den Stand siehst du im Repository unter Actions.")

def version(v, what):
    need("git", "winget install Git.Git")
    if not re.fullmatch(r"\d+(\.\d+){1,2}", v): sys.exit("Die Version braucht die Form 2.3 oder 2.3.1.")
    num = lambda x: ([int(n) for n in x.split(".")] + [0, 0])[:3]
    if num(v) < num(now()): sys.exit(f"Die Version darf nicht niedriger sein als {now()}.")
    if out("git", "tag", "-l", "v" + v): sys.exit(f"Version {v} gibt es schon.")
    check(); run(sys.executable, "make.py", "--page", "build/vorschau.html"); run(sys.executable, "make.py", "--page", "build/vorschau-en.html", "en"); run(sys.executable, "lang.py")
    code = lambda t: int(re.search(r'android:versionCode="(\d+)"', t)[1])
    tags = [t for t in out("git", "tag", "-l", "v*").split() if re.fullmatch(r"v\d+(\.\d+){1,2}", t)]; last = max(tags, key=lambda t: num(t[1:]), default="")
    if last and num(v) < num(last[1:]): sys.exit(f"Veröffentlicht ist schon {last[1:]}. Nimm eine höhere Nummer.")
    # the same number where the files already carry it but nobody has published it; always above what is out, also where older files came back into this folder
    new = max(code(text(MANIFEST)) + (num(v) > num(now())), code(out("git", "show", last + ":" + MANIFEST)) + 1 if last else 0)
    m = re.sub(r'android:versionCode="\d+"', f'android:versionCode="{new}"', text(MANIFEST)); m = re.sub(r'android:versionName="[\d.]+"', f'android:versionName="{v}"', m)
    with open(MANIFEST, "w", encoding="utf-8", newline="\n") as f: f.write(m)
    run("git", "add", "-A"); run("git", "commit", "-m", f"Version {v}: {what}"); release(v)

def publish(name):
    need("git", "winget install Git.Git"); need("gh", "winget install GitHub.cli")
    if not re.fullmatch(r"[A-Za-z0-9._-]+", name): sys.exit("Der Name darf nur Buchstaben, Ziffern, Punkt, Minus und Unterstrich enthalten.")
    if sp.run(["gh", "auth", "status"], stdout=sp.DEVNULL, stderr=sp.DEVNULL).returncode: sys.exit("Melde dich zuerst an: gh auth login -s workflow")
    run("gh", "auth", "setup-git")
    if not os.path.exists("signing-key.pem"): sys.exit("Es fehlt signing-key.pem. Lege deinen Schlüssel in diesen Ordner oder erzeuge einen neuen: python dev.py schluessel")
    if not os.path.isdir(".git"): run("git", "init", "-b", "main")
    if "origin" in out("git", "remote").split(): sys.exit(f'Dieser Ordner gehört schon zu einem Repository. Neue Version: python dev.py version {now()} "Was neu ist"')
    # commits carry a name and an address for good: take those that GitHub gives out for this
    me = json.loads(out("gh", "api", "user")); run("git", "config", "user.name", me["login"]); run("git", "config", "user.email", f'{me["id"]}+{me["login"]}@users.noreply.github.com')
    check(); run("git", "add", "-A")
    if out("git", "status", "--porcelain"): run("git", "commit", "-m", "Muskel Figur " + now())
    run("gh", "repo", "create", name, "--public", "--source", ".", "--remote", "origin", "--description", "Krafttraining auf Android und Galaxy Watch, ohne Konto und ohne Werbung. Open source strength training app for Android and Wear OS, in German.")
    # nice to have: it goes on without them
    quiet = dict(stdout=sp.DEVNULL, stderr=sp.DEVNULL); at = f'{me["login"]}/{name}'
    sp.run(["gh", "repo", "edit", at, "--add-topic", "android,wear-os,galaxy-watch,strength-training,workout-tracker,health-connect,openclaw", "--enable-wiki=false"], **quiet)
    if sp.run(["gh", "api", "-X", "PUT", f"repos/{at}/private-vulnerability-reporting"], **quiet).returncode: print("Schalte auf GitHub noch ein: Settings, Advanced Security, Private vulnerability reporting. So können andere dir Sicherheitslücken vertraulich melden.")
    run("gh", "secret", "set", "SIGNING_KEY", input=base64.b64encode(open("signing-key.pem", "rb").read()).decode()); release(now())
    print(f'Auf dem Handy: https://github.com/{me["login"]}/{name}/releases/latest')

def watch(apk):
    """The watch has no USB: pair it once over Wi-Fi, connect, install."""
    need("adb", "winget install Google.PlatformTools")
    name = "Muskel-Figur-Uhr.apk"; apk = apk or next((f for f in (name, os.path.join(os.path.expanduser("~"), "Downloads", name)) if os.path.exists(f)), "")
    if not os.path.exists(apk): sys.exit(f"Es fehlt {name}. Lade sie aus dem neuesten Release in diesen Ordner oder baue sie: python dev.py bauen")
    there = lambda: [d for d in re.findall(r"^(\S+)\tdevice$", out("adb", "devices").replace("\r", ""), re.M) if "watch" in out("adb", "-s", d, "shell", "getprop", "ro.build.characteristics")]
    if not there():
        print("Uhr und PC müssen im selben WLAN sein. Auf der Uhr: Einstellungen, Entwickleroptionen, Kabelloses Debugging (Wireless debugging).")
        a = input("Beim ersten Mal: Tippe dort auf „Neues Gerät koppeln“ und gib die Adresse ein, zum Beispiel 192.168.1.20:37123. Schon gekoppelt: nur Enter. ").strip()
        if a: run("adb", "pair", a, input("Der Code mit 6 Ziffern: ").strip())
        run("adb", "connect", input("Jetzt die Adresse von der Seite davor. Die Zahl hinter dem Doppelpunkt ist eine andere: ").strip())
    if not there(): sys.exit("Keine Uhr gefunden. Schalte Kabelloses Debugging auf der Uhr aus und wieder ein und starte den Befehl noch einmal.")
    run("adb", "-s", there()[0], "install", "-r", apk)
    # so that later versions can come from the phone: some watches have no page for this
    sp.run(["adb", "-s", there()[0], "shell", "appops", "set", "de.muskelfigur.app", "REQUEST_INSTALL_PACKAGES", "allow"])
    print("Fertig. Öffne auf der Uhr „Muskel Figur“. Schalte danach das kabellose Debugging wieder aus, das schont den Akku.")

def key():
    if os.path.exists("signing-key.pem"): sys.exit("signing-key.pem gibt es schon.")
    run(sys.executable, "make.py", "--key")

if __name__ == "__main__":
    a = sys.argv[1:]
    if a == ["vorschau"]: preview()
    elif a[:1] == ["veroeffentlichen"] and len(a) == 2: publish(a[1])
    elif a[:1] == ["version"] and len(a) == 3: version(a[1], a[2])
    elif a == ["pruefen"]: check()
    elif a == ["schluessel"]: key()
    elif a == ["bauen"]: run(sys.executable, "make.py")
    elif a == ["aufs-handy"]: need("adb", "winget install Google.PlatformTools"); run("adb", "install", "-r", "Muskel-Figur.apk")
    elif a[:1] == ["auf-die-uhr"] and len(a) < 3: watch(a[1] if len(a) == 2 else "")
    else: print(__doc__)
