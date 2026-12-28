// The grammar rules on texts from stdin (JSON list) → JSON list of findings. No model, no network.
import fs from "node:fs"; import path from "node:path"; import zlib from "node:zlib";
import { Lod, grammarOnly } from "./lb.js";
const ix = new Lod(...JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(import.meta.dirname, "../data/lod_facts.json.gz")))));
console.log(JSON.stringify(JSON.parse(fs.readFileSync(0)).map(t => grammarOnly(t, ix).map(f => [f.rule, f.phrase, f.why]))));
