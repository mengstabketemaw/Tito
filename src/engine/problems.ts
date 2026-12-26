// Problem generators. Each one makes a fresh problem with its answer, the likely
// wrong answers (so the app can say WHY an answer is wrong) and worked steps.

import {
  allSubsets, equal, evaluate, fmt, inter, names, norm, pair, product, properSubsetOf, show,
  subsetOf, trace, union, diff, symDiff, type Elem, type Env, type SetVal,
} from "./sets";
import { int, pick, range, shuffle, makeRng, type Rng } from "./rng";
import * as P from "./props";
import { NUMBER_GENERATORS } from "./numbers";
import { ALGEBRA_GENERATORS } from "./algebra";
import { GEOMETRY_GENERATORS } from "./geometry";
import { MORE_GENERATORS } from "./more";

export interface Step { text: string; ok?: boolean }

export type Visual =
  | { type: "venn"; sets: [string, string]; env: Env; labels?: Record<string, string>; shade?: string }
  | { type: "venn_count"; labels: [string, string]; aOnly: number; both: number; bOnly: number; neither?: number; hide?: ("aOnly" | "both" | "bOnly" | "neither")[] }
  | { type: "grid"; rows: SetVal; cols: SetVal; rowName: string; colName: string }
  | { type: "triangle"; a: string; b: string; c: string; angle?: boolean; angleLabel?: string }
  | { type: "polygon"; n: number; diagonals?: boolean; allDiagonals?: boolean; radius?: boolean };

export interface Choice { label: string; key?: string }

export type Answer =
  | { type: "build"; value: SetVal; pool: { label?: string; items: Elem[] }[]; resultName: string }
  | { type: "choice"; choices: Choice[]; correct: number }
  | { type: "number"; value: number; unit?: string; alts: { key: string; value: number }[]; simplest?: boolean; hint?: string; tol?: number }
  // several numbers at once, e.g. quotient and remainder, or a and b in a√b
  | { type: "fields"; fields: { label: string; value: number; before?: string; after?: string }[]; alts: { key: string; values: number[] }[] };

export interface Problem {
  gen: string;
  prompt: string;
  given: { name: string; label?: string; text: string }[];
  visual?: Visual;
  answer: Answer;
  env?: Env; // sets the misconception checks can refer to
  alts?: { key: string; value: SetVal }[];
  steps: Step[];
  answerText: string;
  vars?: Record<string, string>;
}

export type GenParams = Record<string, unknown> & { gen: string };

// ---------------------------------------------------------------------------
// Sets from a universe, for operations on two sets (section 1.4)

const LETTERS = "abcdefghijkmnprstuvwxyz".split("");

function twoSets(r: Rng, p: GenParams) {
  const [lo, hi] = (p.universe as [number, number]) ?? [1, 15];
  const [smin, smax] = (p.size as [number, number]) ?? [3, 5];
  const [omin, omax] = (p.overlap as [number, number]) ?? [1, 2];
  const letters = p.letters === true;
  const poolAll: Elem[] = letters ? LETTERS.slice(0, Math.max(8, hi - lo + 1)) : range(lo, hi);
  for (let tries = 0; tries < 100; tries++) {
    const pool = shuffle(r, poolAll);
    const k = int(r, omin, omax);
    const na = int(r, smin, smax), nb = int(r, smin, smax);
    if (na <= k || nb <= k || na + nb - k > pool.length) continue;
    const shared = pool.slice(0, k);
    const A = norm([...shared, ...pool.slice(k, na)]);
    const B = norm([...shared, ...pool.slice(na, na + nb - k)]);
    const rest = pool.slice(na + nb - k);
    const extraU = int(r, ...((p.uExtra as [number, number]) ?? [1, 3]));
    const U = norm([...A, ...B, ...rest.slice(0, extraU)]);
    return { A, B, U };
  }
  throw new Error("could not make two sets");
}

const OP_WORD: Record<string, string> = {
  "A | B": "union", "A & B": "intersection", "A - B": "difference", "B - A": "difference",
  "A ^ B": "symmetric difference", "A'": "complement", "B'": "complement",
};

