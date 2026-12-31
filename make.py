# SPDX-FileCopyrightText: 2026 Robert Aufschläger
# SPDX-License-Identifier: MIT
"""Builds Muskel-Figur.apk for the phone and Muskel-Figur-Uhr.apk for the watch, without Gradle: aapt2, javac, d8, then an aligned zip with an APK Signature Scheme v2 signature.

python3 make.py                        needs ANDROID_HOME (platform 34, build-tools), a JDK from 17 on and the Python package cryptography
python3 make.py --key                  only makes signing-key.pem, if there is none
python3 make.py --page OUT [en]        only puts the page together, for the tests and the preview

GITHUB_REPOSITORY or the file repo.txt ("owner/name") says where the app looks for updates."""
import base64, hashlib, os, re, shutil, struct, subprocess as sp, sys, zipfile, zlib
from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization as ser
from cryptography.hazmat.primitives.asymmetric import padding, rsa
from cryptography.x509.oid import NameOID
import datetime
import lang
os.chdir(os.path.dirname(os.path.abspath(__file__)))
PARTS = ["defaults", "data", "exercises", "anim", "plan", "day", "ai", "keep", "load", "health", "tips", "chat", "picture", "fit", "photo", "look", "posture", "about", "backup", "rest", "coach", "best", "week", "camera", "entry", "teach", "voice", "win", "watch"]
text = lambda f: open(f, encoding="utf-8").read()
def page(to, english=False):
    """All parts in one file. The English one is made from the same parts with lang/en.json (lang.py)."""
    en = lang.English()
    def said(name, code): en.part = name; return lang.javascript(code, en.say) if english else code
    head, code = text("page.html").split("<script>", 1); code, tail = code.rsplit("</script>", 1)
    code = said("page", code).replace("/*DATA*/", f"const EN = {str(english).lower()};\n" + "".join(said(p, text(p + ".part.js")) for p in PARTS)); en.done()
    os.makedirs(os.path.dirname(to) or ".", exist_ok=True); open(to, "w", encoding="utf-8").write((head.replace('lang="de"', 'lang="en"') if english else head) + "<script>" + code + "</script>" + tail); return code
if sys.argv[1:2] == ["--page"]: page(sys.argv[2], sys.argv[3:4] == ["en"]); sys.exit()

def signing_key():
    if os.environ.get("SIGNING_KEY"): open("signing-key.pem", "wb").write(base64.b64decode(os.environ["SIGNING_KEY"]))
    if not os.path.exists("signing-key.pem"):
        k = rsa.generate_private_key(65537, 3072); name = x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, "Muskel Figur")]); d = datetime.datetime(2026, 1, 1)
        crt = x509.CertificateBuilder().subject_name(name).issuer_name(name).public_key(k.public_key()).serial_number(x509.random_serial_number()).not_valid_before(d).not_valid_after(d + datetime.timedelta(days=36500)).sign(k, hashes.SHA256())
        open("signing-key.pem", "wb").write(k.private_bytes(ser.Encoding.PEM, ser.PrivateFormat.PKCS8, ser.NoEncryption()) + crt.public_bytes(ser.Encoding.PEM))
        print("Neuer Schlüssel: signing-key.pem. Sichere ihn. Nur damit signierte Versionen lassen sich als Update installieren.")
    os.chmod("signing-key.pem", 0o600)
if sys.argv[1:2] == ["--key"]: signing_key(); sys.exit()

def tools():
    """The official Android SDK. TOOLS names its parts one by one: android.jar, aapt2, d8.jar."""
    if os.environ.get("TOOLS"): return [os.path.join(os.environ["TOOLS"], n) for n in ("android.jar", "aapt2", "d8.jar")]
    home = os.environ.get("ANDROID_HOME") or os.environ.get("ANDROID_SDK_ROOT") or sys.exit("Setze ANDROID_HOME auf den Ordner deines Android SDK. Siehe docs/BAUEN.md.")
    jar = os.path.join(home, "platforms", "android-34", "android.jar"); found = os.path.join(home, "build-tools")
    ready = [v for v in (os.listdir(found) if os.path.isdir(found) else []) if re.fullmatch(r"[\d.]+", v) and int(v.split(".")[0]) >= 34 and os.path.exists(os.path.join(found, v, "lib", "d8.jar"))]
    if not os.path.exists(jar) or not ready: sys.exit('Es fehlen Teile des SDK. Installiere sie mit: sdkmanager "platforms;android-34" "build-tools;34.0.0"')
    best = os.path.join(found, max(ready, key=lambda v: [int(x) for x in v.split(".")]))
    return [jar, os.path.join(best, "aapt2.exe" if os.name == "nt" else "aapt2"), os.path.join(best, "lib", "d8.jar")]
