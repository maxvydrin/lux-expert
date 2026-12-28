"""How LOD uses the words of a text: for every verb + preposition and preposition + noun, the number of LOD examples with that pair.
A pair that LOD never has, although it has the word often, is a question to look into. It is not a mistake by itself."""
import collections, re
PREP = {p: p for p in "an op mat vun aus bei no zu fir duerch géint ouni ëm ronderëm iwwer ënner virun hannert niewent nieft tëschent zënter un laanscht".split()}
PREP.update({"a": "an", "am": "an", "um": "um", "vu": "vun", "vum": "vun", "mam": "mat", "beim": "bei", "zum": "zu", "zur": "zu", "iwwert": "iwwer", "ënnert": "ënner", "u": "un", "zanter": "zënter", "viru": "virun"})
TOK = re.compile(r"[dDsStTzZ][’'](?=\w)|\w+(?:-\w+)*|[.,;:!?]")
DET = set("de den dem der d’ d' en e eng engem enger mäin mäi meng mengem menger menge mengen däin däi deng dengem denger säin säi seng sengem senger senge sengen eis eisem eiser eise eisen är ärem ärer är hir hire hiren hirem hirer dëse dësen dës dëser dësem dëst all keng kee keen vill puer deem där deen déi dat jidderengem jiddwer jidder zwee zwou dräi véier".split())
AUX = {"hunn", "sinn", "ginn", "goen", "kënnen", "mussen", "wëllen", "sollen", "däerfen", "kommen", "maachen", "loossen", "doen", "stoen", "leien"}   # they stand with every preposition
V_ASK, N_ASK = set("un op fir mat vun iwwer ëm zu".split()), set("an um op bei zu un".split())      # the others are free: "nieft mengem Haus" needs no example

SAME = {"um": ("um", "un", "op"), "op": ("op", "um"), "un": ("un", "um")}      # um = op dem or un dem


class Use:
    """examples: list of sentences; verbs: {form: [infinitives]}; kinds(word): the parts of speech in LOD"""
    def __init__(self, examples, verbs, kinds):
        self.kinds = kinds; self.memo = {}
        self.verbs = {f: i for f, i in verbs.items() if f not in DET and f not in PREP}
        self.C = {"verb": collections.defaultdict(collections.Counter), "noun": collections.defaultdict(collections.Counter)}; self.T = {"verb": collections.Counter(), "noun": collections.Counter()}
        for t in examples:
            seen = set()
            for kind, x, p, _, _ in self.pairs(t): seen.add((kind, x, p))
            for kind, x in {(k, x) for k, x, _ in seen}: self.T[kind][x] += 1
            for kind, x, p in seen: self.C[kind][x][p] += 1

    def noun(self, w):
        if w not in self.memo: self.memo[w] = "SUBST" in self.kinds(w)
        return self.memo[w]

    def pairs(self, text):
        """(kind, word, preposition or None, words of the text, near: the preposition follows the verb closely)"""
        for clause in re.split(r"[.,;:!?]", text):
            ws = TOK.findall(clause); at = [i for i, w in enumerate(ws) if w.lower() in PREP and i + 1 < len(ws)]
            for i, w in enumerate(ws):
                f = w if w in self.verbs else w.lower() if i == 0 and w.lower() in self.verbs else None
                for inf in self.verbs.get(f, ()) if f else ():
                    if inf in AUX: continue
                    if not at: yield "verb", inf, None, w, False
                    nxt = next((j for j in at if j > i), None)
                    for j in at: yield "verb", inf, PREP[ws[j].lower()], " ".join(ws[i:j + 1]) if j > i else f"{w} … {ws[j]}", j == nxt and j - i <= 3 and all(x.islower() for x in ws[i + 1:j])
                if w[:1].isupper() and i and self.noun(w):
                    j = i - 1
                    while j >= 0 and i - j < 4 and ws[j].lower() not in PREP and ws[j].islower() and f is None and (ws[j] in DET or ws[j] not in self.verbs): j -= 1
                    p = PREP.get(ws[j].lower()) if j >= 0 else None
                    yield "noun", w, p, " ".join(ws[j if p else i:i + 1]).replace("’ ", "’").replace("' ", "'"), True

    def look(self, text):
        """[(ask, pair, words of the text, LOD examples with the pair, LOD examples of the word, what LOD has)]"""
        out, seen = [], set(); P = list(self.pairs(text))
        for kind, x, p, ph, near in P:
            if not p or not near or (kind, x, p) in seen: continue
            seen.add((kind, x, p)); c, t = self.C[kind][x], self.T[kind][x]; k = sum(c[q] for q in SAME.get(p, (p,))); other = sum(n for q, n in c.items() if q)
            if kind == "verb":
                inf = [i for i in {y for K, y, q, h, _ in P if K == "verb" and h == ph}]                       # one form of several verbs: ask only when none of them has it
                ask = p in V_ASK and t >= 6 and not any(self.C["verb"][i][q] for i in inf for q in SAME.get(p, (p,)))
            else:
                best = max((n for q, n in c.items() if q), default=0); ask = p in N_ASK and not k and other >= 8 and best >= other / 2
            has = ", ".join(f"{q or 'without'} {n}×" for q, n in c.most_common(5))
            out.append((ask, f"{x} + {p}" if kind == "verb" else f"{p} + {x}", ph, k, t, has))
        return out
