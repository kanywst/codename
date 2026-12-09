// Validate data/names.json and data/rules.json. Exits non-zero on any problem.
import { readFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const read = (p) => JSON.parse(readFileSync(join(root, p), "utf8"));
const names = read("data/names.json");
const rules = read("data/rules.json");
const logos = existsSync(join(root, "data/logos.json")) ? read("data/logos.json") : {};

const KINDS = new Set(["company", "service", "product", "oss", "language", "standard"]);
const PATTERNS = new Set([
  "person", "acronym", "recursive", "myth", "fiction", "place", "nature", "foreign",
  "blend", "pun", "misspelling", "number", "descriptive", "arbitrary", "renamed",
]);
const errors = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);
const str = (v) => typeof v === "string" && v.trim().length > 0;
const slugOk = (s) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s);

function checkSources(where, sources) {
  if (!Array.isArray(sources) || sources.length === 0) return err(where, "needs at least one source");
  for (const s of sources) {
    if (!str(s.title)) err(where, "source without title");
    if (!/^https:\/\/\S+$/.test(s.url ?? "")) err(where, `source url not https: ${s.url}`);
  }
}

const seen = new Set();
for (const n of names) {
  const w = `names/${n.slug ?? n.name}`;
  if (!slugOk(n.slug ?? "")) err(w, "bad slug");
  if (seen.has(n.slug)) err(w, "duplicate slug");
  seen.add(n.slug);
  if (!str(n.name)) err(w, "missing name");
  if (!KINDS.has(n.kind)) err(w, `bad kind ${n.kind}`);
  if (!Number.isInteger(n.year) || n.year < 1600 || n.year > 2026) err(w, `bad year ${n.year}`);
  if (!/^[A-Z]{2}$/.test(n.country ?? "")) err(w, `bad country ${n.country}`);
  if (!Array.isArray(n.patterns) || n.patterns.length < 1 || n.patterns.length > 3) err(w, "patterns must be 1-3");
  for (const p of n.patterns ?? []) if (!PATTERNS.has(p)) err(w, `unknown pattern ${p}`);
  if (typeof n.disputed !== "boolean") err(w, "disputed must be boolean");
  for (const l of ["en", "ja"]) {
    if (!str(n[l]?.meaning)) err(w, `missing ${l}.meaning`);
    if (!str(n[l]?.origin)) err(w, `missing ${l}.origin`);
  }
  // Quoting a native spelling (三星, トヨタ) is fine; a Japanese sentence in the English text is not.
  const enText = `${n.en?.meaning}${n.en?.origin}`;
  const cjk = (enText.match(/[\u3040-\u30ff\u4e00-\u9fff]/g) ?? []).length;
  if (cjk / enText.length > 0.1 || /[。、]/.test(enText)) err(w, "Japanese text in en");
  if (!/[ぁ-んァ-ン一-龥]/.test(n.ja?.origin ?? "")) err(w, "ja.origin has no Japanese");
  checkSources(w, n.sources);
}

const seenRules = new Set();
for (const r of rules) {
  const w = `rules/${r.slug}`;
  if (!slugOk(r.slug ?? "")) err(w, "bad slug");
  if (seenRules.has(r.slug)) err(w, "duplicate slug");
  seenRules.add(r.slug);
  for (const f of ["owner", "logo", "period"]) if (!str(r[f])) err(w, `missing ${f}`);
  if (!["active", "retired"].includes(r.status)) err(w, `bad status ${r.status}`);
  for (const l of ["en", "ja"]) for (const f of ["title", "rule", "story"]) if (!str(r[l]?.[f])) err(w, `missing ${l}.${f}`);
  if (!Array.isArray(r.examples) || r.examples.length < 3) err(w, "needs at least 3 examples");
  for (const e of r.examples ?? []) if (!str(e.name)) err(w, "example without name");
  checkSources(w, r.sources);
}

for (const [key, m] of Object.entries(logos)) {
  if (!existsSync(join(root, "public/logos", m.file))) err(`logos/${key}`, `file missing: ${m.file}`);
}

if (errors.length) {
  console.error(errors.join("\n"));
  console.error(`\n${errors.length} problem(s)`);
  process.exit(1);
}
console.log(`ok: ${names.length} names, ${rules.length} rules, ${Object.keys(logos).length} logos`);