function opSteps(expr: string, env: Env): Step[] {
  const A = env.A, B = env.B, U = env.U;
  const e = expr.replace(/\s+/g, "");
  const steps: Step[] = [];
  if (e === "A|B") {
    steps.push({ text: `Start with everything in A: ${fmt(A)}.` });
    for (const x of B)
      steps.push(A.includes(x)
        ? { text: `${x} is in B, but it is already written. Skip it.`, ok: false }
        : { text: `${x} is in B and is new. Add it.`, ok: true });
    steps.push({ text: `A ∪ B = ${fmt(union(A, B))}` });
  } else if (e === "A&B") {
    steps.push({ text: `Go through A and keep only what B also has.` });
    for (const x of A)
      steps.push(B.includes(x) ? { text: `${x} is in B too. Keep it.`, ok: true } : { text: `${x} is not in B. Leave it out.`, ok: false });
    steps.push({ text: `A ∩ B = ${fmt(inter(A, B))}` });
  } else if (e === "A-B" || e === "B-A") {
    const [X, Y, x, y] = e === "A-B" ? [A, B, "A", "B"] : [B, A, "B", "A"];
    steps.push({ text: `Go through ${x} and remove anything that is also in ${y}.` });
    for (const v of X)
      steps.push(Y.includes(v) ? { text: `${v} is in ${y}. Remove it.`, ok: false } : { text: `${v} is not in ${y}. Keep it.`, ok: true });
    steps.push({ text: `${x} − ${y} = ${fmt(diff(X, Y))}` });
  } else if (e === "A^B") {
    steps.push({ text: `Find what only A has: A − B = ${fmt(diff(A, B))}.` });
    steps.push({ text: `Find what only B has: B − A = ${fmt(diff(B, A))}.` });
    steps.push({ text: `Put the two together. The shared part ${fmt(inter(A, B))} is left out.` });
    steps.push({ text: `A Δ B = ${fmt(symDiff(A, B))}` });
  } else if ((e === "A'" || e === "B'") && U) {
    const n = e[0], S = env[n];
    steps.push({ text: `Go through U and keep what is NOT in ${n}.` });
    for (const v of U)
      steps.push(S.includes(v) ? { text: `${v} is in ${n}. Leave it out.`, ok: false } : { text: `${v} is not in ${n}. Keep it.`, ok: true });
    steps.push({ text: `${n}′ = ${fmt(evaluate(e, env))}` });
  } else {
    const parts = trace(expr, env);
    steps.push({ text: `Work from the inside out.` });
    for (const t of parts) steps.push({ text: `${t.label} = ${fmt(t.value)}` });
  }
  return steps;
}

function genSets(r: Rng, p: GenParams): Problem {
  const exprs = (p.expr as string | string[]) ?? "A | B";
  const expr = Array.isArray(exprs) ? pick(r, exprs) : exprs;
  const { A, B, U } = twoSets(r, p);
  const uses = names(expr);
  const needU = uses.includes("U") || p.withU === true;
  const env: Env = needU ? { A, B, U } : { A, B };
  const value = evaluate(expr, env);
  const shown = show(expr);
  const pool = needU ? [{ label: "U", items: U }] : [{ label: "A", items: A }, { label: "B", items: B }];
  const given = [
    ...(needU ? [{ name: "U", text: fmt(U) }] : []),
    { name: "A", text: fmt(A) },
    { name: "B", text: fmt(B) },
  ];
  return {
    gen: "sets",
    prompt: `Find **${shown}**.`,
    given,
    visual: { type: "venn", sets: ["A", "B"], env, shade: expr },
    answer: { type: "build", value, pool, resultName: shown },
    env,
    steps: opSteps(expr, env),
    answerText: `${shown} = ${fmt(value)}`,
    vars: { op: OP_WORD[expr.replace(/\s+/g, " ")] ?? `set ${shown}` },
  };
}

