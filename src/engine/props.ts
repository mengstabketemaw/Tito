// Number-set descriptions ("the even natural numbers less than 12") that the app can
// read aloud, write in set-builder form, and compute. Used for sections 1.1 to 1.3.

import { norm, type SetVal } from "./sets";
import { int, pick, type Rng } from "./rng";

export type Base = "N" | "W" | "Z";
export type Kind = "any" | "even" | "odd" | "mult" | "factor" | "prime" | "square";

export interface Bound { v: number; strict: boolean }
export interface Prop {
  base: Base;
  kind: Kind;
  m?: number; // for mult (multiples of m) and factor (factors of m)
  lo?: Bound; // x > v (strict) or x ≥ v
  hi?: Bound; // x < v (strict) or x ≤ v
}

export const BASE_SYM: Record<Base, string> = { N: "ℕ", W: "𝕎", Z: "ℤ" };
const BASE_WORD: Record<Base, string> = { N: "natural numbers", W: "whole numbers", Z: "integers" };
const BASE_START: Record<Base, number> = { N: 1, W: 0, Z: -Infinity };

const isPrime = (n: number) => {
  if (n < 2) return false;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return true;
};

export function test(p: Prop, x: number): boolean {
  if (!Number.isInteger(x) || x < BASE_START[p.base]) return false;
  if (p.lo && (p.lo.strict ? !(x > p.lo.v) : !(x >= p.lo.v))) return false;
  if (p.hi && (p.hi.strict ? !(x < p.hi.v) : !(x <= p.hi.v))) return false;
  switch (p.kind) {
    case "any": return true;
    case "even": return x % 2 === 0;
    case "odd": return Math.abs(x % 2) === 1;
    case "mult": return x % p.m! === 0;
    case "factor": return x > 0 && p.m! % x === 0;
    case "prime": return isPrime(x);
    case "square": return x >= 0 && Number.isInteger(Math.sqrt(x));
  }
}

/** True when the set has a definite number of elements. */
export function isFinite(p: Prop): boolean {
  if (p.kind === "factor") return true;
  if (!p.hi) return false;
  if (p.base === "Z" && !p.lo) return p.kind === "square"; // negative side runs forever
  return true;
}

/** The elements, for finite sets only. */
export function elements(p: Prop): SetVal {
  if (!isFinite(p)) throw new Error("infinite set");
  const top = p.kind === "factor" ? p.m! : p.hi!.v;
  const bottom = p.lo ? p.lo.v : p.base === "Z" ? (p.kind === "square" ? 0 : -50) : BASE_START[p.base];
  const out: number[] = [];
  for (let x = bottom; x <= top; x++) if (test(p, x)) out.push(x);
  return norm(out);
}

/** First few elements, for describing infinite sets: {2, 4, 6, ...} */
export function firstFew(p: Prop, k = 4): number[] {
  const out: number[] = [];
  const start = p.lo ? p.lo.v : p.base === "Z" ? 0 : BASE_START[p.base];
  for (let x = start; out.length < k && x < start + 500; x++) if (test(p, x)) out.push(x);
  return out;
}

const kindWord = (p: Prop) => {
  switch (p.kind) {
    case "any": return BASE_WORD[p.base];
    case "even": return `even ${BASE_WORD[p.base]}`;
    case "odd": return `odd ${BASE_WORD[p.base]}`;
    case "mult": return `multiples of ${p.m}${p.base === "N" ? "" : ` (${BASE_WORD[p.base]})`}`;
    case "factor": return `factors of ${p.m}`;
    case "prime": return "prime numbers";
    case "square": return "perfect squares";
  }
};

/** Verbal method: "the even natural numbers less than 12". */
export function verbal(p: Prop): string {
  let s = `the ${kindWord(p)}`;
  if (p.lo && p.hi) {
    s += ` ${p.lo.strict ? "greater than" : "from"} ${p.lo.v} ${p.hi.strict ? "and less than" : p.lo.strict ? "and up to" : "to"} ${p.hi.v}`;
  } else if (p.hi) s += ` ${p.hi.strict ? "less than" : "up to"} ${p.hi.v}`;
  else if (p.lo) s += ` ${p.lo.strict ? "greater than" : "from"} ${p.lo.v}${p.lo.strict ? "" : " on"}`;
  return s;
}

/** Set-builder method: {x | x ∈ ℕ, x is even, x < 12} */
export function builder(p: Prop): string {
  const parts = [`x ∈ ${BASE_SYM[p.base]}`];
  if (p.kind === "even") parts.push("x is even");
  if (p.kind === "odd") parts.push("x is odd");
  if (p.kind === "mult") parts.push(`x is a multiple of ${p.m}`);
  if (p.kind === "factor") parts.push(`x is a factor of ${p.m}`);
  if (p.kind === "prime") parts.push("x is prime");
  if (p.kind === "square") parts.push("x is a perfect square");
  if (p.lo && p.hi) parts.push(`${p.lo.v} ${p.lo.strict ? "<" : "≤"} x ${p.hi.strict ? "<" : "≤"} ${p.hi.v}`);
  else if (p.lo) parts.push(`x ${p.lo.strict ? ">" : "≥"} ${p.lo.v}`);
  else if (p.hi) parts.push(`x ${p.hi.strict ? "<" : "≤"} ${p.hi.v}`);
  return `{x | ${parts.join(", ")}}`;
}

export const sameProp = (a: Prop, b: Prop) => JSON.stringify(a) === JSON.stringify(b);

/** A random finite property with between minSize and maxSize elements. */
export function randomFinite(r: Rng, minSize = 3, maxSize = 7): Prop {
  for (let tries = 0; tries < 200; tries++) {
    const kind = pick(r, ["any", "even", "odd", "mult", "factor", "prime", "square", "any", "even", "mult"] as Kind[]);
    const base: Base = kind === "any" && r() < 0.3 ? "W" : r() < 0.15 && kind !== "factor" && kind !== "prime" && kind !== "square" ? "W" : "N";
    let p: Prop;
    if (kind === "factor") p = { base: "N", kind, m: pick(r, [6, 8, 10, 12, 15, 16, 18, 20, 24, 28, 30]) };
    else {
      p = { base, kind, hi: { v: int(r, 6, kind === "square" ? 50 : kind === "mult" ? 40 : 20), strict: r() < 0.6 } };
      if (kind === "mult") p.m = pick(r, [3, 4, 5, 6]);
      if (kind === "any" && r() < 0.5) p.lo = { v: int(r, 1, 5), strict: r() < 0.6 };
    }
    const n = elements(p).length;
    if (n >= minSize && n <= maxSize) return p;
  }
  return { base: "N", kind: "even", hi: { v: 10, strict: false } };
}
