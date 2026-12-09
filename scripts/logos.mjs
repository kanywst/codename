// Resolve a logo for every entry and naming rule, copy it into public/logos/,
// and write data/logos.json (key -> { file, source }).
//
// Order of preference:
//   1. a file already committed in public/logos/ (hand-picked, never overwritten)
//   2. Simple Icons (CC0 brand glyphs), filled with the brand colour
//   3. a full-colour logo from kanywst/thebirthofwebsites (BOW_DIR)
//   4. nothing: the site draws a monogram
//
// Usage: node scripts/logos.mjs [--refresh]   (--refresh re-resolves non-manual logos)

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync, copyFileSync, rmSync } from "node:fs";
import { join, extname, resolve } from "node:path";
import * as icons from "simple-icons";

const root = resolve(import.meta.dirname, "..");
const outDir = join(root, "public/logos");
const bowDir = resolve(process.env.BOW_DIR ?? join(root, "../thebirthofwebsites/public"));
const refresh = process.argv.includes("--refresh");

const names = JSON.parse(readFileSync(join(root, "data/names.json"), "utf8"));
const rules = JSON.parse(readFileSync(join(root, "data/rules.json"), "utf8"));
const manifestPath = join(root, "data/logos.json");
const prev = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, "utf8")) : {};

// Simple Icons slug when it differs from ours.
const SI = {
  "apache-http-server": "apache",
  "apache-kafka": "apachekafka",
  "apache-cassandra": "apachecassandra",
  "apache-hadoop": "apachehadoop",
  gemini: "googlegemini",
  "hugging-face": "huggingface",
  "mistral-ai": "mistralai",
  "vue-js": "vuedotjs",
  "wi-fi": "wifi",
  "haagen-dazs": null,
  meta: "meta",
  llama: "meta",
  "square-enix": "squareenix",
  "line": "line",
  tor: "torproject",
  curl: "curl",
  go: "go",
  nginx: "nginx",
  "android-desserts": "android",
  bash: "gnubash",
  nodejs: "nodedotjs",
  eclipse: "eclipseide",
  emacs: "gnuemacs",
  yamaha: "yamahacorporation",
};

// thebirthofwebsites file stem when it differs from ours.
const BOW = {
  amazon: "amazoncom",
  ibm: "IBM",
  nec: "NEC",
  ntt: "NTT",
  kddi: "KDDI",
  chromium: "chrome",
  firefox: "firefox",
  mozilla: "firefox",
  llama: "llama",
  gemini: "gemini",
  openai: "openai",
  chatgpt: "chatgpt",
  claude: "claude",
  java: "java",
  c: "C",
};

const bySlug = new Map(Object.values(icons).map((i) => [i.slug, i]));
const byTitle = new Map(Object.values(icons).map((i) => [norm(i.title), i]));
function norm(s) {
  return s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]/g, "");
}

function luminance(hex) {
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function findSimpleIcon(key, name) {
  if (key in SI) return SI[key] ? bySlug.get(SI[key]) : undefined;
  return bySlug.get(key.replace(/-/g, "")) ?? byTitle.get(norm(name));
}

const bowFiles = existsSync(bowDir) ? readdirSync(bowDir) : [];
function findBow(key) {
  const stem = BOW[key] ?? key.replace(/-/g, "");
  return bowFiles.find((f) => f.replace(extname(f), "") === stem && /\.(svg|png|jpe?g|gif)$/i.test(f));
}

mkdirSync(outDir, { recursive: true });
const wanted = [
  ...names.map((n) => ({ key: n.slug, name: n.name })),
  ...rules.map((r) => ({ key: r.logo, name: r.owner })),
];
const manifest = {};
const missing = [];

for (const { key, name } of wanted) {
  if (manifest[key]) continue;
  const old = prev[key];
  if (old?.source === "manual" || (!refresh && old?.file && existsSync(join(outDir, old.file)))) {
    manifest[key] = old;
    continue;
  }
  const committed = readdirSync(outDir).find((f) => f.replace(extname(f), "") === key);
  if (committed && !old) {
    manifest[key] = { file: committed, source: "manual" };
    continue;
  }
  if (old?.file) rmSync(join(outDir, old.file), { force: true });

  const si = findSimpleIcon(key, name);
  if (si) {
    // Glyph only: the site paints it with CSS (ink by default, brand colour on hover).
    writeFileSync(join(outDir, `${key}.svg`), `${si.svg}\n`);
    // Brand colours too pale to read on paper fall back to ink.
    const hex = luminance(si.hex) > 0.6 ? null : `#${si.hex}`;
    manifest[key] = { file: `${key}.svg`, source: "simple-icons", hex };
    continue;
  }
  const bow = findBow(key);
  if (bow) {
    const file = `${key}${extname(bow).toLowerCase()}`;
    copyFileSync(join(bowDir, bow), join(outDir, file));
    manifest[key] = { file, source: "thebirthofwebsites" };
    continue;
  }
  missing.push(key);
}

const sorted = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(manifestPath, `${JSON.stringify(sorted, null, 2)}\n`);
const count = (s) => Object.values(sorted).filter((m) => m.source === s).length;
console.log(
  `logos: ${Object.keys(sorted).length} resolved (simple-icons ${count("simple-icons")}, thebirthofwebsites ${count("thebirthofwebsites")}, manual ${count("manual")}), ${missing.length} monogram`,
);
if (missing.length) console.log(`monogram: ${missing.join(", ")}`);