// Cartesian product (Definition 1.12)
function genCartesian(r: Rng, p: GenParams): Problem {
  const na = int(r, ...((p.aSize as [number, number]) ?? [2, 3]));
  const nb = int(r, ...((p.bSize as [number, number]) ?? [2, 2]));
  const A = norm(shuffle(r, range(1, 6)).slice(0, na));
  const B = norm(shuffle(r, ["a", "b", "c", "x", "y"]).slice(0, nb));
  const order = p.order === "BA" ? "BA" : p.order === "AB" ? "AB" : r() < 0.7 ? "AB" : "BA";
  const [X, Y, x, y] = order === "AB" ? [A, B, "A", "B"] : [B, A, "B", "A"];
  const value = product(X, Y);
  const reversed = product(Y, X);
  const chips = shuffle(r, [...value, ...reversed.filter((v) => !value.includes(v))]);
  const steps: Step[] = [{ text: `Take each element of ${x} first, and pair it with every element of ${y}.` }];
  for (const a of X) steps.push({ text: `${a} gives ${Y.map((b) => pair(a, b)).join(", ")}` });
  steps.push({ text: `${x} × ${y} has ${X.length} × ${Y.length} = ${value.length} ordered pairs.` });
  return {
    gen: "cartesian",
    prompt: `Find **${x} × ${y}**. Pick every ordered pair.`,
    given: [{ name: "A", text: fmt(A) }, { name: "B", text: fmt(B) }],
    visual: { type: "grid", rows: X, cols: Y, rowName: x, colName: y },
    answer: { type: "build", value, pool: [{ label: "pairs", items: chips }], resultName: `${x} × ${y}` },
    env: { A, B },
    alts: [{ key: "reversed", value: norm(reversed) }],
    steps,
    answerText: `${x} × ${y} = ${fmt(value)}`,
    vars: { first: x, second: y },
  };
}

function genCartesianCount(r: Rng): Problem {
  const a = int(r, 2, 6), b = int(r, 2, 6);
  return {
    gen: "cartesian_count",
    prompt: `n(A) = ${a} and n(B) = ${b}. How many ordered pairs are in **A × B**?`,
    given: [],
    answer: { type: "number", value: a * b, alts: [{ key: "added", value: a + b }] },
    steps: [
      { text: `Each of the ${a} elements of A pairs with each of the ${b} elements of B.` },
      { text: `That is ${a} rows of ${b} pairs: ${a} × ${b} = ${a * b}.` },
    ],
    answerText: `n(A × B) = ${a * b}`,
    vars: { a: String(a), b: String(b) },
  };
}

// Membership (section 1.1)
function genMember(r: Rng): Problem {
  const p = P.randomFinite(r, 3, 7);
  const els = P.elements(p) as number[];
  const inside = r() < 0.5;
  const top = p.hi ? p.hi.v : p.m ?? 20;
  let x: number;
  if (inside) x = pick(r, els);
  else {
    // near-miss: the bound itself, a neighbour, or 0
    const near = [top, top + 1, els[0] - 1, els[els.length - 1] + 1, 0].filter((v) => v >= -2 && !P.test(p, v));
    x = near.length ? pick(r, near) : pick(r, range(1, top + 5).filter((v) => !P.test(p, v)));
  }
  const why: Step[] = [{ text: `A = ${P.builder(p)}` }, { text: `Its elements are ${fmt(els)}.` }];
  why.push(inside ? { text: `${x} is in the list, so ${x} ∈ A.`, ok: true } : { text: `${x} is not in the list, so ${x} ∉ A.`, ok: false });
  if (!inside && p.hi && x === p.hi.v && p.hi.strict) why.push({ text: `Careful: "x < ${x}" means ${x} itself is not included.` });
  return {
    gen: "member",
    prompt: `A is ${P.verbal(p)}. Which is true?`,
    given: [{ name: "A", text: P.builder(p) }],
    answer: { type: "choice", choices: [{ label: `${x} ∈ A`, key: "said_in" }, { label: `${x} ∉ A`, key: "said_out" }], correct: inside ? 0 : 1 },
    steps: why,
    answerText: `${x} ${inside ? "∈" : "∉"} A`,
    vars: { x: String(x) },
  };
}

