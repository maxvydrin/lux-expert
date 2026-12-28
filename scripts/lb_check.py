"""Spelling, n-rule, gender, endings and verb forms from LOD (Zenter fir d'Lëtzebuerger Sprooch, CC0). Built by build_skill.py, do not edit here."""
import glob
import gzip
import json
import os
import pickle
import re
import sys
import zipfile
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOWELS = "aeiouäéëêèöüàâîïôûœæ"
OPTIONAL_NEXT = {"si", "se", "säin", "säi", "seng", "sech", "sou", "senger", "sengem", "senge", "sengen", "s"}          # 6.2.1
IPA_KEEP = re.compile(r"^[ˈˌ]*(?:[aeiouyɑæɐəɛɜɪʊʌɔœøɒ]|ts|d|t|h|n)")
VERB_OK_LAST = {"ass", "sinn", "hunn", "huet"}


DD = []


def shorten(w):
    """Form without the mobile n: hunn → hu, kommen → komme, Medien → Medië is given by LOD (nRuleForm)."""
    return re.sub(r"n{1,2}$", "", w)


_IX = None


def _dec(x):
    if isinstance(x, dict):
        return set(x["\u0000set"]) if "\u0000set" in x else {k: _dec(v) for k, v in x.items()}
    return x


def index():
    global _IX
    if _IX is None:
        _IX = _dec(json.load(gzip.open(os.path.join(ROOT, "data", "lod_index.json.gz"), "rt", encoding="utf-8")))
        for k in DD:
            _IX[k] = defaultdict(set, _IX[k])
    return _IX


def allow():
    p = os.path.join(ROOT, "data", "allow.json")
    d = json.load(open(p, encoding="utf-8")) if os.path.exists(p) else {}
    return d.get("words", {}), d.get("phrases", {})


# ---------- the rules ----------
def known(w, ix):
    """Is w a correct written form (any position)?"""
    F = ix["forms"]
    for x in {w, w[0].lower() + w[1:]} if w[0].isupper() else {w}:
        if x in F or x in ix["short"]:
            return True
    if w.isupper() and len(w) > 1 and w in ix["lemmas"]:
        return True
    m = re.fullmatch(r"(\w{3,}?)(es|s)", w)
    if m and w[0].isupper() and any(x in ix["adj"] or x in ix["lemmas"] and "ADJ" in ix["pos"].get(x, ()) for x in (m[1].lower(), m[1].lower() + "t")):
        return True
    m = re.fullmatch(r"(\w{2,})ze(\w{4,})", w)
    if m and any(x in ix["inf"] or any(y in ix["inf"] for y in ix["short"].get(x, ())) for x in (m[1] + m[2], shorten(m[1]) + m[2], m[1] + "n" + m[2])):
        return True
    m = re.fullmatch(r"(\w+?t)(?:en|e|er|em)", w)                # participle used as an adjective: organiséierten, gebrauchte
    if m and m[1].lower() in ix["part"]:
        return True
    if re.fullmatch(r"\w+(?:honnert|dausend)", w) and re.sub(r"(honnert|dausend)$", "", w) in ix["forms"]:
        return True
    return compound(w, ix) or w in ix["examples"] or (w[0].isupper() and w[0].lower() + w[1:] in ix["examples"])


def near_lemma(w, ix):
    """A LOD noun that differs from w by one letter: then w is a typo of it, not a compound of its own (Mammesproch / Mammesprooch)."""
    L = ix["lemmas"] | ix["plural"]
    cut = [w[:i] + w[i + 1:] for i in range(len(w))]
    ins = [w[:i] + c + w[i:] for i in range(1, len(w) + 1) for c in "abcdefghiklmnoprstuvwzäéëöü"]
    return next((x for x in cut + ins if x in L and shorten(x) != w and shorten(w) != x and x != w + "s" and w != x + "s"), None)


def compound(w, ix):
    """Regular compound: known first part (with linking s/n rule) + known noun, or known verb stem + noun."""
    if len(w) < 8 or near_lemma(w, ix):
        return False
    F, S = ix["forms"], ix["short"]
    for i in range(4, len(w) - 3):
        a, b = w[:i], w[i:]
        tail = b[0].upper() + b[1:]
        if not (tail in ix["pos"] and "SUBST" in ix["pos"][tail] or tail in S and any("SUBST" in ix["pos"].get(x, ()) for x in S[tail])):
            continue
        for h in {a, a[:-1] if a.endswith("s") else a}:
            H = h[0].upper() + h[1:]
            if len(h) > 3 and any(x in F or x in S for x in (h, H, h.lower())):
                return True
    return False


