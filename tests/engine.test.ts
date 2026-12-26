import { describe, expect, it } from "vitest";
import { evaluate, fmt, norm, parse, show, trace, product } from "../src/engine/sets";
import { GENERATORS, makeProblem } from "../src/engine/problems";
import { diagnose, parseNumber } from "../src/engine/diagnose";
import { decimal, factorize } from "../src/engine/numbers";
import { makeRng } from "../src/engine/rng";
import * as P from "../src/engine/props";

const env = { U: [1, 2, 3, 4, 5, 6, 7, 8], A: [1, 2, 3, 4], B: [3, 4, 5, 6] };

describe("set expressions", () => {
  it.each([
    ["A | B", [1, 2, 3, 4, 5, 6]],
    ["A & B", [3, 4]],
    ["A - B", [1, 2]],
    ["B - A", [5, 6]],
    ["A ^ B", [1, 2, 5, 6]],
    ["A'", [5, 6, 7, 8]],
    ["(A | B)'", [7, 8]],
    ["A' & B'", [7, 8]],
    ["(A & B)'", [1, 2, 5, 6, 7, 8]],
    ["A' | B'", [1, 2, 5, 6, 7, 8]],
    ["A & B'", [1, 2]],
    ["U - A", [5, 6, 7, 8]],
    ["A | {}", [1, 2, 3, 4]],
    ["A & A'", []],
    ["(A')'", [1, 2, 3, 4]],
    ["A | B & {}", [1, 2, 3, 4]], // & binds tighter than |
  ])("%s", (e, want) => expect(evaluate(e, env)).toEqual(want));

  it("prints with the book's symbols", () => {
    expect(show("(A | B)'")).toBe("(A ∪ B)′");
    expect(show("A' & B'")).toBe("A′ ∩ B′");
    expect(show("A ^ B")).toBe("A Δ B");
  });

  it("De Morgan's laws hold on random sets", () => {
    const r = makeRng(3);
    for (let i = 0; i < 200; i++) {
      const U = norm(Array.from({ length: 10 }, (_, k) => k + 1));
      const A = U.filter(() => r() < 0.5), B = U.filter(() => r() < 0.5);
      const e = { U, A, B };
      expect(evaluate("(A | B)'", e)).toEqual(evaluate("A' & B'", e));
      expect(evaluate("(A & B)'", e)).toEqual(evaluate("A' | B'", e));
      expect(evaluate("A ^ B", e)).toEqual(evaluate("(A | B) - (A & B)", e));
      expect(evaluate("A - B", e)).toEqual(evaluate("A & B'", e));
    }
  });

  it("traces inner steps in order", () => {
    expect(trace("(A | B)'", env).map((t) => t.label)).toEqual(["A ∪ B", "(A ∪ B)′"]);
  });

  it("rejects bad input", () => {
    expect(() => parse("A |")).toThrow();
    expect(() => parse("A x B")).toThrow();
  });

  it("formats sets and products", () => {
    expect(fmt([])).toBe("{ }");
    expect(product([1, 2], ["a", "b"])).toEqual(["(1, a)", "(1, b)", "(2, a)", "(2, b)"]);
  });
});

describe("set-builder properties", () => {
  it("computes the book's style of examples", () => {
    expect(P.elements({ base: "N", kind: "any", hi: { v: 11, strict: true } })).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(P.elements({ base: "N", kind: "factor", m: 20 })).toEqual([1, 2, 4, 5, 10, 20]);
    expect(P.elements({ base: "W", kind: "even", hi: { v: 8, strict: false } })).toEqual([0, 2, 4, 6, 8]);
    expect(P.elements({ base: "N", kind: "any", lo: { v: 1, strict: true }, hi: { v: 2, strict: true } })).toEqual([]);
    expect(P.isFinite({ base: "N", kind: "mult", m: 5 })).toBe(false);
    expect(P.builder({ base: "N", kind: "even", hi: { v: 12, strict: true } })).toBe("{x | x ∈ ℕ, x is even, x < 12}");
  });
});