// Set-builder or words -> list the elements (section 1.2)
function genBuilderToList(r: Rng, p: GenParams): Problem {
  const prop = P.randomFinite(r, 2, 7);
  const value = P.elements(prop);
  const top = prop.kind === "factor" ? prop.m! : prop.hi!.v;
  // Offer 0 as a trap for ℕ, and the boundary number itself.
  const start = prop.base === "N" && top <= 14 ? 0 : prop.base === "W" ? 0 : 1;
  let pool: number[] = range(start, top + 1);
  if (pool.length > 16) {
    const must = new Set<number>([...(value as number[]), top]);
    if (start === 0) must.add(0);
    const others = shuffle(r, pool.filter((v) => !must.has(v))).slice(0, Math.max(0, 16 - must.size));
    pool = norm([...must, ...others]) as number[];
  }
  const useVerbal = p.verbal === true || (p.verbal !== false && r() < 0.4);
  const alts: { key: string; value: SetVal }[] = [];
  if (prop.hi?.strict) alts.push({ key: "bound", value: norm([...value, ...(P.test({ ...prop, hi: { v: prop.hi.v, strict: false } }, prop.hi.v) ? [prop.hi.v] : [])]) });
  if (prop.base === "N" && P.test({ ...prop, base: "W" }, 0)) alts.push({ key: "zero", value: norm([0, ...value]) });
  const steps: Step[] = [{ text: `Test each number against the rule ${P.builder(prop)}.` }];
  for (const v of pool) {
    if (P.test(prop, v)) steps.push({ text: `${v} passes. Keep it.`, ok: true });
    else if (v === 0 && prop.base === "N") steps.push({ text: `0 is not a natural number (ℕ starts at 1).`, ok: false });
    else if (prop.hi && v === prop.hi.v && prop.hi.strict) steps.push({ text: `${v} is not less than ${v}. Leave it out.`, ok: false });
  }
  steps.push({ text: `So the set is ${fmt(value)}.` });
  return {
    gen: "builder_to_list",
    prompt: useVerbal ? `List the elements of the set of ${P.verbal(prop).replace(/^the /, "")}.` : `List the elements of **${P.builder(prop)}**.`,
    given: [],
    answer: { type: "build", value, pool: [{ items: pool }], resultName: "the set" },
    alts,
    steps,
    answerText: `${P.builder(prop)} = ${fmt(value)}`,
    vars: { bound: prop.hi ? String(prop.hi.v) : "" },
  };
}

// List -> which description fits (section 1.2)
function genListToBuilder(r: Rng): Problem {
  const correct = P.randomFinite(r, 3, 6);
  const value = P.elements(correct);
  const cands: { p: P.Prop; key: string }[] = [];
  const tryAdd = (q: P.Prop, key: string) => {
    if (!P.isFinite(q)) return;
    if (equal(P.elements(q), value)) return;
    if (cands.some((c) => P.sameProp(c.p, q))) return;
    cands.push({ p: q, key });
  };
  if (correct.hi) tryAdd({ ...correct, hi: { v: correct.hi.v, strict: !correct.hi.strict } }, "bound");
  if (correct.hi) tryAdd({ ...correct, hi: { v: correct.hi.v + (correct.kind === "mult" ? correct.m! : 2), strict: correct.hi.strict } }, "too_far");
  if (correct.kind === "even") tryAdd({ ...correct, kind: "odd" }, "parity");
  if (correct.kind === "odd") tryAdd({ ...correct, kind: "even" }, "parity");
  if (correct.kind === "mult") tryAdd({ ...correct, m: correct.m! + 1 }, "rule");
  if (correct.kind === "factor") tryAdd({ ...correct, kind: "mult", hi: { v: correct.m!, strict: false } }, "factor_multiple");
  tryAdd({ ...correct, base: correct.base === "N" ? "W" : "N" }, "base");
  for (let i = 0; cands.length < 3 && i < 30; i++) tryAdd(P.randomFinite(r, 2, 8), "rule");
  const options = shuffle(r, [{ p: correct, key: undefined as string | undefined }, ...cands.slice(0, 3)]);
  const ci = options.findIndex((o) => o.p === correct);
  const steps: Step[] = options.map((o) => ({
    text: `${P.builder(o.p)} = ${fmt(P.elements(o.p))}`,
    ok: o.p === correct,
  }));
  steps.push({ text: `Only one of them gives exactly ${fmt(value)}.` });
  return {
    gen: "list_to_builder",
    prompt: `Which set-builder form describes **${fmt(value)}**?`,
    given: [],
    answer: { type: "choice", choices: options.map((o) => ({ label: P.builder(o.p), key: o.key })), correct: ci },
    steps,
    answerText: `${fmt(value)} = ${P.builder(correct)}`,
  };
}

