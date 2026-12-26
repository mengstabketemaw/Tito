// Checks the content pack. Run after every content edit: npm run check:content
import { describe, expect, it } from "vitest";
import u1 from "../content/g9-math-u1.json";
import u2 from "../content/g9-math-u2.json";
import u3 from "../content/g9-math-u3.json";
import u4 from "../content/g9-math-u4.json";
import u5 from "../content/g9-math-u5.json";
import u6 from "../content/g9-math-u6.json";
import u7 from "../content/g9-math-u7.json";
import u8 from "../content/g9-math-u8.json";
import u9 from "../content/g9-math-u9.json";
import type { Pack, TeachVisual } from "../src/content/types";
import { makeProblem, type GenParams } from "../src/engine/problems";
import { evaluate, parse, inter, diff } from "../src/engine/sets";
import { makeRng } from "../src/engine/rng";

const PACKS = [u1, u2, u3, u4, u5, u6, u7, u8, u9] as unknown as Pack[];

describe("across units", () => {
  it("ids are unique across all units", () => {
    for (const key of ["bookmap", "concepts", "sections", "lessons"] as const) {
      const ids = PACKS.flatMap((p) => (p[key] as { id: string }[]).map((x) => x.id));
      expect(ids.length, key).toBe(new Set(ids).size);
    }
  });
  it("glossary word forms are unique across all units", () => {
    const seen = new Map<string, string>();
    for (const p of PACKS)
      for (const [w, g] of Object.entries(p.glossary))
        for (const f of g.forms) {
          expect(seen.has(f.toLowerCase()), `${f} in ${w} and ${seen.get(f.toLowerCase())}`).toBe(false);
          seen.set(f.toLowerCase(), w);
        }
  });
});