JAR, AAPT, R8 = tools()
run = lambda *a: sp.run(a, check=True)
shutil.rmtree("build", ignore_errors=True); os.makedirs("build/gen/de/muskelfigur/app")
repo = (os.environ.get("GITHUB_REPOSITORY") or (text("repo.txt") if os.path.exists("repo.txt") else "")).strip()
if repo and not re.fullmatch(r"[A-Za-z0-9-]+/[A-Za-z0-9._-]+", repo): sys.exit("repo.txt braucht die Form name/repository.")
open("build/gen/de/muskelfigur/app/Repo.java", "w").write(f'package de.muskelfigur.app;\nfinal class Repo {{ static final String NAME = "{repo}"; }}\n')
data = page("assets/index.html"); page("assets/index-en.html", True)
# the icon, from the same shapes
half = re.search(r'HALF = "([^"]+)"', data)[1]; front = data[data.index("front: {"):data.index("back: {")]
front = front.replace("[ARM]", "[" + re.search(r'ARM = ("[^"]+")', data)[1] + "]").replace("[FOREARM]", "[" + re.search(r'FOREARM = ("[^"]+")', data)[1] + "]")
mir = lambda p: re.sub(r"(-?[\d.]+) (-?[\d.]+)", lambda m: f"{100 - float(m[1]):g} {m[2]}", p)
def vector(name, ground, plain, lit):
    s = lambda p, c: f'<path android:fillColor="{c}" android:pathData="{p} {mir(p)}"/>'
    body = s(half, ground) if ground else ""
    for i, ps in re.findall(r"(\w+): \[((?:\"[^\"]+\"(?:, )?)+)\]", front):
        for p in re.findall(r'"([^"]+)"', ps): body += s(p, lit if i.startswith("brust") else plain)
    open(f"res/drawable/{name}.xml", "w", encoding="utf-8").write(f'<?xml version="1.0" encoding="utf-8"?>\n<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108"><group android:scaleX="0.72" android:scaleY="0.72" android:translateX="18" android:translateY="-1">{body}</group></vector>\n')
vector("ic_front", "#014867", "#6FA6BC", "#FED48C"); vector("ic_mono", None, "#FFFFFF", "#FFFFFF")
# the body for the watch, from the same shapes
back = data[data.index("back: {"):data.index("const move = ")].replace("[ARM]", "[" + re.search(r'ARM = ("[^"]+")', data)[1] + "]").replace("[FOREARM]", "[" + re.search(r'FOREARM = ("[^"]+")', data)[1] + "]")
pairs_of = lambda t: ", ".join(f'{{"{i}", "{" ".join(re.findall(chr(34) + "([^" + chr(34) + "]+)" + chr(34), ps))}"}}' for i, ps in re.findall(r"(\w+): \[((?:\"[^\"]+\"(?:, )?)+)\]", t))
os.makedirs("build/gen-uhr/de/muskelfigur/app"); open("build/gen-uhr/de/muskelfigur/app/Shapes.java", "w", encoding="utf-8").write(f'package de.muskelfigur.app;\n/** Made by make.py from data.part.js: one half of the body in a box of 100 by 300, and its muscles. */\nfinal class Shapes {{\n    static final String HALF = "{half}";\n    static final String[][] FRONT = {{{pairs_of(front)}}};\n    static final String[][] BACK = {{{pairs_of(back)}}};\n}}\n')
run(AAPT, "compile", "--dir", "res", "-o", "build/res.zip")
os.makedirs("build/stubs")
javac = ["javac", "-nowarn", "-source", "8", "-target", "8", "-Xlint:-options", "-encoding", "UTF-8"]
run(*javac, "-bootclasspath", JAR, "-d", "build/stubs", "stubs/java/lang/invoke/LambdaMetafactory.java")
# the key stays the same for all versions, else the phone refuses an update, and phone and watch would not talk to each other
signing_key()
pem = open("signing-key.pem", "rb").read(); key = ser.load_pem_private_key(pem, None); cert = x509.load_pem_x509_certificate(pem)
code, name = re.search(r'versionCode="(\d+)" android:versionName="([\d.]+)"', text("AndroidManifest.xml")).groups()
java = lambda *dirs: [os.path.join(d, f) for r in dirs for d, _, fs in os.walk(r) for f in fs if f.endswith(".java")]

def words(b, sources):
    """Words.java: the English of all that these sources pass to Lang.t."""
    en = lang.English(); en.part = "java"; all = sorted({w for f in sources for w in lang.JAVA.findall(text(f))}); put = "".join(f'        EN.put("{w}", "{en.java(w)}");\n' for w in all); en.done()
    d = b + "/gen/de/muskelfigur/app"; os.makedirs(d, exist_ok=True); open(d + "/Words.java", "w", encoding="utf-8").write(f"package de.muskelfigur.app;\n/** Made by make.py from lang/en.json. */\nfinal class Words {{\n    static final java.util.HashMap<String, String> EN = new java.util.HashMap<>();\n    static {{\n{put}    }}\n}}\n")