// Empty, finite or infinite (Definition 1.1 and the empty set)
function genSizeKind(r: Rng): Problem {
  const mode = pick(r, ["empty", "finite", "infinite", "finite", "infinite"]);
  let p: P.Prop;
  if (mode === "empty") {
    const a = int(r, 2, 12);
    p = pick(r, [
      { base: "N", kind: "any", lo: { v: a, strict: true }, hi: { v: a + 1, strict: true } },
      { base: "N", kind: "even", lo: { v: 2 * a, strict: true }, hi: { v: 2 * a + 2, strict: true } },
      { base: "N", kind: "any", hi: { v: 1, strict: true } },
      { base: "N", kind: "prime", lo: { v: 23, strict: true }, hi: { v: 29, strict: true } },
    ] as P.Prop[]);
  } else if (mode === "finite") p = P.randomFinite(r, 1, 12);
  else
    p = pick(r, [
      { base: "N", kind: "mult", m: int(r, 3, 9) },
      { base: "N", kind: "even", lo: { v: int(r, 10, 100), strict: true } },
      { base: "N", kind: "prime" },
      { base: "Z", kind: "any", hi: { v: int(r, -5, 5), strict: true } },
      { base: "W", kind: "square" },
      { base: "N", kind: "odd" },
    ] as P.Prop[]);
  const fin = P.isFinite(p);
  const els = fin ? P.elements(p) : [];
  const kind = !fin ? 2 : els.length === 0 ? 0 : 1;
  const steps: Step[] =
    kind === 2
      ? [{ text: `Start listing: ${P.firstFew(p).join(", ")}, ...` }, { text: `Nothing stops the list, so it never ends. The set is infinite.` }]
      : kind === 0
        ? [{ text: `Look for a number that fits: ${P.builder(p)}.` }, { text: `No number passes every condition, so the set has no elements. It is the empty set ∅.` }]
        : [{ text: `List it: ${fmt(els)}.` }, { text: `It has ${els.length} element${els.length === 1 ? "" : "s"}, a number you can count to. The set is finite.` }];
  return {
    gen: "size_kind",
    prompt: `What kind of set is **${P.builder(p)}**?`,
    given: [],
    answer: {
      type: "choice",
      choices: [{ label: "Empty (∅)", key: "said_empty" }, { label: "Finite, not empty", key: "said_finite" }, { label: "Infinite", key: "said_infinite" }],
      correct: kind,
    },
    steps,
    answerText: ["It is the empty set.", `It is finite: ${fmt(els)}.`, "It is infinite."][kind],
  };
}

