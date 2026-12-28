// More grammar rules: gender, case after prepositions, word order, numbers. Facts from LOD; own wording, own examples; sources: references/rules.md.
// A rule must cause almost no false alarms on the LOD examples.
const S = s => new Set(s.split(" "));
const TOK = /[dDsStTzZ]['’](?=[\p{L}\p{N}_])|[\p{L}\p{N}]+(?:[-'’][\p{L}\p{N}]+)*|\S/gu;
const islower = w => w === w.toLowerCase() && w !== w.toUpperCase(), isup = w => !!w && w[0] !== w[0].toLowerCase();
const NOMACC = S("en e eng keng keen kee meng mäin mäi deng däin däi seng säin säi hir hiert eis eist är äert déi dat deen dee d'");
const DATIVE = S("engem enger kengem kenger mengem menger dengem denger sengem senger hirem hirer eisem eiser ärem ärer dem der deem där");
const P_DAT = S("mat vun vu aus nieft zënter zanter"), P_TWO = S("an a op bei niewent hannert virun tëschent ënnert iwwert un u"), P_ACC = S("fir duerch géint ouni ëm ronderëm");
const NUM = S("zwee zwou zwéin dräi véier fënnef sechs siwen aacht néng zéng eelef zwielef uechtzéng zwanzeg drësseg"), NUM_PREV = S("um op vir bis véierel hallwer géint");
const GEN = {}; for (const [g, ws] of [["F", "meng deng seng hir eis är menger denger senger hirer eiser ärer kenger"], ["MN", "dengem eisem ärem kengem"], ["N", "hiert eist äert"], ["M", "eisen eise hiren hire ären äre"]]) for (const w of ws.split(" ")) GEN[w] = g;
const PLURAL_TOO = S("meng deng seng hir eis är eisen eise hiren hire ären äre"), POSS = S("säi säin seng senger sengem hir hire hiren hiert hirer hirem");
const SUBJ = { ech: "1", du: "2", hien: "3", hie: "3", hatt: "3", mir: "4", mer: "4", si: "36", dir: "5" }, SUB = S("datt wann wa ob obwuel well nodeems ier bis soubal esoulaang"), WH = S("wéi wou dass wat deen déi dat deem där");
const MODAL = S("muss mussen musse musst kann kënnen kënne kënnt kanns soll sollen solle sollt solls däerf däerfen däerfe däerft däerfs wëll wëllen wëlle wëllt wëlls géif géifen géife géing géingen");
const HUNN = S("hunn hu hues huet hutt hat haten hate"), SINN = S("sinn si bass ass sidd war waren ware waars");
const OPEN = S("haut gëschter muer dann duerno normalerweis elo heiansdo moies owes mëttes nomëttes dacks meeschtens spéider fréier samschdes sonndes méindes freides virdrun natierlech leider");
const SEASON = S("Summer Wanter Fréijoer Hierscht Januar Februar Mäerz Abrëll Juni Juli August September Oktober November Dezember"), PART_OF_DAY = S("Weekend Owend Moien Nomëtteg"), DAY = S("Weekend Owend Moien Méindeg Dënschdeg Mëttwoch Donneschdeg Freideg Samschdeg Sonndeg");
const COUNTRY = S("Frankräich Däitschland Portugal Italien Spuenien Belsch Russland Ukrain Polen Griicheland Éisträich England Rumänien Brasilien Amerika Afrika Europa Kroatien Holland Albanien Serbien Bulgarien Ungarn Tschechien Irland Dänemark Schweden Norwegen Finnland China Indien Marokko Montenegro Kapverden Schottland");
const TOWN = S("Esch Déifferdeng Diddeleng Ettelbréck Dikrech Mamer Stroossen Hesper Bouneweg Paräis Bréissel Lissabon Metz Tréier Berlin London Moskau Madrid Roum Porto Gréiwemaacher Péiteng Miersch Beetebuerg Käerjeng Lëtzebuerg");
const PART = S("gaangen gaang gefuer geflunn komm ukomm geschafft gewunnt geléiert giess gedronk gemaach kaaft kaf gekacht gespillt gekuckt besicht gesinn geplënnert studéiert fonnt kritt kannt gelies geschwat gesicht geholl verkaaft"), MOVE = S("gaangen gaang gefuer geflunn komm ukomm geplënnert gesinn");
const PART_H = new Set([...PART].filter(x => !MOVE.has(x))), REFL = { ech: "mech", du: "dech", mir: "eis", mer: "eis", dir: "iech" }, SHORT = { mat: "mam", vun: "vum", vu: "vum", zu: "zum", bei: "beim", op: "um" };
const AFTER_PART = S("d' an a op bei zu mat mam am um en e eng vill meng de den"), OBJ = S("d' en e eng meng mäin mäi dësen de den"), MID = S("ech mir net och gär schonn"), REST = S("an a oder fir wéi mä mee bis ouni datt ob");
const ART_LAND = { Belsch: "der", Schwäiz: "der", Ukrain: "der", Tierkei: "der", Slowakei: "der", USA: "den" };   // countries that keep their article
const GOTO = S("Schoul Stad Kino Dokter Aarbecht Büro Supermarché Buttek Restaurant Maart Bäckerei Bäcker Coiffer Gemeng Post Bank Gare Schwämm Theater Musée Apdikt Bibliothéik Spillplaz Spidol Bësch Park");
const SUPER = { groussten: "gréissten", alsten: "eelsten", aalsten: "eelsten", jonksten: "jéngsten", gutsten: "beschten", villsten: "meeschten", kalsten: "keelsten", kaalsten: "keelsten", kuerzten: "kierzten", kuerzsten: "kierzten", laangsten: "längsten", waarmsten: "wäermsten", staarksten: "stäerksten", schwaachsten: "schwächsten", aarmsten: "äermsten", gärsten: "léifsten", haartsten: "häertsten", schaarfsten: "schäerfsten" };
const NAME = { M: "masculine", F: "feminine", N: "neuter" }, gname = g => [...g].map(x => NAME[x]).join(" or ");

