// Check that every source URL in data/ still answers. Sites that refuse bots (401/403/429)
// are reported but do not fail the run; 404, 410, 5xx and network errors do.
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const urls = new Set();
for (const f of ["data/names.json", "data/rules.json"]) {
  for (const e of JSON.parse(readFileSync(join(root, f), "utf8"))) for (const s of e.sources) urls.add(s.url);
}

// Hosts that drop connections from GitHub-hosted runners but answer normal visitors.
// Their network errors count as "refused" instead of broken.
const BLOCKS_RUNNERS = new Set(["www.jwz.org"]);

const UA = "Mozilla/5.0 (compatible; codename-link-check; +https://github.com/kanywst/codename)";
async function check(url) {
  for (const method of ["HEAD", "GET"]) {
    try {
      const res = await fetch(url, { method, redirect: "follow", headers: { "user-agent": UA }, signal: AbortSignal.timeout(20000) });
      if (res.ok || method === "GET") return res.status;
    } catch (err) {
      if (method === "GET") return err.cause?.code ? `${err.name} (${err.cause.code})` : err.name;
    }
  }
}

// A timeout, reset or 5xx is often one bad moment, not a dead site: try once more before calling it broken.
async function checkTwice(url) {
  const first = await check(url);
  if (typeof first === "number" && first < 500) return first;
  await new Promise((r) => setTimeout(r, 5000));
  return check(url);
}

const list = [...urls];
const results = [];
for (let i = 0; i < list.length; i += 10) {
  results.push(...(await Promise.all(list.slice(i, i + 10).map(async (u) => [u, await checkTwice(u)]))));
}
const soft = results.filter(([u, s]) => [401, 403, 429].includes(s) || (typeof s !== "number" && BLOCKS_RUNNERS.has(new URL(u).host)));
const hard = results.filter(([, s]) => !(typeof s === "number" && s < 400));
const broken = hard.filter(([u]) => !soft.some(([v]) => v === u));
for (const [u, s] of soft) console.log(`refused ${s} ${u}`);
for (const [u, s] of broken) console.log(`BROKEN  ${s} ${u}`);
console.log(`${list.length} urls, ${broken.length} broken, ${soft.length} refused bots`);
if (broken.length) process.exit(1);