// Equal, equivalent or neither (Definitions 1.2, 1.3)
function genEqualEquiv(r: Rng): Problem {
  const mode = pick(r, [0, 1, 1, 2]);
  const n = int(r, 3, 5);
  const words = shuffle(r, ["red", "blue", "green", "black", "white", "gold"]);
  const nums = shuffle(r, range(1, 12));
  let A: SetVal, B: SetVal, showA: Elem[], showB: Elem[];
  if (mode === 0) {
    A = norm(nums.slice(0, n));
    showA = shuffle(r, A);
    showB = shuffle(r, A);
    B = A;
  } else if (mode === 1) {
    A = norm(nums.slice(0, n));
    B = r() < 0.5 ? norm(words.slice(0, n)) : norm(nums.slice(n, 2 * n));
    showA = shuffle(r, A);
    showB = shuffle(r, B);
  } else {
    A = norm(nums.slice(0, n));
    B = norm(nums.slice(n - 1, 2 * n + 1)); // shares one, different size
    showA = shuffle(r, A);
    showB = shuffle(r, B);
  }
  const eq = equal(A, B), same = A.length === B.length;
  const correct = eq ? 0 : same ? 1 : 2;
  const steps: Step[] = [
    { text: `Same elements? ${eq ? "Yes, only the order is different. Order does not matter in a set." : "No."}`, ok: eq },
    { text: `Same number of elements? n(A) = ${A.length}, n(B) = ${B.length}. ${same ? "Yes." : "No."}`, ok: same },
    { text: eq ? "Equal sets are always equivalent too, but the best answer is equal." : same ? "Same size but different elements: equivalent, not equal." : "Different elements and different sizes: neither." },
  ];
  return {
    gen: "equal_equiv",
    prompt: `A = {${showA.join(", ")}} and B = {${showB.join(", ")}}. Which is the best description?`,
    given: [],
    answer: {
      type: "choice",
      choices: [{ label: "A = B (equal)", key: "said_equal" }, { label: "A ↔ B (equivalent, not equal)", key: "said_equiv" }, { label: "Neither", key: "said_neither" }],
      correct,
    },
    steps,
    answerText: ["A = B", "A ↔ B", "neither equal nor equivalent"][correct],
  };
}

// Subset relations (Definitions 1.5, 1.6)
function genSubsetRel(r: Rng): Problem {
  const mode = pick(r, [0, 1, 2, 3]);
  const base = norm(shuffle(r, range(1, 12)).slice(0, int(r, 3, 5)));
  let A: SetVal, B: SetVal;
  if (mode === 0) { A = norm(base.slice(0, base.length - 1)); B = base; }
  else if (mode === 1) { A = base; B = norm(base.slice(1)); }
  else if (mode === 2) { A = base; B = base; }
  else { A = base; B = norm([...base.slice(1), pick(r, range(13, 20))]); }
  const correct = properSubsetOf(A, B) ? 0 : properSubsetOf(B, A) ? 1 : equal(A, B) ? 2 : 3;
  const missingA = diff(A, B), missingB = diff(B, A);
  const steps: Step[] = [
    { text: `Is every element of A in B? ${missingA.length ? `No, ${fmt(missingA)} is not.` : "Yes."}`, ok: subsetOf(A, B) },
    { text: `Is every element of B in A? ${missingB.length ? `No, ${fmt(missingB)} is not.` : "Yes."}`, ok: subsetOf(B, A) },
    { text: ["So A ⊆ B, and A ≠ B: A is a proper subset, A ⊂ B.", "So B ⊆ A, and B ≠ A: B ⊂ A.", "Each is inside the other, so A = B. (A ⊆ B is true, but A ⊂ B is not.)", "Neither one fits inside the other."][correct] },
  ];
  return {
    gen: "subset_rel",
    prompt: `A = ${fmt(A)} and B = ${fmt(B)}. Which is true?`,
    given: [],
    visual: { type: "venn", sets: ["A", "B"], env: { A, B } },
    answer: {
      type: "choice",
      choices: [{ label: "A ⊂ B", key: "said_a_in_b" }, { label: "B ⊂ A", key: "said_b_in_a" }, { label: "A = B", key: "said_equal" }, { label: "None of these", key: "said_none" }],
      correct,
    },
    steps,
    answerText: ["A ⊂ B", "B ⊂ A", "A = B", "Neither is a subset of the other"][correct],
  };
}

