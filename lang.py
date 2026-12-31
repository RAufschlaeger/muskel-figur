# SPDX-FileCopyrightText: 2026 Robert Aufschläger
# SPDX-License-Identifier: MIT
"""English from German. All texts of the app are written in German, in the code. lang/en.json says what each one is in English: make.py takes it for a second page and for Words.java.

python3 lang.py            says which texts have no English yet, and which entries nobody needs any more

A text is what stands between two tags, in an aria-label, a placeholder or an alt, or a whole string. What the code puts in between is {0}, {1} and so on: "Satz {0} von {1}".
The English one may use them in another order, or not at all. "=" as English means: the same in both. A line //<de turns this off up to //de>, for texts that only an AI reads."""
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
MARK = 0xE000  # characters of nobody, for what stands in ${ }
WORDS = {"return", "typeof", "case", "in", "of", "delete", "void", "throw", "new", "else", "do"}
TAG, ATTR = re.compile(r"<[^<>]*>"), re.compile(r'((?:aria-label|placeholder|alt)=\\?")([^"\\]*)')

CODE = re.compile(r"""[MLCZQHVA0-9 .,\-]+ | \#[0-9A-Fa-f]{3,8} | [a-z]+(?:[A-Z][a-z]*)+ | .*(?:\\\\|="|:\ [a-z\d]+;).* | [a-z0-9_\-./:\#=&?%+*,;\[\]()>~|"' {}\\^$@!]*""", re.X | re.S)

class English:
    """The table, and what was asked of it."""
    def __init__(self):
        with open(os.path.join(HERE, "lang", "en.json"), encoding="utf-8") as f: self.all = json.load(f)
        self.used, self.missing, self.quiet, self.part = set(), [], set(), ""

    def say(self, key):
        """None where the text stays. An entry "win:Training" goes before "Training" in win.part.js."""
        for k in (self.part + ":" + key, key):
            if k in self.all: self.used.add(k); return self.all[k]
        if CODE.fullmatch(key): self.quiet.add(key)
        elif key not in self.missing: self.missing.append(key)
        return None

    def java(self, text):
        new = self.say(text.strip()); return text if new in (None, "=") else text[:len(text) - len(text.lstrip())] + new + text[len(text.rstrip()):]

    def done(self):
        if self.missing: sys.exit("The English is missing in lang/en.json for:\n  " + "\n  ".join(self.missing))

class Reader:
    """Goes through JavaScript and hands every text to say(german), which returns the other one."""
    def __init__(self, src, say): self.s, self.say, self.off = src, say, False

    def code(self, i, inner=False):
        s, out, depth, prev, n = self.s, [], 0, "", len(self.s)
        while i < n:
            c = s[i]
            if c.isspace(): out.append(c); i += 1; continue
            if s.startswith("//", i):
                j = s.find("\n", i); j = n if j < 0 else j; line = s[i:j]
                if line.startswith("//<de"): self.off = True
                if line.startswith("//de>"): self.off = False
                out.append(line); i = j; continue
            if s.startswith("/*", i): j = s.index("*/", i) + 2; out.append(s[i:j]); i = j; continue
            if c in "'\"":
                j = i + 1
                while s[j] != c: j += 2 if s[j] == "\\" else 1
                out.append(c + self.words(s[i + 1:j], c) + c); i = j + 1; prev = "x"; continue
            if c == "`": t, i = self.template(i + 1); out.append(t); prev = "x"; continue
            if c == "/" and (prev == "" or prev in "(,=:[!&|?{};+-*%<>~^" or prev in WORDS):
                j, box = i + 1, False
                while s[j] != "/" or box:
                    if s[j] == "\\": j += 1
                    elif s[j] == "[": box = True
                    elif s[j] == "]": box = False
                    j += 1
                out.append(s[i:j + 1]); i = j + 1; prev = "x"; continue
            if c.isalnum() or c in "_$":
                j = i
                while j < n and (s[j].isalnum() or s[j] in "_$"): j += 1
                prev = s[i:j]; out.append(prev); prev = prev if prev in WORDS else "x"; i = j; continue
            if c == "{": depth += 1
            if c == "}":
                if inner and not depth: return "".join(out), i
                depth -= 1
            out.append(c); prev = c; i += 1
        return "".join(out), i

    def template(self, i):
        s, text, inside = self.s, "", []
        while s[i] != "`":
            if s[i] == "\\": text += s[i:i + 2]; i += 2
            elif s.startswith("${", i): t, i = self.code(i + 2, True); text += chr(MARK + len(inside)); inside.append("${" + t + "}"); i += 1
            else: text += s[i]; i += 1
        text = self.words(text, "`")
        return "`" + re.sub(f"[{chr(MARK)}-{chr(MARK + 2000)}]", lambda m: inside[ord(m[0]) - MARK], text) + "`", i + 1

    def words(self, text, quote):
        if self.off: return text
        def one(t):
            body = t.strip()
            if not re.search(r"[^\W\d_]", re.sub(f"[{chr(MARK)}-{chr(MARK + 2000)}]", "", body)): return t
            marks = re.findall(f"[{chr(MARK)}-{chr(MARK + 2000)}]", body); key = body
            for n, m in enumerate(marks): key = key.replace(m, "{%d}" % n)
            new = self.say(key)
            if new is None or new == "=": return t
            new = re.sub(r"\{(\d+)\}", lambda m: marks[int(m[1])], new)
            new = re.sub(r"(?<!\\)" + re.escape(quote), lambda m: "\\" + quote, new)
            lead = t[:len(t) - len(t.lstrip())]; tail = t[len(t.rstrip()):]
            return (lead + new + tail) if new else (lead or tail)
        kept = []
        def hide(m): kept.append(m[1] + one(m[2])); return "\0%d\0" % (len(kept) - 1)
        text = ATTR.sub(hide, text); out, at = [], 0
        for m in TAG.finditer(text): out += [one(text[at:m.start()]), m[0]]; at = m.end()
        out.append(one(text[at:])); text = "".join(out)
        return re.sub("\0(\\d+)\0", lambda m: kept[int(m[1])], text)

def javascript(src, say): return Reader(src, say).code(0)[0]
JAVA = re.compile(r'Lang\.t\("((?:[^"\\]|\\.)*)"\)')

def every(en):
    """Goes through all sources, as make.py does. Used for the check here and by the tests."""
    text = lambda *f: open(os.path.join(HERE, *f), encoding="utf-8").read()
    for f in sorted(os.listdir(HERE)):
        if f.endswith(".part.js"): en.part = f[:-8]; javascript(text(f), en.say)
    whole = text("page.html"); en.part = "page"; javascript(whole[whole.index("<script>") + 8:whole.rindex("</script>")], en.say); en.part = ""
    for top in ("src", "uhr"):
        for d, _, fs in os.walk(os.path.join(HERE, top)):
            for f in fs:
                en.part = "java"
                if f.endswith(".java"): [en.java(w) for w in JAVA.findall(text(os.path.relpath(os.path.join(d, f), HERE)))]
    return en

if __name__ == "__main__":
    en = every(English())
    print("\n".join("Missing: " + m for m in en.missing) or "Everything is translated.")
    for k in en.all:
        if k not in en.used: print("No longer needed:", k)
    if sys.argv[1:] == ["all"]: print("Unchanged, because it looks like code:", " | ".join(k for k in sorted(en.quiet) if not re.match(r"M[\d.]+ ", k)))
    sys.exit(1 if en.missing else 0)
