import namesJson from "../../data/names.json";
import rulesJson from "../../data/rules.json";
import logosJson from "../../data/logos.json";

export type Lang = "en" | "ja";
export const LANGS: Lang[] = ["en", "ja"];

export type Kind = "company" | "service" | "product" | "oss" | "language" | "standard";
export type Pattern =
  | "person" | "acronym" | "recursive" | "myth" | "fiction" | "place" | "nature" | "foreign"
  | "blend" | "pun" | "misspelling" | "number" | "descriptive" | "arbitrary" | "renamed";

export interface Source { title: string; url: string }
export interface Entry {
  slug: string;
  name: string;
  kind: Kind;
  year: number;
  country: string;
  patterns: Pattern[];
  formerly?: string;
  disputed: boolean;
  en: { meaning: string; origin: string };
  ja: { meaning: string; origin: string };
  sources: Source[];
}
export interface Rule {
  slug: string;
  name: string;
  owner: string;
  logo: string;
  period: string;
  status: "active" | "retired";
  en: { title: string; rule: string; story: string };
  ja: { title: string; rule: string; story: string };
  examples: { name: string; label?: string }[];
  sources: Source[];
}
export interface Logo { file: string; source: "simple-icons" | "thebirthofwebsites" | "manual"; hex?: string | null }

const collator = new Intl.Collator("en", { sensitivity: "base" });
export const entries: Entry[] = (namesJson as Entry[]).slice().sort((a, b) => collator.compare(a.name, b.name));
/** Display-only file number, by A–Z position. */
export const fileNo = new Map(entries.map((e, i) => [e.slug, String(i + 1).padStart(3, "0")]));

/** Width axis for a name set in a fixed slot: short names stretch, long names condense. */
export function wdthFor(name: string): number {
  return Math.round(Math.min(125, Math.max(75, 133 - name.length * 5.5)));
}

export const rules: Rule[] = (rulesJson as Rule[]).slice().sort((a, b) => collator.compare(a.en.title, b.en.title));
export const logos = logosJson as Record<string, Logo>;

export const KINDS: Kind[] = ["company", "service", "product", "oss", "language", "standard"];
export const PATTERNS: Pattern[] = [
  "person", "acronym", "recursive", "myth", "fiction", "place", "nature", "foreign",
  "blend", "pun", "misspelling", "number", "descriptive", "arbitrary", "renamed",
];

export const base = import.meta.env.BASE_URL.replace(/\/$/, "");
/** Site-absolute href for a path in a language: href("ja", "/names/google/") -> /codename/ja/names/google/ */
export function href(lang: Lang, path = "/"): string {
  return `${base}${lang === "ja" ? "/ja" : ""}${path}`;
}
export function asset(path: string): string {
  return `${base}${path}`;
}

export function countryName(code: string, lang: Lang): string {
  try {
    return new Intl.DisplayNames([lang], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

export function decade(year: number): number {
  return Math.floor(year / 10) * 10;
}

/** First letter bucket for the A–Z rail. */
export function letter(name: string): string {
  const c = name.normalize("NFKD").charAt(0).toUpperCase();
  return /[A-Z]/.test(c) ? c : "#";
}

export function related(entry: Entry, limit = 6): Entry[] {
  const score = (e: Entry) =>
    e.patterns.filter((p) => entry.patterns.includes(p)).length * 2 + (e.country === entry.country ? 1 : 0) + (e.kind === entry.kind ? 0.5 : 0);
  return entries
    .filter((e) => e.slug !== entry.slug)
    .map((e) => [e, score(e)] as const)
    .filter(([, s]) => s >= 2)
    .sort((a, b) => b[1] - a[1] || collator.compare(a[0].name, b[0].name))
    .slice(0, limit)
    .map(([e]) => e);
}

export const REPO = "https://github.com/kanywst/codename";
export function reportUrl(kind: "names" | "rules", slug: string, title: string): string {
  const body = `Page: ${title}\nData: data/${kind}.json (slug: ${slug})\n\nWhat is wrong:\n\nSource that shows it:\n`;
  return `${REPO}/issues/new?title=${encodeURIComponent(`Fix: ${title}`)}&body=${encodeURIComponent(body)}`;
}
