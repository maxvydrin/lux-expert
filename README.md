# lux-expert

Checks Luxembourgish and proves its corrections. A skill for Claude Code and Codex, and a command-line tool that works without either.

These are the grammar rules behind the answer check of [SproochPass](https://sproochpass.lu), a practice app for the Sproochentest speaking test.

```
$ python3 scripts/lux.py check "Wann ech Zäit hunn, ech liesen."
FOUND Wann ech Zäit hunn, ech liesen.
  order | ech liesen | when a side clause (Wann …, Wéi …) stands first, the main clause starts with its verb: Wann ech Zäit hunn, ginn ech …
```

## What it does

- **Checks a text** without a model or network: spelling, n-rule, gender, endings, verb forms, cases, word order.
- **Looks up a word:** gender, plural, whether LOD has it.
- **Proves a correction:** counts the author's wording and yours in 56,000 LOD example sentences. If the author's wording exists, it stays.
- **Gives the AI rules** for what a program cannot see (levels A1 to B1), each with its source: [references/rules.md](references/rules.md).

It does not replace a native speaker. A text without findings can still be wrong.

## Install

You need `python3` and `node` 18 or newer.

Claude Code:

```bash
git clone https://github.com/maxvydrin/lux-expert ~/.claude/skills/lux-expert
```

Codex:

```bash
git clone https://github.com/maxvydrin/lux-expert ~/.agents/skills/lux-expert
```

Then ask: "Check this Luxembourgish text: …". To call it by name, type `/lux-expert` in Claude Code or `$lux-expert` in Codex.

## Use it from the command line

```bash
python3 scripts/lux.py check "De Fudder ass deier."
python3 scripts/lux.py word Fudder
python3 scripts/lux.py proof "Cousinen" "Kosengen"
python3 scripts/lux.py find "am meeschten"
python3 scripts/lux.py selftest
```

## How good is it?

- Our own test: 91 wrong sentences, all found; 73 right ones, no grammar remark. We wrote these sentences together with the rules, so this shows that the rules work as meant, not how many mistakes they find in other texts.
- On 56,300 example sentences of LOD the grammar rules make 139 remarks, most of them false alarms.

## Found a wrong rule?

Open an issue with the sentence and a source: a LOD entry, or the page of a grammar.

## Sources and licence

- Words, forms and example sentences: LOD, Lëtzebuerger Online Dictionnaire, by the Zenter fir d'Lëtzebuerger Sprooch, CC0, as of 18 December 2026.
- Page numbers in `references/rules.md` point to the textbooks "Schwätzt Dir Lëtzebuergesch?" (INLL). No text of these books is included. This project has no connection with INLL or the Zenter fir d'Lëtzebuerger Sprooch.
- Code: MIT, see [LICENSE](LICENSE). The dictionary data in `data/lod_*.json.gz` stays CC0.