// Number of subsets (2ⁿ) and proper subsets (2ⁿ − 1)
function genSubsetCount(r: Rng, p: GenParams): Problem {
  const n = int(r, ...((p.n as [number, number]) ?? [1, 4]));
  const proper = p.proper === "random" ? r() < 0.5 : p.proper === true;
  const S = norm(shuffle(r, ["a", "b", "c", "d", "e", "f"]).slice(0, n));
  const total = 2 ** n, value = proper ? total - 1 : total;
  const steps: Step[] = [];
  if (n <= 3) {
    const subs = allSubsets(S);
    steps.push({ text: `List them, smallest first: ${subs.map((s) => (s.length ? fmt(s) : "∅")).join(", ")}.` });
    steps.push({ text: `That is ${total} subsets. With ${n} element${n === 1 ? "" : "s"}, 2${sup(n)} = ${total}.` });
  } else {
    steps.push({ text: `Each element is either in a subset or not: 2 choices each.` });
    steps.push({ text: `${n} elements give 2 × 2 × ... = 2${sup(n)} = ${total} subsets.` });
  }
  if (proper) steps.push({ text: `A proper subset cannot be the whole set ${fmt(S)}. Take it away: ${total} − 1 = ${value}.` });
  const alts = [
    { key: "doubled", value: 2 * n },
    { key: "squared", value: n * n },
    { key: proper ? "forgot_minus_one" : "minus_one", value: proper ? total : total - 1 },
  ].filter((a) => a.value !== value);
  return {
    gen: "subset_count",
    prompt: `How many ${proper ? "**proper** subsets" : "subsets"} does **${fmt(S)}** have?`,
    given: [],
    answer: { type: "number", value, alts },
    steps,
    answerText: `${value} ${proper ? "proper subsets" : "subsets"}`,
    vars: { n: String(n), total: String(total) },
  };
}

const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const sup = (n: number) => String(n).split("").map((d) => SUP[+d]).join("");

// Counting with n(A ∪ B) = n(A) + n(B) − n(A ∩ B) (section 1.5)
interface Story { text: string; a: string; b: string }
function genCountUnion(r: Rng, p: GenParams): Problem {
  const mode = (Array.isArray(p.mode) ? pick(r, p.mode as string[]) : (p.mode as string)) ?? "find_both";
  const both = int(r, 2, 15), aOnly = int(r, 3, 25), bOnly = int(r, 3, 25);
  const a = aOnly + both, b = bOnly + both, uni = a + b - both;
  const neither = mode === "neither" ? int(r, 2, 12) : 0;
  const total = uni + neither;
  const stories = (p.stories as Story[]) ?? [];
  const st = stories.length ? pick(r, stories) : { text: "", a: "A", b: "B" };
  const fill = (s: string) => s.replace(/\{total\}/g, String(total)).replace(/\{a\}/g, String(a)).replace(/\{b\}/g, String(b)).replace(/\{both\}/g, String(both)).replace(/\{union\}/g, String(uni));
  let prompt: string, value: number, alts: { key: string; value: number }[], steps: Step[], answerText: string;
  const hide: ("aOnly" | "both" | "bOnly" | "neither")[] = ["aOnly", "both", "bOnly"];
  if (mode === "find_union") {
    prompt = `n(A) = ${a}, n(B) = ${b} and n(A ∩ B) = ${both}. Find **n(A ∪ B)**.`;
    value = uni;
    alts = [{ key: "no_subtract", value: a + b }, { key: "subtracted_twice", value: a + b - 2 * both }];
    steps = [{ text: `n(A ∪ B) = n(A) + n(B) − n(A ∩ B)` }, { text: `= ${a} + ${b} − ${both}` }, { text: `= ${uni}. The ${both} shared elements were counted twice, so we take them away once.` }];
    answerText = `n(A ∪ B) = ${uni}`;
  } else if (mode === "find_both") {
    prompt = `n(A) = ${a}, n(B) = ${b} and n(A ∪ B) = ${uni}. Find **n(A ∩ B)**.`;
    value = both;
    alts = [{ key: "no_subtract", value: a + b }, { key: "wrong_way", value: uni - a - b }];
    steps = [{ text: `n(A ∪ B) = n(A) + n(B) − n(A ∩ B)` }, { text: `${uni} = ${a} + ${b} − n(A ∩ B)` }, { text: `${uni} = ${a + b} − n(A ∩ B)` }, { text: `n(A ∩ B) = ${a + b} − ${uni} = ${both}` }];
    answerText = `n(A ∩ B) = ${both}`;
  } else if (mode === "survey") {
    prompt = fill(st.text || `In a group of {total}, {a} like A and {b} like B. Everyone likes at least one. How many like **both**?`);
    value = both;
    alts = [{ key: "no_subtract", value: a + b }, { key: "wrong_way", value: total - a - b }, { key: "only_one", value: aOnly + bOnly }];
    steps = [
      { text: `Everyone likes at least one, so n(A ∪ B) = ${total}.` },
      { text: `${st.a} plus ${st.b}: ${a} + ${b} = ${a + b}. That is more than ${total}, because people who like both were counted twice.` },
      { text: `Both = ${a + b} − ${total} = ${both}.` },
    ];
    answerText = `${both} like both`;
  } else {
    prompt = fill(st.text || `In a group of {total}, {a} like A, {b} like B and {both} like both. How many like **neither**?`);
    value = neither;
    hide.push("neither");
    alts = [{ key: "forgot_both", value: total - a - b }, { key: "only_one", value: aOnly + bOnly }];
    steps = [
      { text: `First find how many like at least one: ${a} + ${b} − ${both} = ${uni}.` },
      { text: `Neither = everyone − at least one = ${total} − ${uni} = ${neither}.` },
    ];
    answerText = `${neither} like neither`;
  }
  return {
    gen: "count_union",
    prompt,
    given: [],
    visual: { type: "venn_count", labels: [st.a, st.b], aOnly, both, bOnly, neither: mode === "neither" ? neither : undefined, hide },
    answer: { type: "number", value, alts },
    steps,
    answerText,
    vars: { a: String(a), b: String(b), both: String(both), total: String(total) },
  };
}

