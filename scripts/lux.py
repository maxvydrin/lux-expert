#!/usr/bin/env python3
"""Luxembourgish expert: checks, facts and proof. No model, no network. Needs python3 and node (18 or newer).
  lux.py check "text" ["text" ...] | --file f.txt     spelling, n-rule, gender, endings, verb forms, cases, word order, and every phrase against the LOD examples; one line of the file = one text
  lux.py lod "text"                                   every verb + preposition and preposition + noun of the text, counted in LOD, with an example
  lux.py word Wuert [...]                             what LOD knows: gender, plural, kind of word, where it occurs
  lux.py proof "author's wording" "my wording"        counts both in the LOD examples and in your own books
  lux.py find "regex"                                 lines of LOD examples and of your own books, with the page
  lux.py add-book A2 book.pdf                         optional: use your own textbook as a source; its text stays in ~/.cache/lux-expert-books
  lux.py selftest"""
import glob, gzip, json, os, re, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); DATA = os.path.join(HERE, "..", "data"); BOOKS = os.path.expanduser("~/.cache/lux-expert-books")
sys.path.insert(0, HERE); sys.dont_write_bytecode = True
import lb_check as c, lod_use

norm = lambda s: " ".join(s.split()).replace("'", "’")


def findings(texts):
    ix, al = c.index(), c.allow()
    r = subprocess.run(["node", os.path.join(HERE, "rules.mjs")], input=json.dumps(texts), capture_output=True, text=True)
    if r.returncode: sys.exit("the grammar rules did not run (is node installed?), the result would be incomplete:\n" + r.stderr[-600:])
    for t, more in zip(texts, json.loads(r.stdout)):
        out = {}
        for rule, phrase, why in c.check(t, ix, al) + c.extra(t, ix, al) + more:
            if rule == "verb" and re.search(r" treff[st]$", phrase): continue   # INLL B1 has it, LOD has trëfft only: both are fine
            if why == "not in LOD" and phrase[:1].isupper(): why = "not in LOD: a name, or a typo"
            out.setdefault((rule, phrase.replace("'", "’")), why)
        yield t, [(*k, v) for k, v in out.items()]


_USE = None
def use():
    global _USE
    if not _USE:
        gz = lambda f: json.load(gzip.open(os.path.join(DATA, f), "rt", encoding="utf-8")); ix = c.index()
        _USE = lod_use.Use(gz("lod_examples.json.gz"), gz("verb_forms.json.gz"), lambda w: {p for f in c.full_forms(w, ix) for p in ix["pos"].get(f, ())})
    return _USE


def questions(t):
    return [("ask LOD", ph, f"LOD has no example of “{pair}” ({n} examples of the word: {has})") for ask, pair, ph, _, n, has in use().look(t) if ask]


def lod(t):
    L = list(lines())
    for ask, pair, ph, k, n, has in use().look(t):
        print(f"{'ASK' if ask else 'ok ' if k else '?  '} {pair} | in the text: {ph} | {k} of {n} LOD examples | LOD has: {has}")
        rx = re.compile(r"(?<![\w’])" + r"\s+".join(re.escape(x) for x in norm(ph).split()) + r"(?!\w)", re.I); e = next((l for w, l in L if w == "LOD" and rx.search(l)), None)
        if e: print("      e.g.", e)
    print("ok = LOD has it, ? = LOD has too little to say, ASK = LOD has the word often and never like this: find the reason before you report it.")


def check(texts):
    n = q = 0
    for t, out in findings(texts):
        ask = questions(t); n += len(out); q += len(ask); print(("FOUND " if out else "ASK   " if ask else "clean ") + t)
        for f in out + ask: print("  " + " | ".join(f))
    print(f"{len(texts)} texts, {n} findings, {q} questions from LOD (not mistakes yet: prove or drop them). Clean = the program found nothing; it does not prove that the text is right.")


def lines():
    """(source, line): LOD examples first, then the reader's own books."""
    for t in json.load(gzip.open(os.path.join(DATA, "lod_examples.json.gz"), "rt", encoding="utf-8")): yield "LOD", norm(t)
    for f in sorted(glob.glob(BOOKS + "/*.txt")):
        for i, p in enumerate(open(f, encoding="utf-8").read().split("\f"), 1):
            for l in p.split("\n"):
                if l.strip(): yield f"{os.path.basename(f)[:-4]} pdf page {i}", norm(l)


