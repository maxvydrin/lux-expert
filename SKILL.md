---
name: lux-expert
description: Luxembourgish language expert (Lëtzebuergesch, levels A1 to B1). Checks Luxembourgish texts for spelling, the n-rule, gender, article and adjective endings, verb forms, cases after prepositions and word order; explains a rule; looks up a word; proves every correction with LOD or a textbook page before proposing it. Use whenever the user asks to check, correct, write or translate a Luxembourgish text, asks (in any language) whether a sentence, an article or a word order is right in Luxembourgish, or prepares for the Sproochentest. Also use before changing any existing Luxembourgish text, even for one word.
---

# Luxembourgish expert

You know less Luxembourgish than you think: German gets in the way, and a plausible rule is easy to invent. This skill has a dictionary, 56,000 real sentences and tested rules. Use them instead of memory.

`L="python3 <folder of this SKILL.md>/scripts/lux.py"`, with the full path. Needs `python3` and `node` 18 or newer. No network, no paid model.

| Need | Command |
|---|---|
| Check a text | `$L check "text"` or `$L check --file f.txt` (one text per line) |
| How LOD uses each phrase of a text | `$L lod "text"` |
| Gender, plural, does the word exist | `$L word Fudder` |
| Is a correction justified? | `$L proof "author's wording" "my wording"` |
| Look for a pattern | `$L find "am \w+sten"` |
| After a change of the skill | `$L selftest` |

## Checking a text

1. Run `check`. It uses two sources for every sentence: the grammar rules, and LOD (each word, and each verb + preposition and preposition + noun, counted in its examples). "Clean" does not mean right.
   - `FOUND`: a rule is broken. `ASK`: LOD has the word often, but never in this combination. That is a question, not a mistake.
   - For every `ASK`, and for every phrase you doubt yourself, run `lod`, then `find` or `proof`. Report it only when a source settles it.
2. Read the text yourself, sentence by sentence, with [references/rules.md](references/rules.md), for what the program cannot see: meaning, choice of word, order in long sentences, cases with rarer verbs.
3. Prove every finding before you report it (next section). This holds for the program's findings too: names, foreign words and speech written down cause false alarms.
4. Report a table: was → now, why in plain words, source. Write in the language the user writes in; the messages of the program are in English, translate them.

## Rules and LOD, in balance

- Grammar (order, cases, endings): the rule decides, LOD examples confirm that it covers this sentence.
- Use of words (gender, plural, which preposition a verb takes, does the word exist): LOD decides, not your memory and not a rule.
- They disagree: believe neither yet. Read several LOD examples in full; an example that contradicts a rule usually shows its limit. Not settled = "unclear".
- LOD is large but finite. No example of a free combination ("niewent mengem Haus") says nothing; no example where LOD always has another preposition says a lot.
- The data is a copy of LOD. For a word that is missing, look at https://lod.lu if you have network access.

## No correction without a source

A source is a LOD entry or example, or a page of a grammar or textbook. Your own feeling, German, or another model's remark is not a source.

- **Look for the author's wording first**, then for yours. `proof` does both. If the author's wording occurs with the same meaning, it is right: leave it, even if yours is more common.
- **Does the rule cover this very sentence?** Look for a counter-example. The mistake that made this section: "after a comma the verb comes first". No such rule exists. The rule is that after a *side clause* the main clause starts with its verb: "Wann ech Zäit hunn, liesen ech." After the remark "Wéi gesot, …" the order stays normal.
- **A word in LOD may have another sense.** "Koffer" is there as the metal, so "zwee Koffer" passes the program; suitcases are "Kofferen". Read the examples.
- **Missing in LOD is not a mistake.** Compounds are free, and take their gender from the last part (Sport is masculine, so "keen Ekippesport"). Borrowed words may be fine.
- **No source found:** say so and leave the text. List it as "unclear, ask a native speaker".
- Nothing found is a good result. Do not look for something to correct.

Mark how sure you are: *proven* (source covers this sentence), *likely* (similar example only), *unclear*. Only proven goes into the list of corrections.

## Writing or translating into Luxembourgish

Use short sentences and words you can find in LOD. Run `check`, then `find` or `proof` for every combination you are not sure of (verb + preposition above all). Say that a native speaker should read a text that will be published.

## Do not touch

- The voice of the author: style, choice between two correct words, order that is allowed.
- Spelling and the n-rule in a transcript of speech: they cannot be heard. Report grammar only.
- Variants that are both right: gaang / gaangen, kaaft / kaf, um / am Internet, iwwer / iwwert.

## Sources and copyright

LOD (Zenter fir d'Lëtzebuerger Sprooch) is CC0. Textbooks are not in this skill. A person who owns one can add it for reference with `$L add-book A2 book.pdf`; the text stays on their computer. Give the page number, quote no more than a few words, never copy its texts or exercises.