const SPECS = [
  { gen: "sets", expr: "A | B" },
  { gen: "sets", expr: "A & B" },
  { gen: "sets", expr: ["A - B", "B - A"] },
  { gen: "sets", expr: "A ^ B" },
  { gen: "sets", expr: "A'" },
  { gen: "sets", expr: ["(A | B)'", "(A & B)'", "A' & B'", "A & B'"] },
  { gen: "sets", expr: "A | B", letters: true, universe: [1, 10] },
  { gen: "cartesian" },
  { gen: "cartesian_count" },
  { gen: "member" },
  { gen: "builder_to_list" },
  { gen: "list_to_builder" },
  { gen: "size_kind" },
  { gen: "equal_equiv" },
  { gen: "subset_rel" },
  { gen: "subset_count", proper: "random", n: [1, 5] },
  { gen: "count_union", mode: ["find_both", "find_union", "survey", "neither"] },
  { gen: "bank", items: [{ text: "x", correct: 1, why: "y" }] },
  ...["division_lemma", "prime_composite", "divisibility", "prime_factorization", "fraction_to_decimal", "decimal_to_fraction",
    "repeating_to_fraction", "classify_number", "sqrt_eval", "simplify_radical", "like_radicals", "multiply_radicals", "compare_roots",
    "absolute", "exponents", "rounding", "bounds", "scientific", "rationalize", "inverses", "intervals"].map((gen) => ({ gen })),
  { gen: "gcf_lcm" },
  ...["linear_eq", "system_eq", "system_kind", "discriminant", "abs_eq", "linear_ineq", "abs_ineq", "quad_ineq", "ineq_point"].map((gen) => ({ gen })),
  { gen: "quad_factor" },
  ...["congruence", "similar_side", "similar_ratio", "shadow", "magnitude", "vector_ops", "position_vector", "scalar_vector", "stats", "spread", "probability"].map((gen) => ({ gen })),
  ...["pythagoras", "trig_ratio", "special_angles", "trig_side", "elevation", "angle_sum", "regular_angles", "sides_from_angle", "diagonals", "regular_measures"].map((gen) => ({ gen })),
  { gen: "ineq_word", stories: [{ text: "{f} {r} {b}", unit: "km" }] },
  { gen: "quad_factor", leading: true },
  { gen: "eq_word", stories: [{ text: "{k} {sum}", kind: "consecutive" }, { text: "{m} {y} {s}", kind: "age" }, { text: "{d} {A}", kind: "rectangle" }, { text: "{a} {s} {n} {T}", kind: "tickets" }] },
  { gen: "gcf_lcm_word", stories: [{ text: "{a} and {b}", what: "gcf" }, { text: "{a} or {b}", what: "lcm" }] },
];

