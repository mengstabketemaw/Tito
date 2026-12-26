import packJson from "../content/g9-math-u1.json";
import type { BookItem, Pack, Section } from "./content/types";

export const pack = packJson as unknown as Pack;

export const bookById = new Map(pack.bookmap.map((b) => [b.id, b]));
export const conceptById = new Map(pack.concepts.map((c) => [c.id, c]));
export const lessonById = new Map(pack.lessons.map((l) => [l.id, l]));
export const sectionById = new Map(pack.sections.map((s) => [s.id, s]));
export const exerciseByRef = new Map(pack.exercises.map((e) => [e.ref, e]));

/** "p 13" style short reference for a book item. */
export function shortRef(id: string): string {
  const b = bookById.get(id);
  if (!b) return "";
  if (b.kind === "example") return b.num ? `Example ${b.num} · p ${b.page}` : `Example · p ${b.page}`;
  if (b.kind === "section") return `Section ${b.num} · p ${b.page}`;
  return `${b.label} · p ${b.page}`;
}

/** Where in the app a book item lives: a section (and block to scroll to) or an exercise page. */
export function homeOf(id: string): { route: string } | null {
  if (exerciseByRef.has(id)) return { route: `exercise-${slug(id)}` };
  for (const s of pack.sections) {
    if (s.id === id) return { route: `read-${slug(s.id)}` };
    const i = s.blocks.findIndex((b) => "ref" in b && b.ref === id);
    if (i >= 0) return { route: `read-${slug(s.id)}-b${i}` };
  }
  for (const c of pack.concepts)
    if (c.book_refs.includes(id)) {
      const s = sectionForConcept(c.id);
      if (s) {
        const i = s.blocks.findIndex((b) => b.type === "key" && b.concept === c.id);
        return { route: `read-${slug(s.id)}${i >= 0 ? `-b${i}` : ""}` };
      }
    }
  return null;
}

export function sectionForConcept(cid: string): Section | undefined {
  return pack.sections.find((s) => s.blocks.some((b) => b.type === "key" && b.concept === cid));
}

/** Hash-safe ids: "s1.4" -> "s1-4" */
export const slug = (id: string) => id.replace(/\./g, "-");
export const unslug = (s: string, ids: Iterable<string>) => {
  for (const id of ids) if (slug(id) === s) return id;
  return undefined;
};

// ---------------------------------------------------------------------------
// "Go to": the student types what the book says and lands on it.

export interface GoResult { item: BookItem; route: string }

export function goTo(q: string): GoResult[] {
  const s = q.toLowerCase().replace(/\s+/g, " ").trim();
  if (!s) return [];
  const out: BookItem[] = [];
  const num = (re: RegExp) => s.match(re)?.[1];
  const page = num(/(?:^|\s)(?:page|p\.?)\s*(\d+)/) ?? num(/^(\d+)$/);
  const exercise = num(/^(?:exercise|exe?|ex\.?)\s*(\d+\.\d+)/);
  const def = num(/^(?:definition|def\.?|d)\s*(\d+\.\d+)/);
  const act = num(/^(?:activity|act\.?)\s*(\d+\.\d+)/);
  const example = num(/^(?:example|eg|ex\.?)\s*(\d+)(?!\.)/);
  const section = num(/^(?:section|sec\.?|§)\s*(\d+\.\d+)/) ?? num(/^(\d+\.\d+)$/);
  const by = (pred: (b: BookItem) => boolean) => pack.bookmap.filter(pred);
  if (/review/.test(s)) out.push(...by((b) => b.kind === "review"));
  if (/summary/.test(s)) out.push(...by((b) => b.kind === "summary"));
  if (exercise) out.push(...by((b) => b.kind === "exercise" && b.num === exercise));
  if (def) out.push(...by((b) => b.kind === "definition" && b.num === def));
  if (act) out.push(...by((b) => b.kind === "activity" && b.num === act));
  if (section) out.push(...by((b) => b.kind === "section" && b.num === section));
  if (example) out.push(...by((b) => b.kind === "example" && b.num === example && (!page || b.page === +page)));
  else if (page) out.push(...by((b) => b.page === +page));
  if (!out.length && page && +page > 0) {
    // page with nothing that starts on it: show the section it falls in
    const sec = pack.sections.find((x) => +page >= x.pages[0] && +page <= x.pages[1]);
    if (sec) out.push(bookById.get(sec.id)!);
  }
  if (!out.length && s.length >= 3) {
    // fall back to topic words: "union", "venn"
    out.push(...pack.bookmap.filter((b) => `${b.topic ?? ""} ${b.title ?? ""}`.toLowerCase().includes(s)));
  }
  const seen = new Set<string>();
  return out
    .filter((b) => !seen.has(b.id) && (seen.add(b.id), true))
    .map((item) => ({ item, route: homeOf(item.id)?.route ?? "home" }));
}