def number_keeps(d):
    n = int(d)
    if n >= 1000:                                              # 2018 zweedausend…, 1990 dausend…/nonzénghonnert…
        return number_keeps(str(n // 1000)) if n >= 2000 else True
    if n >= 100:
        return n < 200 or str(n)[0] in "2389"
    if n >= 20:
        return n % 10 in (1, 2, 3, 8, 9) if n % 10 else n in (20, 30, 80, 90)
    return n in (0, 1, 2, 3, 8, 9, 10, 11, 12, 13, 18, 19)


def next_keeps(w, ix):
    """True: n stays before w; False: n goes; None: either."""
    w = re.sub(r"^[dDsStTzZ]['’](?=\w)", lambda m: m.group(0)[0], w)
    if re.match(r"\d", w):
        return number_keeps(re.match(r"\d+", w)[0])
    if w.lower() in OPTIONAL_NEXT:
        return None
    if w in ("James", "John", "Jeans", "Job", "Jogging"):      # English j is spoken dj (6.1.1)
        return True
    if len(w) > 1 and w.isupper() and not re.search(r"[AEIOUÄÉ]", w[1:]):
        return w[0] in "AEIOUFLMNRSXDTZH"
    for x in (w, w[0].lower() + w[1:], w[0].upper() + w[1:]):
        if x in ix["ipa"] and w[0].lower() in "jgcyou":
            return bool(IPA_KEEP.match(ix["ipa"][x]))
    return w[0].lower() in VOWELS + "dhntz"


TOK = re.compile(r"[dDsStTzZ]['’](?=\w)[^\W_]+(?:-[^\W_]+)*|[^\W_]+(?:[-'’][^\W_]+)*|\S")
isword = lambda t: bool(re.match(r"\w", t))
bare = lambda t: re.sub(r"^[dDsStTzZ]['’]", "", t)


def check(text, ix=None, al=None):
    """[(rule, phrase, explanation)] for one text."""
    ix = ix or index()
    words_ok, phrases_ok = al or allow()
    out = []

    def add(rule, phrase, why):
        if f"{rule}: {phrase}" not in phrases_ok:
            out.append((rule, phrase, why))

    toks = TOK.findall(text.replace("‘", "’").replace("`", "’"))
    start = True
    for i, t in enumerate(toks):
        if not isword(t):
            start = t in ".?!:/=≠" or (start and t in "„“\"(")
            continue
        w = bare(t)
        for part in w.split("-"):
            if re.match(r"\d", part) or len(part) < 2 or part in words_ok or any(part.startswith(p[:-1]) for p in words_ok if p.endswith("*")):
                continue
            if not known(part, ix):
                add("spelling", part, "not in LOD")
            elif part.islower() and not re.fullmatch(r"\w{2,}ze\w{4,}", part) and part not in ix["forms"] and part not in ix["short"] and part not in ix["examples"] and part.capitalize() in ix["forms"] \
                    and not (len(part) > 7 and compound(part, ix)):
                add("capital", part, "LOD has it only with a capital letter")
        nxt = toks[i + 1] if i + 1 < len(toks) else "."
        last = w.split("-")[-1]
        if last not in words_ok and w not in words_ok:
            nrule(t, last, nxt, ix, add, start)
        start = False
    slash = "/" in text
    for clause in re.split(r"[.?!;:/≠=]", text):
        grammar(TOK.findall(clause) + (["/"] if slash else []), ix, add)
    return out


def nrule(t, w, nxt, ix, add, start):
    cand = {w} | ({w[0].lower() + w[1:]} if start and "SUBST" not in ix["pos"].get(w, ()) else set())
    sticks = not isword(nxt)
    if w == "A" and not start:                                 # the noun A (eye)
        return
    if any(c in ix["drop"] for c in cand):
        if not sticks and next_keeps(nxt, ix) is False:
            add("n-drop", f"{t} {nxt}", "final n goes before this sound (Orthografie 6.1.1)")
        return
    if w.lower().endswith("n") or any(c in ix["opt"] for c in cand):
        return
    full = set().union(*[ix["short"].get(c, set()) for c in cand])
    own = any(c in ix["forms"] for c in cand) and w.lower() not in ("e", "a", "de", "kee", "vu", "mäi", "däi", "säi", "eegen")
    if not start and w in ("hu", "gi", "sti", "gesi", "wëlle", "kënne", "musse", "solle", "däerfe"):
        own = False                                            # also an imperative, but not in the middle of a sentence
    if w == "de" and isword(nxt) and not (nxt[0].isupper() or nxt in ix["adj"]):
        return                                                 # weak form of "du": "wann s de alles hues"
    if not full or own or full <= ix["opt"] and not sticks and next_keeps(nxt, ix) is not True:
        return
    if sticks and nxt in "/()":
        return
    if sticks:
        add("n-keep", f"{t}{nxt}", "the n stays before punctuation (Orthografie 6.1.2.4)")
    elif next_keeps(nxt, ix) is True:
        add("n-keep", f"{t} {nxt}", "the n stays before a vowel and d, h, n, t, z (Orthografie 6.1.1)")


DET = {  # determiner (short or full) → (genders it allows in the singular, adjective case)
    "en": ("MN", "nom"), "e": ("MN", "nom"), "keen": ("MN", "nom"), "kee": ("MN", "nom"), "mäin": ("MN", "nom"), "mäi": ("MN", "nom"),
    "säin": ("MN", "nom"), "säi": ("MN", "nom"), "däin": ("MN", "nom"), "däi": ("MN", "nom"),
    "eng": ("F", "nom"), "keng": ("F", "nom"),
    "engem": ("MN", "dat"), "dësem": ("MN", "dat"), "mengem": ("MN", "dat"), "sengem": ("MN", "dat"), "hirem": ("MN", "dat"), "dem": ("MN", "dat"),
    "enger": ("F", "dat"), "dëser": ("F", "dat"), "menger": ("F", "dat"), "senger": ("F", "dat"), "hirer": ("F", "dat"),
    "am": ("MN", "dat"), "um": ("MN", "dat"), "vum": ("MN", "dat"), "beim": ("MN", "dat"), "zum": ("MN", "dat"), "mam": ("MN", "dat"), "virum": ("MN", "dat"),
}
SEX = {"M": "masc", "F": "femi", "N": "neut"}


def full_forms(w, ix):
    return {w} | ix["short"].get(w, set())


def verb_ends(w):
    """The word and what is left of it without a separable prefix: drastécht → stécht."""
    return [w] + [w[k:] for k in range(2, len(w) - 3)]


def grammar(toks, ix, add):
    ws = [t for t in toks if isword(t) or t == ","]
    lw = [w.lower() for w in ws]
    for i, d in enumerate(lw):
        if d in DET and i + 1 < len(ws) and lw[i + 1] not in ("puer", "aacht", "Auer") and not (d == "um" and any(x == "auer" for x in lw[i + 1:i + 4])):
            allowed, case = DET[d]
            j, adjs = i + 1, []
            while j < len(ws) and ws[j].islower() and any(f in ix["adj"] for f in full_forms(ws[j], ix)):
                adjs.append(ws[j])
                j += 1
            if j < len(ws) and ws[j][0].isupper() and j - i <= 3 and lw[i + 1] not in DET and ws[j].lower() not in ix["inf"]:
                n, nxt = ws[j], ws[j + 1] if j + 1 < len(ws) else ""
                if d == "am" and re.search(r"sten?$", lw[i + 1]):                                        # "am léifsten eng Schmier"
                    continue
                if n.endswith("er") and nxt[:1].isupper() and any("SUBST" in ix["pos"].get(f, ()) for f in full_forms(nxt, ix)):   # "eng Schwäizer Auer"
                    continue
                cand = {f for f in full_forms(n, ix) if f in ix["gender"]}
                gs = set().union(*[ix["gender"][f] for f in cand]) if cand else set()
                plural_only = n in ix["plural"] and not cand
                if d == "eng" and n in ix["plural"] and lw[max(0, i - 1)] in ("fir", "wéi"):             # "wéi eng Fësch", "wat fir eng Schong"
                    continue
                if d in ("e", "en") and i and lw[i - 1] in ("well", "datt", "wann", "wa", "ob", "wéi", "wou"):   # "well e Suen huet": e = hien
                    continue
                if plural_only and d in ("eng", "e", "en") and lw[max(0, i - 1)] not in ("fir", "wéi"):   # "Wat fir eng Bicher" is right
                    add("article", " ".join(ws[i:j + 1]), "plural after a singular article")
                if gs and "?" not in gs:
                    if not gs & set(allowed) and not (d == "keng" and full_forms(n, ix) & ix["plural"]):
                        add("article", " ".join(ws[i:j + 1]), f"{n} is {'/'.join(sorted(gs))} in LOD")
                    elif n not in ix["plural"] or d not in ("keng",):
                        for ad in adjs[-1:]:                                   # words before it may be adverbs: "e ganz waarmen Empfang"
                            stem = re.sub(r"en?$", "", ad)
                            ok = "F" in gs and stem != ad and (stem.endswith("t") or stem in ix["part"])   # "eng beléiften Plaz", "eng zweete Kéier"
                            for f in full_forms(ad, ix):
                                for g in gs & set(allowed):
                                    if case in ix["adj"].get(f, {}).get(SEX[g], ()):
                                        ok = True
                            if not ok:
                                add("article", " ".join(ws[i:j + 1]), f"adjective ending of “{ad}” does not fit {n} ({'/'.join(sorted(gs))})")
        if i + 1 < len(ws) and ws[i + 1].islower():
            if d in ("mir", "dir", "mer") and any("p3" in ix["fin"].get(f, ()) for f in full_forms(ws[i + 1], ix)):
                continue                                         # dative: "mir gefält", "mir ass kal"
            if any(ix["pos"].get(f, set()) & {"ADV", "PRON", "ART", "PREP", "CONJ"} for f in full_forms(ws[i + 1], ix)):
                continue
            p = {"ech": "p1", "du": "p2", "hien": "p3", "hie": "p3", "hatt": "p3", "mir": "p4", "mer": "p4", "dir": "p5"}.get(d)
            if p and (i == 0 or lw[i - 1] in ("mä", "mee")):
                forms = [f for f in full_forms(ws[i + 1], ix) if f in ix["fin"]]
                if forms and not any(p in ix["fin"][f] for f in forms):
                    add("verb", f"{ws[i]} {ws[i + 1]}", "verb form does not fit the person (LOD table)")
    if "well" in lw and "/" not in toks:
        i = lw.index("well")
        end = next((k for k in range(i + 1, len(ws)) if ws[k] == ","), len(ws))
        cl = ws[i + 1:end]
        if cl and not any(f in ix["fin"] or f in ix["inf"] or f in ix["part"] for c in cl[-1:] for x in verb_ends(c) for f in full_forms(x, ix)):
            for k, c in enumerate(cl):     # "... well d'Beem gréng sinn an d'Leit ..." : a verb right before an/a/oder/fir closes the clause
                if any(f in ix["fin"] for f in full_forms(c, ix)) and k + 1 < len(cl) and cl[k + 1].lower() in ("an", "a", "oder", "fir", "wéi", "mä", "mee"):
                    break
            else:
                add("verb", " ".join(["well"] + cl), "after “well” the verb comes last")
    AUX_H = {"hunn", "hu", "hues", "huet", "hutt", "hat", "haten", "hate"}
    AUX_S = {"sinn", "si", "bass", "ass", "sidd", "war", "waren", "ware", "waars", "wars"}
    for k, w in enumerate(ws):
        aux = ix["part"].get(w)
        if aux and w.islower() and w not in ("gefruer", "geschwollen") and w not in ix["inf"] and w not in ix["fin"]:
            seg = lw[max([0] + [x + 1 for x in range(k) if lw[x] == ","]):next((x for x in range(k, len(lw)) if lw[x] == ","), len(lw))]
            h, s = bool(set(seg) & AUX_H), bool(set(seg) & AUX_S)
            if aux == {"sinn"} and h and not s:
                add("verb", " ".join(seg), f"“{w}” takes sinn in the past (LOD)")


# ---------- the texts of the app ----------
TYPOS = {"and": "an", "Dit": "Dir"}   # known to LOD only in another sense (Park-and-ride)
DET_G = {"dëse": "M", "dësen": "M", "dëst": "N", "de": "M", "den": "M", "en": "MN", "e": "MN", "keen": "MN", "kee": "MN", "mäin": "MN", "mäi": "MN", "eng": "F", "keng": "F", "meng": "F"}


def gender(n, ix):
    """(genders, is plural too) of a noun; a compound that LOD does not have takes them from its last part (INLL A1 p. 103)."""
    for i in [0] + list(range(4, len(n) - 3)):
        x = n[i:]; x = x[0].upper() + x[1:]
        if i and not compound(n, ix):
            break
        c = [f for f in full_forms(x, ix) if ix["gender"].get(f)]
        if c:
            return set("".join("".join(ix["gender"][f]) for f in c)), x in ix["plural"] or any(f in ix["plural"] for f in full_forms(x, ix))
    return set(), True


def extra(text, ix, al):
    """Added after the audit of 2026-12-28: words with another sense, and genders that check() does not see."""
    out = []
    for clause in re.split(r"[.?!;:/≠=]", text):
        ws = [t for t in TOK.findall(clause) if isword(t) or t == ","]
        for i, t in enumerate(ws):
            if t in TYPOS:
                out.append(("typo", t, f"write {TYPOS[t]}"))
            d = t.lower()
            if d not in DET_G or d in ("de", "den") and i or i + 1 >= len(ws):
                continue
            n = ws[i + 1]
            if not n[0].isupper() or i + 2 < len(ws) and ws[i + 2][0].isupper():
                continue
            g, pl = gender(n, ix)
            if g and "?" not in g and not g & set(DET_G[d]) and not (pl and (d in ("keng", "meng", "eng") or i and ws[i - 1].lower() in ("mat", "vun", "vu", "bei", "an", "a", "op", "no", "zu", "aus", "un", "u", "zanter", "zënter", "virun", "iwwer", "tëschent", "nieft", "niewent", "hannert", "ënnert"))):
                out.append(("gender", f"{t} {n}", f"{n} is {'/'.join(sorted(g))}"))
    return [f for f in out if f"{f[0]}: {f[1]}" not in al[1]]