// Questions whose answer is a judgement, not a calculation (e.g. "is this collection
// well-defined?"). The answers are written in the content pack and reviewed by a person.
interface BankItem { text: string; choices?: string[]; correct: number; why: string }
function genBank(r: Rng, p: GenParams): Problem {
  const items = p.items as BankItem[];
  const choices = (p.choices as string[]) ?? ["Yes", "No"];
  const it = pick(r, items);
  const cs = it.choices ?? choices;
  return {
    gen: "bank",
    prompt: (p.prompt as string)?.replace("{text}", it.text) ?? it.text,
    given: [],
    answer: { type: "choice", choices: cs.map((c) => ({ label: c })), correct: it.correct },
    steps: [{ text: it.why }],
    answerText: cs[it.correct],
  };
}

export const GENERATORS: Record<string, (r: Rng, p: GenParams) => Problem> = {
  ...NUMBER_GENERATORS,
  ...ALGEBRA_GENERATORS,
  ...GEOMETRY_GENERATORS,
  ...MORE_GENERATORS,
  sets: genSets,
  cartesian: genCartesian,
  cartesian_count: (r) => genCartesianCount(r),
  member: (r) => genMember(r),
  builder_to_list: genBuilderToList,
  list_to_builder: (r) => genListToBuilder(r),
  size_kind: (r) => genSizeKind(r),
  equal_equiv: (r) => genEqualEquiv(r),
  subset_rel: (r) => genSubsetRel(r),
  subset_count: genSubsetCount,
  count_union: genCountUnion,
  bank: genBank,
};

export function makeProblem(p: GenParams, rng: Rng = makeRng()): Problem {
  const g = GENERATORS[p.gen];
  if (!g) throw new Error(`unknown generator ${p.gen}`);
  const prob = g(rng, p);
  // A "wrong answer pattern" that happens to equal the right answer this time is not a mistake.
  if (prob.alts) prob.alts = prob.alts.filter((a) => prob.answer.type !== "build" || !equal(a.value, prob.answer.value));
  if (prob.answer.type === "fields") {
    const want = prob.answer.fields.map((f) => f.value).join();
    prob.answer.alts = prob.answer.alts.filter((a) => a.values.join() !== want);
  }
  if (prob.answer.type === "number") {
    const v = prob.answer.value;
    const seen = new Set<number>();
    const tol = prob.answer.tol ?? 1e-9;
    prob.answer.alts = prob.answer.alts.filter((a) => Number.isFinite(a.value) && Math.abs(a.value - v) > tol && !seen.has(a.value) && (seen.add(a.value), true));
  }
  return prob;
}