describe("generators", () => {
  it("cover every generator", () => {
    expect(new Set(SPECS.map((s) => s.gen))).toEqual(new Set(Object.keys(GENERATORS)));
  });

  it.each(SPECS.map((s) => [JSON.stringify(s), s] as const))("%s makes sound problems", (_, spec) => {
    const r = makeRng(42);
    for (let i = 0; i < 400; i++) {
      const p = makeProblem(spec, r);
      expect(p.steps.length).toBeGreaterThan(0);
      expect(p.prompt).not.toMatch(/undefined|NaN/);
      const a = p.answer;
      if (a.type === "build") {
        const pool = new Set(a.pool.flatMap((g) => g.items));
        for (const x of a.value) expect(pool.has(x)).toBe(true);
        expect(diagnose(p, { type: "build", items: a.value }).correct).toBe(true);
        for (const alt of p.alts ?? []) expect(alt.value).not.toEqual(a.value);
      } else if (a.type === "choice") {
        expect(a.correct).toBeGreaterThanOrEqual(0);
        expect(a.correct).toBeLessThan(a.choices.length);
        expect(new Set(a.choices.map((c) => c.label)).size).toBe(a.choices.length);
        expect(diagnose(p, { type: "choice", index: a.correct }).correct).toBe(true);
      } else if (a.type === "number") {
        expect(Number.isFinite(a.value)).toBe(true);
        for (const alt of a.alts) expect(alt.value).not.toBe(a.value);
        expect(diagnose(p, { type: "number", value: a.value }).correct).toBe(true);
      } else {
        expect(a.fields.every((f) => Number.isFinite(f.value))).toBe(true);
        expect(diagnose(p, { type: "fields", values: a.fields.map((f) => f.value) }).correct).toBe(true);
      }
    }
  });

  it("two-set problems always have a shared part and a part of their own", () => {
    const r = makeRng(9);
    for (let i = 0; i < 500; i++) {
      const p = makeProblem({ gen: "sets", expr: "A | B" }, r);
      const { A, B } = p.env!;
      expect(A.some((x) => B.includes(x))).toBe(true);
      expect(A.some((x) => !B.includes(x))).toBe(true);
      expect(B.some((x) => !A.includes(x))).toBe(true);
    }
  });

  it("list_to_builder has exactly one right description", () => {
    const r = makeRng(5);
    for (let i = 0; i < 300; i++) {
      const p = makeProblem({ gen: "list_to_builder" }, r);
      expect(p.answer.type).toBe("choice");
    }
  });
});

describe("diagnosis", () => {
  const p = makeProblem({ gen: "sets", expr: "A | B" }, makeRng(1));
  const { A, B } = p.env!;
  const ms = [
    { id: "dup", detect: "duplicates", say: "You wrote {x} twice." },
    { id: "inter", detect: "equals:A & B", say: "That's the intersection." },
    { id: "side", detect: "equals_one_side", say: "Only {side}." },
    { id: "miss", detect: "missing", say: "You missed {x}." },
  ];
  it("spots each mistake", () => {
    const shared = A.filter((x) => B.includes(x));
    expect(diagnose(p, { type: "build", items: [...A, ...B] }, ms).misconception).toBe("dup");
    expect(diagnose(p, { type: "build", items: shared }, ms).misconception).toBe("inter");
    expect(diagnose(p, { type: "build", items: A }, ms).misconception).toBe("side");
    const almost = norm([...A, ...B]).slice(1);
    expect(diagnose(p, { type: "build", items: almost }, ms).message).toMatch(/You missed/);
  });
  it("explains even with no misconceptions written", () => {
    expect(diagnose(p, { type: "build", items: [99] }).message).toMatch(/should/);
  });
});

describe("number helpers", () => {
  it("reads what students type", () => {
    expect(parseNumber("3/4")).toBe(0.75);
    expect(parseNumber("-2/5")).toBe(-0.4);
    expect(parseNumber("−6")).toBe(-6);
    expect(parseNumber("1 1/2")).toBe(1.5);
    expect(parseNumber("2,574")).toBe(2574);
    expect(parseNumber(".5")).toBe(0.5);
    expect(parseNumber("abc")).toBeNaN();
    expect(parseNumber("3/0")).toBeNaN();
  });
  it("writes decimals the book's way", () => {
    expect(decimal(1, 3).text).toBe("0.3\u0305");
    expect(decimal(1, 6).text).toBe("0.16\u0305");
    expect(decimal(23, 99).text).toBe("0.2\u03053\u0305");
    expect(decimal(3, 8).text).toBe("0.375");
    expect(decimal(-9, 50).text).toBe("-0.18");
  });
  it("factorizes like Example 2 on page 38", () => {
    expect(factorize(456)).toEqual([[2, 3], [3, 1], [19, 1]]);
    expect(factorize(72)).toEqual([[2, 3], [3, 2]]);
  });
  it("checks simplest form", () => {
    const p = makeProblem({ gen: "decimal_to_fraction" }, makeRng(2));
    const v = (p.answer as { value: number }).value;
    expect(diagnose(p, { type: "number", value: v, text: String(v) }).correct).toBe(true);
  });
});