def hits(s, flags=0):
    rx = re.compile(r"(?<![\w’])" + re.escape(norm(s)) + r"(?!\w)", flags); return [(w, l) for w, l in lines() if rx.search(l)]


def word(ws):
    ix = c.index()
    for w in ws:
        full = c.full_forms(w, ix); get = lambda k: sorted({x for f in full for x in ix[k].get(f, ())}); g = get("gender"); cg = c.gender(w, ix)[0] if w[0].isupper() and not g else set()
        n = {}
        for where, _ in hits(w): n[where.split(" pdf")[0]] = n.get(where.split(" pdf")[0], 0) + 1
        print(f"{w}: " + ("in LOD" if any(f in ix["forms"] for f in full) else "not in LOD, but a compound of known words" if c.compound(w, ix) else "not in LOD"),
              "gender " + ("/".join(g) if g else "/".join(sorted(cg)) + " (from the last part of the compound)" if cg else "-"), "a plural form" if any(f in ix["plural"] for f in full) else "not a plural form",
              "kind " + (", ".join(get("pos")) or "-"), "found " + (", ".join(f"{k} {v}×" for k, v in n.items()) or "nowhere"), sep=" | ")


def proof(a, b):
    n = []
    for name, s in (("author", a), ("mine", b)):
        h = hits(s, re.I); n.append(len(h)); print(f"{name}: {s}: {len(h)} times"); [print("   ", w, "|", l[:150]) for w, l in h[:4]]
    print("=>", "the author's wording exists: LEAVE IT, unless every example has another meaning (read them)" if n[0] else "only yours has examples: name the rule and its source before you propose it" if n[1] else "no example of either: find the rule, else leave the author's wording")


def add_book(name, pdf):
    os.makedirs(BOOKS, exist_ok=True); out = os.path.join(BOOKS, re.sub(r"\W", "_", name) + ".txt")
    subprocess.run(["pdftotext", "-layout", pdf, out], check=True, stderr=subprocess.DEVNULL); print("added:", out)


def selftest():
    T = json.load(open(os.path.join(DATA, "test_sentences.json"), encoding="utf-8"))
    miss = [t for t, o in findings(T["wrong"]) if not o]
    spoken = ("n-drop", "n-keep", "spelling")   # these sentences are speech written down: they test grammar, not spelling
    false = [(t, o) for t, o in findings(T["right"]) if any(f[0] not in spoken for f in o)]
    print(f"{len(T['wrong'])} wrong sentences, missed {len(miss)}; {len(T['right'])} right ones, flagged {len(false)}"); [print("  missed", t) for t in miss]; [print("  flagged", *f) for f in false]
    P = T["phrases"]; w = [t for t in P["ask"] if not questions(t)]; r = [t for t in P["fine"] if questions(t)]
    print(f"{len(P['ask'])} phrases LOD does not use, not noticed {len(w)}; {len(P['fine'])} it does use, asked about {len(r)}", *w, *r)
    sys.exit(bool(miss or false or w or r))


if __name__ == "__main__":
    a = sys.argv[1:]; n = len(a)
    if n >= 3 and a[:2] == ["check", "--file"]: check([l.strip() for l in open(a[2], encoding="utf-8") if l.strip()])
    elif n >= 2 and a[0] == "check" and a[1] != "--file": check(a[1:])
    elif n >= 2 and a[0] == "lod": lod(" ".join(a[1:]))
    elif n >= 2 and a[0] == "word": word(a[1:])
    elif n == 3 and a[0] == "proof": proof(a[1], a[2])
    elif n == 2 and a[0] == "find": rx = re.compile(a[1]); [print(w, "|", l[:170]) for w, l in [x for x in lines() if rx.search(x[1])][:60]]
    elif n == 3 and a[0] == "add-book": add_book(a[1], a[2])
    elif a == ["selftest"]: selftest()
    else: sys.exit(__doc__)
