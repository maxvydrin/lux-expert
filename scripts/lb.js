// Luxembourgish rules on LOD facts: n-rule, gender, endings, verb forms (LOD, CC0; D'Lëtzebuerger Orthografie, chapter 6).
import { more } from "./lbrules.js";
const VOWELS = "aeiouäéëêèöüàâîïôûœæ", OPTIONAL_NEXT = new Set("si se säin säi seng sech sou senger sengem senge sengen s".split(" "));
const TOK = /[dDsStTzZ]['’](?=[\p{L}\p{N}_])[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*|[\p{L}\p{N}]+(?:[-'’][\p{L}\p{N}]+)*|[^\s]/gu;
const toksOf = s => s.replace(/[‘`]/g, "’").match(TOK) || [];
const isword = t => /^[\p{L}\p{N}_]/u.test(t), bare = t => t.replace(/^[dDsStTzZ]['’]/, "");
const low1 = w => w[0].toLowerCase() + w.slice(1), up1 = w => w[0].toUpperCase() + w.slice(1);
const islower = w => w === w.toLowerCase() && w !== w.toUpperCase(), isupper1 = w => w[0] !== w[0].toLowerCase();
const NONE = Object.freeze({});

export function bucket(w) { let h = 2166136261; for (const b of new TextEncoder().encode(w)) h = Math.imul(h ^ b, 16777619) >>> 0; return h % 8192; }
export class Lod {   // facts for the words of some texts, read from D1 and kept
  constructor(words = {}, phrases = []) { this.m = words; this.seen = new Set(); this.phrases = new Set(phrases); }
  get(w) { return Object.hasOwn(this.m, w) ? this.m[w] : NONE; }
  async load(db, ...texts) {
    const need = ws => [...new Set(ws.filter(Boolean).map(bucket))].filter(b => !this.seen.has(b));
    const read = async bs => { bs.forEach(b => this.seen.add(b)); const qs = []; for (let i = 0; i < bs.length; i += 90) { const part = bs.slice(i, i + 90); qs.push(db.prepare(`SELECT b, j FROM lod WHERE b IN (${part.map(() => "?").join()})`).bind(...part).all()); }
      for (const r of await Promise.all(qs)) for (const x of r.results) x.b < 0 ? this.phrases = new Set(JSON.parse(x.j)) : Object.assign(this.m, JSON.parse(x.j)); };
    const ws = texts.flatMap(toksOf).filter(isword).flatMap(t => [t, bare(t), bare(t).split("-").at(-1)]).flatMap(w => w ? [w, w.toLowerCase(), low1(w), up1(w)] : []);
    await read([...(this.seen.has(-1) ? [] : [-1]), ...need(ws)]);
    const parts = ws.flatMap(w => [...(/^ge.{4,}/.test(w) ? [w.slice(2)] : []), ...(/en?$/.test(w) ? [w.replace(/en?$/, "")] : [])]);   // gekaaft → kaaft, beléiften → beléift
    const last = texts.flatMap(t => t.match(/\p{L}{6,}(?=\s*(?:[.,?!;:]|$))/gu) || []).flatMap(verbEnds);
    await read(need([...ws.flatMap(w => this.get(w).s || []), ...parts, ...last]));
    return this;
  }
}

function numberKeeps(d) {
  const n = parseInt(d, 10), s = String(n);
  if (n >= 1000) return n >= 2000 ? numberKeeps(Math.floor(n / 1000)) : true;
  if (n >= 100) return n < 200 || "2389".includes(s[0]);
  if (n >= 20) return n % 10 ? [1, 2, 3, 8, 9].includes(n % 10) : [20, 30, 80, 90].includes(n);
  return [0, 1, 2, 3, 8, 9, 10, 11, 12, 13, 18, 19].includes(n);
}
function nextKeeps(w, ix) {   // true: the n stays before w; false: it goes; null: either
  w = w.replace(/^[dDsStTzZ]['’](?=[\p{L}\p{N}_])/u, m => m[0]);
  const d = /^\d+/.exec(w); if (d) return numberKeeps(d[0]);
  if (OPTIONAL_NEXT.has(w.toLowerCase())) return null;
  if (["James", "John", "Jeans", "Job", "Jogging"].includes(w)) return true;
  if (w.length > 1 && w === w.toUpperCase() && w !== w.toLowerCase() && !/[AEIOUÄÉ]/.test(w.slice(1))) return "AEIOUFLMNRSXDTZH".includes(w[0]);
  if ("jgcyou".includes(w[0].toLowerCase())) for (const x of [w, low1(w), up1(w)]) { const k = ix.get(x).k; if (k !== undefined) return !!k; }
  return (VOWELS + "dhntz").includes(w[0].toLowerCase());
}
const OWN_NOT = new Set("e a de kee vu mäi däi säi eegen".split(" ")), IMPERATIVE = new Set("hu gi sti gesi wëlle kënne musse solle däerfe".split(" "));
function nrule(t, w, nxt, ix, add, start) {
  const cand = [...new Set([w, ...(start && !ix.get(w).t ? [low1(w)] : [])])], sticks = !isword(nxt), nk = () => nextKeeps(nxt, ix);
  if (w === "A" && !start) return;
  if (cand.some(c => ix.get(c).d)) { if (!sticks && nk() === false) add("n-drop", `${t} ${nxt}`); return; }
  if (w.toLowerCase().endsWith("n") || cand.some(c => ix.get(c).o)) return;
  const full = [...new Set(cand.flatMap(c => ix.get(c).s || []))];
  let own = cand.some(c => ix.get(c).w) && !OWN_NOT.has(w.toLowerCase());
  if (!start && IMPERATIVE.has(w)) own = false;
  if (w === "de" && isword(nxt) && !(isupper1(nxt) || ix.get(nxt).a)) return;
  if (!full.length || own || full.every(f => ix.get(f).o) && !sticks && nk() !== true) return;
  if (sticks) { if (!"/()".includes(nxt)) add("n-keep", t + nxt, full); } else if (nk() === true) add("n-keep", `${t} ${nxt}`, full);
}
const DET = {};
for (const [g, c, ws] of [["MN", "nom", "en e keen kee mäin mäi säin säi däin däi"], ["F", "nom", "eng keng"], ["MN", "dat", "engem dësem mengem sengem hirem dem am um vum beim zum mam virum"], ["F", "dat", "enger dëser menger senger hirer"]]) for (const w of ws.split(" ")) DET[w] = [g, c];
const BOTH = new Set("gefruer geschwollen".split(" "));   // hunn is right too: "et huet gefruer"
const PERSON = { ech: "1", du: "2", hien: "3", hie: "3", hatt: "3", mir: "4", mer: "4", dir: "5" };
const AUX_H = new Set("hunn hu hues huet hutt hat haten hate".split(" ")), AUX_S = new Set("sinn si bass ass sidd war waren ware waars wars".split(" "));
const verbEnds = w => [w, ...Array.from({ length: Math.max(0, w.length - 5) }, (_, k) => w.slice(k + 2))];   // drastécht → stécht
function grammar(toks, ix, add) {
  const ws = toks.filter(t => isword(t) || t === ","), lw = ws.map(w => w.toLowerCase()), full = w => [w, ...(ix.get(w).s || [])], some = (w, k) => full(w).some(f => ix.get(f)[k]);
  lw.forEach((d, i) => {
    if (Object.hasOwn(DET, d) && i + 1 < ws.length && !["puer", "aacht"].includes(lw[i + 1]) && !(d === "um" && lw.slice(i + 1, i + 4).includes("auer"))) {
      const [allowed, cas] = DET[d], adjs = []; let j = i + 1;
      while (j < ws.length && islower(ws[j]) && some(ws[j], "a")) adjs.push(ws[j++]);
      if (j < ws.length && isupper1(ws[j]) && j - i <= 3 && !Object.hasOwn(DET, lw[i + 1]) && !ix.get(lw[j]).i) {
        const n = ws[j], cand = full(n).filter(f => ix.get(f).g !== undefined), gs = new Set(cand.flatMap(f => [...ix.get(f).g])), ph = ws.slice(i, j + 1).join(" "), fit = [...gs].filter(g => allowed.includes(g));
        const before = lw[Math.max(0, i - 1)], next = ws[j + 1] || "";
        if (d === "am" && /sten?$/.test(lw[i + 1])) return;   // "am léifsten eng Schmier"
        if (/er$/.test(n) && next && isupper1(next) && some(next, "t")) return;   // "eng Schwäizer Auer"
        if (d === "eng" && ix.get(n).p && ["fir", "wéi"].includes(before)) return;   // "wéi eng Fësch"
        if (["e", "en"].includes(d) && i && ["well", "datt", "wann", "wa", "ob", "wéi", "wou"].includes(before)) return;   // e = hien
        if (ix.get(n).p && !cand.length && ["eng", "e", "en"].includes(d) && !["fir", "wéi"].includes(lw[Math.max(0, i - 1)])) add("article", ph, "plural noun after a singular article");
        if (gs.size && !gs.has("?")) {
          if (!fit.length && !(d === "keng" && some(n, "p"))) add("article", ph, `${n} is ${[...gs].map(g => ({ M: "masculine", F: "feminine", N: "neuter" })[g]).join(" / ")}`);
          else if (!ix.get(n).p || d !== "keng") for (const ad of adjs.slice(-1)) if (!(gs.has("F") && /en?$/.test(ad) && (/ten?$/.test(ad) || ix.get(ad.replace(/en?$/, "")).r)) && !full(ad).some(f => fit.some(g => ((ix.get(f).a || {})[g.toLowerCase()] || []).includes(cas)))) add("article", ph, `the ending of the adjective "${ad}" does not fit ${n} (${[...gs].map(g => ({ M: "masculine", F: "feminine", N: "neuter" })[g]).join(" / ")})`);
        }
      }
    }
    if (i + 1 < ws.length && islower(ws[i + 1])) {
      const nf = full(ws[i + 1]);
      if (["mir", "dir", "mer"].includes(d) && nf.some(f => (ix.get(f).v || "").includes("3"))) return;
      if (some(ws[i + 1], "c")) return;
      const p = Object.hasOwn(PERSON, d) && PERSON[d];
      if (p && (i === 0 || ["mä", "mee"].includes(lw[i - 1]))) { const forms = nf.filter(f => ix.get(f).v); if (forms.length && !forms.some(f => ix.get(f).v.includes(p))) add("verb", `${ws[i]} ${ws[i + 1]}`, "the verb form does not fit the person"); }
    }
  });
  if (lw.includes("well") && !toks.includes("/")) {
    const i = lw.indexOf("well"); let end = ws.indexOf(",", i + 1); if (end < 0) end = ws.length;
    const cl = ws.slice(i + 1, end);
    if (cl.length && !verbEnds(cl.at(-1)).flatMap(full).some(f => ix.get(f).v || ix.get(f).i || ix.get(f).r) && !cl.some((c, k) => some(c, "v") && k + 1 < cl.length && ["an", "a", "oder", "fir", "wéi", "mä", "mee"].includes(cl[k + 1].toLowerCase()))) add("verb", ["well", ...cl].join(" "), "after well the verb comes last");
  }
  ws.forEach((w, k) => {
    const r = ix.get(w), aux = r.r;
    if (!aux || !islower(w) || r.i || r.v || BOTH.has(w)) return;
    const a = lw.lastIndexOf(",", k), b = lw.indexOf(",", k), seg = lw.slice(k ? a + 1 : 0, b < 0 ? undefined : b);
    if (aux.join() === "sinn" && seg.some(x => AUX_H.has(x)) && !seg.some(x => AUX_S.has(x))) add("verb", seg.join(" "), `"${w}" takes sinn in the past, not hunn`);
  });
}
export function check(text, ix) {   // [{rule, phrase, why, full}]
  const out = [], add = (rule, phrase, why) => { if (!ix.phrases.has(`${rule}: ${phrase}`)) out.push({ rule, phrase, why }); };
  const toks = toksOf(text); let start = true;
  toks.forEach((t, i) => {
    if (!isword(t)) { start = ".?!:/=≠".includes(t) || start && "„“\"(".includes(t); return; }
    const w = bare(t), last = w.split("-").at(-1);
    if (!ix.get(last).x && !ix.get(w).x) nrule(t, last, i + 1 < toks.length ? toks[i + 1] : ".", ix, add, start);
    start = false;
  });
  for (const clause of text.split(/[.?!;:/≠=]/)) grammar([...toksOf(clause), ...(text.includes("/") ? ["/"] : [])], ix, add);
  return out;
}
export const grammarOnly = (text, ix) => [...check(text, ix).filter(f => f.rule === "article" || f.rule === "verb" && !/ treff[st]$/.test(f.phrase)), ...more(text, ix).filter(f => !ix.phrases.has(`${f.rule}: ${f.phrase}`))];
export function genders(text, ix) {   // the nouns of a text with their gender, for the reviewer
  const out = {};
  for (const t of toksOf(text)) { const w = bare(t); if (!isword(t) || !w || !isupper1(w)) continue; for (const f of [w, ...(ix.get(w).s || [])]) { const g = ix.get(f).g; if (g && !g.includes("?")) { out[w] = [...g].map(x => ({ M: "masculine", F: "feminine", N: "neuter" })[x]).join(" or "); break; } } }
  return out;
}
export function fixN(text, ix, phrase) {   // write the final n as the n-rule says; phrase: the last word stays, its next word is unknown
  for (let k = 0; k < 40; k++) {
    const f = check(text, ix).find(f => f.rule === "n-drop" || f.rule === "n-keep" && f.why && f.why.length === 1 && (!phrase || isword(f.phrase.at(-1))));
    if (!f) break;
    const w = toksOf(f.phrase)[0], b = f.rule === "n-drop" ? w.replace(/n{1,2}$/, "") : w.slice(0, w.length - bare(w).length) + (/^[A-ZÄÉË]/.test(bare(w)) ? up1(f.why[0]) : f.why[0]);
    const at = text.replace(/[‘`]/g, "’").indexOf(f.phrase); if (at < 0 || b === w) break;
    text = text.slice(0, at) + b + text.slice(at + w.length);
  }
  return text;
}