def apk(out, manifest, least, sources, *more):
    b = "build/" + out[:-4]; os.makedirs(b + "/classes"); os.makedirs(b + "/gen")
    run(AAPT, "link", "-I", JAR, "--manifest", manifest, *more, "--java", b + "/gen", "--min-sdk-version", least, "--target-sdk-version", "34", "--version-code", code, "--version-name", name, "-o", b + "/base.apk", "build/res.zip")
    words(b, sources)
    run(*javac, "-bootclasspath", JAR + os.pathsep + "build/stubs", "-d", b + "/classes", *sources, *java(b + "/gen"))
    cls = [os.path.join(d, f) for d, _, fs in os.walk(b + "/classes") for f in fs]
    # This d8 fails on parameters without a name, which a newer javac writes: hide that attribute, it is only for debuggers.
    for f in cls:
        c = open(f, "rb").read(); open(f, "wb").write(c.replace(b"\0\x10MethodParameters", b"\0\x10XethodParameters"))
    run("java", "-cp", R8, "com.android.tools.r8.D8", "--release", "--min-api", least, "--lib", JAR, "--output", b, *cls)
    with zipfile.ZipFile(b + "/base.apk") as z: files = {n: z.read(n) for n in z.namelist()}
    files["classes.dex"] = open(b + "/classes.dex", "rb").read()
    open(out, "wb").write(signed_zip(files)); print(out, os.path.getsize(out))

def signed_zip(files):
    """Stored entries on 4 bytes, then the APK Signature Scheme v2."""
    body, cd = b"", b""
    for n, b in files.items():
        raw = n == "resources.arsc"; c = zlib.compressobj(9, zlib.DEFLATED, -15); comp = b if raw else c.compress(b) + c.flush(); name = n.encode()
        extra = b"\0" * (-(len(body) + 30 + len(name)) % 4) if raw else b""
        if len(extra) in (1, 2, 3): extra += b"\0" * 4
        if extra: extra = struct.pack("<HH", 0xD935, len(extra) - 4) + b"\0" * (len(extra) - 4)
        f = struct.pack("<HHHHHIII", 20, 0x800, 0 if raw else 8, 0, 0x21, zlib.crc32(b), len(comp), len(b)); off = len(body)
        body += b"PK\3\4" + f + struct.pack("<HH", len(name), len(extra)) + name + extra + comp
        cd += b"PK\1\2" + struct.pack("<H", 20) + f + struct.pack("<HHHHHII", len(name), 0, 0, 0, 0, 0, off) + name
    end = lambda off: b"PK\5\6" + struct.pack("<HHHHIIH", 0, 0, len(files), len(files), len(cd), off, 0)
    lp = lambda b: struct.pack("<I", len(b)) + b
    sha = lambda b: hashlib.sha256(b).digest()
    chunks = [sha(b"\xa5" + lp(part[i:i + 1048576])) for part in (body, cd, end(len(body))) for i in range(0, len(part), 1048576)]
    digest = sha(b"\x5a" + struct.pack("<I", len(chunks)) + b"".join(chunks)); ALG = 0x0103  # RSA PKCS#1 v1.5 with SHA-256
    signed = lp(lp(struct.pack("<I", ALG) + lp(digest))) + lp(lp(cert.public_bytes(ser.Encoding.DER))) + lp(b"")
    sig = key.sign(signed, padding.PKCS1v15(), hashes.SHA256()); pub = key.public_key().public_bytes(ser.Encoding.DER, ser.PublicFormat.SubjectPublicKeyInfo)
    v2 = lp(lp(lp(signed) + lp(lp(struct.pack("<I", ALG) + lp(sig))) + lp(pub)))
    pair = lambda i, v: struct.pack("<QI", len(v) + 4, i) + v
    pairs = pair(0x7109871A, v2); size = len(pairs) + 24
    block = struct.pack("<Q", size) + pairs + struct.pack("<Q", size) + b"APK Sig Block 42"
    return body + block + cd + end(len(body) + len(block))

# The app for the watch: its own page, and from the phone only what talks to the other side.
both = [os.path.join("src", "de", "muskelfigur", "app", f) for f in ("Wear.java", "WearIn.java")]
apk("Muskel-Figur-Uhr.apk", "uhr/AndroidManifest.xml", "30", both + java("uhr/src", "build/gen-uhr"))
# It travels inside the one for the phone, which hands it over in one message (Peer.update). A message holds 100 KB.
if os.path.getsize("Muskel-Figur-Uhr.apk") > 95000: sys.exit("Muskel-Figur-Uhr.apk ist zu groß, um sie in einer Nachricht an die Uhr zu schicken.")
shutil.copy("Muskel-Figur-Uhr.apk", "assets/uhr.apk")
apk("Muskel-Figur.apk", "AndroidManifest.xml", "29", java("src", "build/gen"), "-A", "assets")