export function more(text, ix) {   // [{rule, phrase, why}]
  const out = [], G = w => ix.get(w), full = w => [w, ...(G(w).s || [])], has = (w, k) => full(w).some(f => G(f)[k] !== undefined);
  const noun = w => { const f = full(w); return [new Set(f.flatMap(x => [...(G(x).g || "")])), !["Haus", "Mann"].includes(w) && f.some(x => G(x).p)]; };
  const isn = w => isup(w) && has(w, "t"), isadj = w => !!w && w !== "eng" && islower(w) && has(w, "a"), inf = w => islower(w) && has(w, "i"), part = w => islower(w) && has(w, "r");
  const pers = w => full(w).map(x => G(x).v || "").join(""), fin = w => !!w && islower(w) && !!pers(w), anyVerb = x => fin(x) || inf(x) || part(x);
  for (const cl of text.replace(/’/g, "'").split(/[.?!;:/()"„“–]| - /)) {
    const ws = (cl.match(TOK) || []).filter(t => /^[\p{L}\p{N}_,]/u.test(t)), lw = ws.map(w => w.toLowerCase()), n = ws.length, g = i => lw[i] || "", W = i => ws[i] || "x";
    const add = (rule, a, b, why) => out.push({ rule, phrase: ws.slice(Math.max(0, a), b).join(" ").replace(/' /g, "'").replace(/ ,/g, ","), why });
    const np = i => { let j = i + 1; while (j < n && j - i <= 3 && isadj(ws[j])) j++; return j < n && isn(ws[j]) && lw[j] !== "a" ? j : 0; };
    const ze = i => lw.slice(i).some(x => x === "ze" || x === "z'") || / [\p{L}]+ze[\p{L}]+/u.test(lw.slice(i).join(" "));
    for (let i = 0; i < n; i++) {
      const w = lw[i]; let j;
      if (Object.hasOwn(GEN, w) && (j = np(i))) {   // meng Papp, eisem Schwëster
        const [sg, pl] = noun(ws[j]), odd = g(j) === "bescheed" || g(j) === "wee" && ["eis", "menger", "denger", "senger", "eiser"].includes(w) || w === "eiser" && g(j) === "här"
          || w === "eis" && i && !(P_TWO.has(g(i - 1)) || P_DAT.has(g(i - 1)) || P_ACC.has(g(i - 1)) || [",", "ass", "sinn", "si", "mä", "mee"].includes(g(i - 1)));
        if (sg.size && !sg.has("?") && !isn(W(j + 1)) && !odd && ![...sg].some(x => GEN[w].includes(x)) && !(pl && PLURAL_TOO.has(w))) add("gender", i, j + 1, `${ws[j]} is ${gname(sg)}; "${ws[i]}" does not fit it`);
      }
      if ((w === "de" || w === "den") && i && !["s", "du"].includes(g(i - 1)) && !(w === "de" && (fin(ws[i - 1]) && pers(ws[i - 1]).includes("2") || SUB.has(g(i - 1)) || ["wat", "wéi", "wou"].includes(g(i - 1)) || g(i - 1).endsWith("s"))) && (j = np(i))) {   // an de Schoul
        const [sg, pl] = noun(ws[j]);
        if (sg.size && !sg.has("?") && !sg.has("M") && !pl && !isn(W(j + 1)) && !/(er|te|ten|en|nge|nne|ore)$/.test(ws[j])) add("gender", i - 1, j + 1, `${ws[j]} is ${gname(sg)}; "${ws[i]}" does not fit it`);
      }
      if (w === "der" && (P_TWO.has(g(i - 1)) || P_DAT.has(g(i - 1)) || ["no", "zu"].includes(g(i - 1))) && (j = np(i))) {   // an der Büro
        const [sg] = noun(ws[j]);
        if (sg.size && !sg.has("?") && !sg.has("F") && !isup(W(j + 1)) && !ws[j].endsWith("er") && !["Total", "Delta"].includes(ws[j])) add("gender", i - 1, j + 1, `${ws[j]} is ${gname(sg)}; "der" after a preposition is only feminine`);
      }
      if (P_DAT.has(w) && NOMACC.has(g(i + 1)) && !["puer", "bëssen", "bësse", "wéineg"].includes(g(i + 2)) && (!["zënter", "zanter"].includes(w) || ["en", "e", "eng"].includes(g(i + 1))) && (j = np(i + 1)) && !(g(i + 1) === "eis" && noun(ws[j])[1])) add("dative", i, j + 1, `after "${ws[i]}" comes the dative: mengem / menger / menge(n), engem / enger, dem / der / de(n)`);
      if (["mat", "vun", "vu", "aus", "nieft"].includes(w) && ["mech", "dech", "hien", "hie"].includes(g(i + 1))) add("dative", i, i + 2, `after "${ws[i]}" comes the dative: mir, dir, him`);
      if (P_ACC.has(w) && g(i - 1) !== "wat" && !ze(i)) {
        if (DATIVE.has(g(i + 1)) && lw.slice(i, i + 3).join(" ") !== "géint der owend" && !(w === "géint" && ["Moien", "Mëtteg"].includes(W(i + 2))) && (j = np(i + 1)) && !POSS.has(g(j + 1))) add("accusative", i, j + 1, `after "${ws[i]}" comes the basic form (mäi, meng, en, eng, de, d'), not the dative`);
        if (["mir", "dir", "him"].includes(g(i + 1))) add("accusative", i, i + 2, `after "${ws[i]}" comes mech, dech, hien, not mir, dir, him`);
      }
      if (Object.hasOwn(SHORT, w) && g(i + 1) === "dem" && (j = np(i + 1)) && !POSS.has(g(j + 1))) add("contraction", i, j + 1, `"${ws[i]} dem" becomes "${SHORT[w]}"`);
      if (["op", "an", "a", "zu", "im"].includes(w) && SEASON.has(W(i + 1)) && !(["an", "a"].includes(w) && i && (isup(ws[i - 1]) || isadj(ws[i - 1])))) add("preposition", i, i + 2, `with seasons and months: "am ${ws[i + 1]}"`);
      if (["zu", "no"].includes(w) && COUNTRY.has(W(i + 1))) add("preposition", i, i + 2, `with countries: "an" (or "a"), not "${w}"`);
      if (["an", "a", "am", "op"].includes(w) && TOWN.has(W(i + 1)) && lw.some(x => /^(ge)?wunn/.test(x)) && !(["an", "a"].includes(w) && i && isup(ws[i - 1]))) add("preposition", i, i + 2, `living in a town or in Luxembourg: "zu ${ws[i + 1]}"`);
      if (["wunnen", "wunne", "wunnt", "wunns"].includes(w)) {
        let k = i + 1; while (["ech", "mir", "hien", "si", "hatt", "net", "och", "nach", "elo", "gär", "zanter", "eleng"].includes(g(k))) k++;
        if (P_TWO.has(g(k)) && NOMACC.has(g(k + 1)) && g(k + 2) !== "puer" && (j = np(k + 1))) add("dative", k, j + 1, "where somebody lives is a place: dative (an enger Wunneng, an der Stad, an engem Haus)");
      }
      if (NUM.has(w) && i + 1 < n && g(i - 1) !== "allen" && !(i && (NUM.has(g(i - 1)) || NUM_PREV.has(g(i - 1))))) {
        j = i + 1; while (j < n && j - i < 3 && isadj(ws[j])) j++;
        if (j < n && isup(ws[j])) {
          const [sg, pl] = noun(ws[j]), q = new Set(full(ws[j]).flatMap(x => [...(G(x).q || "")]));
          if (sg.size && !sg.has("?") && !pl && !["Auer", "Prozent", "Mann"].includes(ws[j])) add("plural", i, j + 1, `after "${ws[i]}" the noun is in the plural`);
          if (w === "zwee" && q.size === 1 && q.has("F")) add("gender", i, j + 1, "with a feminine noun: zwou");
          if (w === "zwou" && q.size && !q.has("F")) add("gender", i, j + 1, "zwou is only for feminine nouns; here: zwee");
        }
      }
      if ((w === "ech" || w === "du") && i && fin(ws[i - 1]) && !has(ws[i - 1], "c") && !part(ws[i - 1]) && !inf(ws[i - 1]) && !pers(ws[i - 1]).includes(SUBJ[w]) && !lw.slice(0, i - 1).some(x => SUB.has(x) || WH.has(x))) add("verb", i - 1, i + 1, "the verb form does not fit the person");
      if (w === "ech" && i && i + 1 < n && fin(ws[i + 1]) && !has(ws[i + 1], "c") && !part(ws[i + 1]) && !inf(ws[i + 1]) && !isadj(ws[i + 1]) && !pers(ws[i + 1]).includes("1") && !fin(ws[i - 1])) add("verb", i, i + 2, "the verb form does not fit the person");
      if (Object.hasOwn(REFL, w) && !P_DAT.has(g(i - 1)) && !P_TWO.has(g(i - 1)) && g(i + 2) === "sech" && fin(ws[i + 1]) && pers(ws[i + 1]).includes(SUBJ[w]) && !(["mir", "mer", "dir"].includes(w) && pers(ws[i + 1]).includes("3"))) add("verb", i, i + 3, `with "${ws[i]}" it is "${REFL[w]}", not "sech"`);
      if (["méi", "besser", "léiwer", "manner", "anescht"].includes(w)) { const k = lw.indexOf("als", i); if (k > i && k < i + 4 && !lw.slice(i, k).includes(",")) add("comparison", i, k + 1, "a comparison uses wéi, not als"); }
      if (w === "méi" && g(i + 1) === "gär") add("comparison", i, i + 2, `"méi gär" is "léiwer"`);
      if (w === "méi" && g(i + 1) === "gutt" && !["net", "ni"].includes(g(i - 1)) && lw.slice(i).includes("wéi")) add("comparison", i, i + 2, `"méi gutt" is "besser"`);
      if (/^ge.{4,}/.test(w) && !Object.keys(G(w)).length && G(w.slice(2)).r) add("perfect", i, i + 1, `the participle is "${w.slice(2)}", without ge-`);
      const helper = i > 0 && (HUNN.has(g(i - 1)) || SINN.has(g(i - 1)) || i > 1 && (HUNN.has(g(i - 2)) || SINN.has(g(i - 2))) && MID.has(g(i - 1)));
      if (PART.has(w) && helper && i + 1 < n && AFTER_PART.has(g(i + 1)) && !lw.slice(0, i - 1).some(x => SUB.has(x)) && !ws.slice(i + 1).some(anyVerb)) add("order", i - 1, Math.min(n, i + 4), `"${ws[i]}" goes to the end of the sentence`);
      const seg = lw.slice(lw.lastIndexOf(",", i) + 1, i);
      if (PART_H.has(w) && !lw.some(x => ["ginn", "gi", "gewiescht"].includes(x)) && !seg.some(x => HUNN.has(x)) && seg.some((x, k) => x === "ech" && ["sinn", "si", "war"].includes(seg[k + 1]) || ["sinn", "si"].includes(x) && seg[k + 1] === "ech")) add("perfect", i - seg.length, i + 1, `"${ws[i]}" takes hunn in the past, not sinn`);
      if (w === "geplënnert" && seg.some(x => HUNN.has(x)) && !seg.some(x => SINN.has(x)) && seg.some((x, k) => ["op", "no", "an", "a", "heihin", "dohin"].includes(x) && (x.length > 3 || isup(ws[i - seg.length + k + 1])))) add("perfect", i - seg.length, i + 1, `moving to another place takes sinn in the past, not hunn`);
      const modal = i > 0 && MODAL.has(g(i - 1)) || i > 1 && MODAL.has(g(i - 2)) && [...MID, "si"].includes(g(i - 1));
      if (modal && inf(ws[i]) && i + 1 < n && !["hunn", "sinn"].includes(w) && (OBJ.has(g(i + 1)) || ["an", "op", "mat", "bei", "zu"].includes(g(i + 1)) && (NOMACC.has(g(i + 2)) || DATIVE.has(g(i + 2)) || ["de", "den"].includes(g(i + 2)))) && !ws.slice(i + 1).some(anyVerb) && !lw.slice(0, i - 1).some(x => SUB.has(x))) add("order", i - 1, Math.min(n, i + 4), `"${ws[i]}" goes to the end of the sentence`);
      if (SUB.has(w) && !["well", "bis"].includes(w) && Object.hasOwn(SUBJ, g(i + 1)) && i + 3 < n && fin(ws[i + 2]) && pers(ws[i + 2]).includes(SUBJ[g(i + 1)][0]) && !part(ws[i + 2])) {
        let e = ws.indexOf(",", i); if (e < 0) e = n; const c = ws.slice(i + 3, e);
        if (c.length && !REST.has(c[0].toLowerCase()) && !c.some(anyVerb)) add("order", i, e, `after "${ws[i]}" the verb comes last`);
      }
    }
    for (let i = 0; i < n; i++) {   // added after the A1 and B1 grammars, 2026-12-28
      const w = lw[i], end = j => j >= n || [",", "an", "a", "mä", "mee"].includes(lw[j]), stop = lw.indexOf(",", i) < 0 ? n : lw.indexOf(",", i); let j;
      if (["an", "a", "aus", "op", "no"].includes(w) && ART_LAND[W(i + 1)] && !(["an", "a"].includes(w) && i && isup(ws[i - 1]))) add("preposition", i, i + 2, `this country keeps its article: ${w === "aus" ? "aus" : "an"} ${ART_LAND[ws[i + 1]]} ${ws[i + 1]}`);
      if (w === "aus" && TOWN.has(W(i + 1))) add("preposition", i, i + 2, `from a town or from Luxembourg: "vun" (or "vu"), not "aus"`);
      if (w === "op" && COUNTRY.has(W(i + 1)) && lw.some(x => /^(ge)?(fuer|fléi|flunn|rees|plënner)/.test(x))) add("preposition", i, i + 2, `to a country: "an" (or "a"), not "op"`);
      if (["zu", "an", "a"].includes(w) && TOWN.has(W(i + 1)) && end(i + 2) && !(i && isup(ws[i - 1])) && lw.slice(Math.max(0, i - 3), i).some((x, k, a) => /^(fueren?|fiers|fléien?|reesen?)$/.test(x) && (a.includes("ech") || a.includes("mir") || a.includes("du")))) add("preposition", i, i + 2, `to a town or to Luxembourg: "op ${ws[i + 1]}"`);
      if (["mam", "mat"].includes(w) && W(i + 1) === "Fouss" && lw.some(x => ["ginn", "gi", "gees", "geet", "gaangen", "gaang"].includes(x)) && end(i + 2)) add("preposition", i, i + 2, `on foot: "zu Fouss"`);
      if (["op", "an", "a", "am"].includes(w) && (NUM.has(g(i + 1)) || g(i + 1) === "eng" || /^\d+$/.test(g(i + 1))) && W(i + 2) === "Auer" && !(i && (NUM.has(g(i - 1)) || /^\d+$/.test(g(i - 1)) || isup(ws[i - 1]) || ["auer", "bis"].includes(g(i - 1))))) add("preposition", i, i + 3, `with a clock time: "um ${ws[i + 1]} Auer"`);
      const goer = lw.slice(Math.max(0, i - 3), i), gone = goer.some((x, k) => ["ech", "mir"].includes(x) && [goer[k - 1], goer[k + 1]].some(y => ["ginn", "gi"].includes(y)) || x === "du" && [goer[k - 1], goer[k + 1]].includes("gees") || ["hien", "hie", "hatt"].includes(x) && [goer[k - 1], goer[k + 1]].includes("geet"));
      if (gone && (["beim", "am", "um"].includes(w) && (j = i + 1) || ["an", "op", "bei", "a"].includes(w) && DATIVE.has(g(i + 1)) && (j = i + 2)) && GOTO.has(W(j)) && end(j + 1) && !ws.slice(j + 1, stop).some(x => inf(x) || part(x))) add("accusative", i, j + 1, `going to a place takes the basic form: an d'Schoul, an de Kino, op d'Aarbecht, bei den Dokter`);
      if (MODAL.has(w) && w !== "kënnt" && (Object.hasOwn(SUBJ, g(i - 1)) || Object.hasOwn(SUBJ, g(i + 1)))) { const z = lw.indexOf("ze", i); if (z > i && z + 2 === stop && inf(ws[z + 1]) && !isadj(ws[z + 1]) && !ws.slice(i + 1, z).some(x => x === "," || inf(x) || part(x)) && !lw.slice(i, z).some(x => ["fir", "ouni", "amplaz", "eppes", "näischt", "vill"].includes(x))) add("infinitive", i, z + 2, `after "${ws[i]}" the second verb has no "ze"`); }
      if (w === "fir" && (i === 0 || g(i - 1) === ",") && stop - i > 2 && inf(ws[stop - 1]) && !lw.slice(i, stop).some((x, k) => x === "ze" || x === "z'" || islower(ws[i + k]) && /^\p{L}{2,}ze\p{L}{2,}$/u.test(x)) && !["datt", "dass", "wat", "wien", "ween", "wou", "wéi", "déi", "dat", "dee", "deen"].includes(g(i + 1)) && !ws.slice(i + 1, stop - 1).some(anyVerb) && i > 0) add("infinitive", i, stop, `"fir" with a verb needs "ze": fir … ze ${ws[stop - 1]}`);
      if (w === "am" && Object.hasOwn(SUPER, g(i + 1))) add("comparison", i, i + 2, `the form is "am ${SUPER[g(i + 1)]}"`);
      if (g(i + 1) === "wéi" && /er$/.test(ws[i]) && isadj(ws[i]) && g(i - 1) !== "méi" && !full(w).some(f => ((G(f).a || {}).f || []).includes("nom"))) add("comparison", i, i + 2, `"more … than" is made with "méi": méi … wéi`);
      if (w === "méi" && g(i + 1) === "wéineg") add("comparison", i, i + 2, `"méi wéineg" is "manner"`);
      if (w === "wann" && g(i + 1) === "ech" && g(stop - 1) === (lw.slice(i, stop).includes("joer") ? "hat" : "war") && lw.slice(i + 2, stop - 1).some(x => ["kleng", "jonk", "kand", "joer"].includes(x))) add("conjunction", i, stop, `one time in the past: "wéi ech …", not "wann ech …"`);
      if (/^(gefält|gefall?en?|hëllef(en?|t|s)|follegt?|gratuléieren?)$/.test(w) && ["mech", "dech"].includes(g(i + 1))) add("dative", i, i + 2, `"${ws[i]}" takes mir, dir, him, hir`);
      if (["mech", "dech"].includes(w) && g(i + 1) === "gefält") add("dative", i, i + 2, `"gefält" takes mir, dir, him, hir`);
      if (["froen", "froe", "besichen", "besiche", "gesinn", "gesi"].includes(w) && g(i - 1) === "ech" && ["him", "hinnen"].includes(g(i + 1)) && !POSS.has(g(i + 2))) add("accusative", i, i + 2, `"${ws[i]}" takes hien, hatt, si, not him, hinnen`);
      if (["hunn", "hu", "hues", "huet", "brauch", "brauchen"].includes(w) && g(i + 1) === "net" && isn(W(i + 2)) && end(i + 3)) add("negation", i, i + 3, `"no" before a noun is "keen" or "keng"`);
      if (["ech", "du"].includes(w) && ["sinn", "si", "bass", "war"].includes(g(i + 1)) && (NUM.has(g(i + 2)) || /^\d+$/.test(g(i + 2))) && g(i + 3) === "joer" && end(i + 4)) add("verb", i, i + 4, `age: "ech hunn … Joer" or "ech sinn … Joer al"`);
      if (w === "," && i && ["deen", "dee", "dat", "déi", "deem", "där"].includes(g(i + 1)) && isn(ws[i - 1])) {   // D'Haus, deen ech kafe wëll
        const q = g(i + 1), e = lw.indexOf(",", i + 1) < 0 ? n : lw.indexOf(",", i + 1), need = { deen: "M", dee: "M", dat: "N", déi: "F", deem: "MN", där: "F" }[q];
        if (e - i > 3 && fin(ws[e - 1]) && Object.hasOwn(SUBJ, g(i + 2)) && (q !== "déi" || ws.slice(0, i - 1).some(x => ["en", "e", "een", "mäin", "mäi", "engem", "mengem", "dësen"].includes(x.toLowerCase())))) {
          const fits = x => { const [sg, pl] = noun(x); return !sg.size && !pl || sg.has("?") || [...sg].some(y => need.includes(y)) || q === "déi" && pl; };
          if (!ws.slice(0, i).some((x, k) => (k ? isup(x) : isn(x)) && !["de", "den", "d'", "déi", "dat"].includes(x.toLowerCase()) && fits(x))) add("gender", i - 1, i + 3, `${ws[i - 1]} is ${gname(noun(ws[i - 1])[0])}; "${ws[i + 1]}" does not fit it`);
        }
      }
    }
    const k = ["an", "a", "mä", "mee"].includes(g(0)) ? 1 : 0;   // Am Wanter mir fueren
    const a = OPEN.has(g(k)) ? k + 1 : ["am", "um"].includes(g(k)) && (SEASON.has(W(k + 1)) || PART_OF_DAY.has(W(k + 1))) ? k + 2 : g(k) === "an" && g(k + 1) === "der" && ["Vakanz", "Woch", "Nuecht", "Schoul"].includes(W(k + 2)) ? k + 3 : ["de", "e", "den"].includes(g(k)) && DAY.has(W(k + 1)) ? k + 2 : 0;
    if (a && Object.hasOwn(SUBJ, g(a)) && !(g(a) === "si" && g(a - 1) === "fréier") && fin(ws[a + 1]) && [...SUBJ[g(a)]].some(x => pers(ws[a + 1]).includes(x))) add("order", k, a + 2, "the verb comes second: first the time, then the verb, then who");
    const c = lw.indexOf(","), m = c + 1;   // Wann ech Zäit hunn, ech liesen
    if (c - k > 2 && (SUB.has(g(k)) || ["well", "wéi"].includes(g(k))) && g(k + 1) !== "s" && !(g(k) === "wéi" && (lw.slice(0, c).includes("gesot") || fin(ws[k + 1]))) && fin(ws[c - 1]) && ["ech", "mir", "mer", "du", "hien", "hie", "hatt"].includes(g(m)) && fin(ws[m + 1]) && [...SUBJ[g(m)]].some(x => pers(ws[m + 1]).includes(x)) && !["mengen", "menge", "weess", "soen"].includes(g(m + 1))) add("order", m, m + 2, "when a side clause (Wann …, Wéi …) stands first, the main clause starts with its verb: Wann ech Zäit hunn, ginn ech …");
  }
  return out;
}