for (const pack of PACKS) describe(`Unit ${pack.unit.num}`, () => {
const book = new Map(pack.bookmap.map((b) => [b.id, b]));
const concepts = new Map(pack.concepts.map((c) => [c.id, c]));
const lessons = new Map(pack.lessons.map((l) => [l.id, l]));

function allPractice(pack: Pack): GenParams[] {
  const out: GenParams[] = [];
  for (const l of pack.lessons)
    for (const b of l.blocks) b.kind === "concept" ? out.push(b.practice) : out.push(...b.practice);
  for (const s of pack.sections) for (const b of s.blocks) if (b.type === "example" && b.practice) out.push(b.practice);
  for (const e of pack.exercises) out.push(e.practice);
  return out;
}

describe("book map", () => {
  it("has unique ids and real page numbers", () => {
    expect(book.size).toBe(pack.bookmap.length);
    for (const b of pack.bookmap) {
      expect(b.page).toBeGreaterThanOrEqual(pack.unit.pages[0]);
      expect(b.page).toBeLessThanOrEqual(pack.unit.pages[1]);
    }
  });

  it("gives every textbook item a home in the app", () => {
    const homes = new Set<string>();
    for (const c of pack.concepts) c.book_refs.forEach((r) => homes.add(r));
    for (const s of pack.sections) {
      homes.add(s.id);
      for (const b of s.blocks) if ("ref" in b && b.ref) homes.add(b.ref);
    }
    for (const e of pack.exercises) homes.add(e.ref);
    const missing = pack.bookmap.filter((b) => !homes.has(b.id)).map((b) => b.id);
    expect(missing).toEqual([]);
  });

  it("every concept points at real book items", () => {
    for (const c of pack.concepts) for (const r of c.book_refs) expect(book.has(r), `${c.id} -> ${r}`).toBe(true);
  });
});

describe("sections", () => {
  it("only reference things that exist", () => {
    for (const s of pack.sections) {
      expect(book.get(s.id)?.kind).toBe("section");
      for (const b of s.blocks) {
        if ("ref" in b && b.ref) expect(book.has(b.ref), `${s.id}: ${b.ref}`).toBe(true);
        if (b.type === "key" && b.concept) expect(concepts.has(b.concept)).toBe(true);
        if (b.type === "try") expect(lessons.has(b.lesson), b.lesson).toBe(true);
        if (b.type === "exercise") expect(pack.exercises.some((e) => e.ref === b.ref), b.ref).toBe(true);
      }
    }
  });
  it("keep paragraphs short enough to read on a phone", () => {
    for (const s of pack.sections) for (const b of s.blocks) if (b.type === "para") expect(b.text.length, b.text.slice(0, 40)).toBeLessThan(420);
  });
});

function checkVisual(v: TeachVisual, where: string) {
  if (v.type !== "venn") return;
  const names = Object.keys(v.sets);
  expect(names.length, where).toBe(2);
  if (v.shade) {
    const env: Record<string, (string | number)[]> = { ...v.sets };
    if (v.U) env.U = v.U;
    expect(() => evaluate(v.shade!, env), where).not.toThrow();
    const [a, b] = names.map((n) => v.sets[n]);
    if (/[|&]/.test(v.shade) && !v.U) {
      // union / intersection pictures need overlap and a part of their own on each side
      expect(inter(a, b).length, `${where}: sets must overlap`).toBeGreaterThan(0);
      expect(diff(a, b).length && diff(b, a).length, `${where}: each set needs its own elements`).toBeTruthy();
    }
    if (v.U) for (const x of [...a, ...b]) expect(v.U.includes(x), `${where}: ${x} not in U`).toBe(true);
  }
}

describe("lessons", () => {
  it("re-teach with at least two different explanations", () => {
    for (const l of pack.lessons)
      for (const [i, b] of l.blocks.entries()) {
        if (b.kind !== "concept") continue;
        const where = `${l.id}/${i}`;
        expect(concepts.has(b.concept), where).toBe(true);
        expect(b.teach.length, where).toBeGreaterThanOrEqual(2);
        const angles = b.teach.map((t) => t.angle);
        expect(new Set(angles).size, `${where}: angles ${angles}`).toBe(angles.length);
        for (const [j, t] of b.teach.entries()) {
          expect(t.text.length, `${where}/teach${j} too long`).toBeLessThan(600);
          if (t.visual) checkVisual(t.visual, `${where}/teach${j}`);
        }
      }
  });

  it("misconception checks match what the generators produce", () => {
    for (const l of pack.lessons)
      for (const [i, b] of l.blocks.entries()) {
        const where = `${l.id}/${i}`;
        const specs = b.kind === "concept" ? [b.practice] : b.practice;
        const ms = b.misconceptions ?? [];
        const keys = new Set<string>();
        const r = makeRng(11);
        for (const spec of specs)
          for (let k = 0; k < 300; k++) {
            const p = makeProblem(spec, r);
            if (p.answer.type === "choice") p.answer.choices.forEach((c) => c.key && keys.add(`pick:${c.key}`));
            if (p.answer.type === "number") p.answer.alts.forEach((a) => keys.add(`num:${a.key}`));
            if (p.answer.type === "fields") p.answer.alts.forEach((a) => keys.add(`fields:${a.key}`));
            p.alts?.forEach((a) => keys.add(`alt:${a.key}`));
          }
        for (const m of ms) {
          const d = m.detect;
          if (d.startsWith("equals:")) expect(() => parse(d.slice(7)), where).not.toThrow();
          else if (/^(pick|num|alt|fields):/.test(d)) expect(keys.has(d), `${where}: ${d} can never happen`).toBe(true);
          else expect(["duplicates", "missing", "extra", "equals_one_side"], `${where}: ${d}`).toContain(d);
          expect(m.say.length).toBeGreaterThan(5);
        }
        expect(new Set(ms.map((m) => m.id)).size, `${where}: duplicate ids`).toBe(ms.length);
      }
  });

  it("every practice spec makes problems", () => {
    const r = makeRng(1);
    for (const spec of allPractice(pack)) for (let i = 0; i < 100; i++) expect(() => makeProblem(spec, r), JSON.stringify(spec)).not.toThrow();
  });
});

describe("exercise helpers", () => {
  it("point at real exercises, concepts and lessons", () => {
    for (const e of pack.exercises) {
      expect(["exercise", "review"]).toContain(book.get(e.ref)?.kind);
      expect(lessons.has(e.lesson)).toBe(true);
      for (const c of e.concepts) expect(concepts.has(c), c).toBe(true);
      expect(e.hints.length).toBeGreaterThanOrEqual(2);
    }
    const exercises = pack.bookmap.filter((b) => b.kind === "exercise").map((b) => b.id);
    for (const id of exercises) expect(pack.exercises.some((e) => e.ref === id), id).toBe(true);
  });
});

});
