// Works out WHY an answer is wrong, so the lesson can say something useful.

import { diff, equal, evaluate, norm, type Elem } from "./sets";
import type { Problem } from "./problems";

export interface Misconception { id: string; detect: string; say: string }

export type Response =
  | { type: "build"; items: Elem[] } // may hold repeats: the student can tap a shared element twice
  | { type: "choice"; index: number }
  | { type: "number"; value: number; text?: string }
  | { type: "fields"; values: number[] };

export interface Verdict { correct: boolean; message?: string; misconception?: string }

const list = (xs: Elem[]) => (xs.length === 1 ? String(xs[0]) : xs.slice(0, -1).join(", ") + " and " + xs[xs.length - 1]);

export const close = (a: number, b: number) => Number.isFinite(b) && Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a));

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
function isSimplest(text: string): boolean {
  const m = text.replace(/\s+/g, "").match(/^-?(\d+)\/(\d+)$/);
  return !m || gcd(+m[1], +m[2]) === 1;
}

/** Reads what a student typed: "-3", "3/4", "1 1/2", "0.75", "2,574". NaN if it can't. */
export function parseNumber(s: string): number {
  const t = s.trim().replace(/,/g, "").replace(/−/g, "-");
  if (!t) return NaN;
  let m = t.match(/^(-?)(\d+)\s+(\d+)\/(\d+)$/);
  if (m) return (m[1] ? -1 : 1) * (+m[2] + +m[3] / +m[4]);
  m = t.match(/^(-?\d+(?:\.\d+)?)\s*\/\s*(-?\d+(?:\.\d+)?)$/);
  if (m) return +m[2] === 0 ? NaN : +m[1] / +m[2];
  return /^-?(\d+\.?\d*|\.\d+)(e-?\d+)?$/i.test(t) ? +t : NaN;
}

export function fill(text: string, vars: Record<string, string> = {}): string {
  return text.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
}

export function diagnose(p: Problem, r: Response, ms: Misconception[] = []): Verdict {
  const vars = { ...(p.vars ?? {}) };
  const say = (m: Misconception, extra: Record<string, string> = {}): Verdict => ({
    correct: false,
    misconception: m.id,
    message: fill(m.say, { ...vars, ...extra }),
  });

  if (p.answer.type === "choice" && r.type === "choice") {
    if (r.index === p.answer.correct) return { correct: true };
    const key = p.answer.choices[r.index]?.key;
    for (const m of ms) if (key && m.detect === `pick:${key}`) return say(m);
    return { correct: false };
  }

  if (p.answer.type === "fields" && r.type === "fields") {
    const f = p.answer.fields;
    if (f.every((x, i) => close(x.value, r.values[i]))) return { correct: true };
    for (const m of ms) {
      if (!m.detect.startsWith("fields:")) continue;
      const alt = p.answer.alts.find((a) => a.key === m.detect.slice(7));
      if (alt && alt.values.every((v, i) => close(v, r.values[i]))) return say(m);
    }
    const wrong = f.filter((x, i) => !close(x.value, r.values[i])).map((x) => x.label);
    return { correct: false, message: `Check ${wrong.join(" and ")}.` };
  }

  if (p.answer.type === "number" && r.type === "number") {
    const near = (x: number, y: number) => (p.answer.type === "number" && p.answer.tol ? Number.isFinite(y) && Math.abs(x - y) <= p.answer.tol : close(x, y));
    if (near(p.answer.value, r.value)) {
      if (p.answer.simplest && r.text && !isSimplest(r.text))
        return { correct: false, misconception: "not_simplest", message: "Right value, but write it in simplest form: divide the top and bottom by their greatest common factor." };
      return { correct: true };
    }
    for (const m of ms) {
      if (!m.detect.startsWith("num:")) continue;
      const alt = p.answer.alts.find((a) => a.key === m.detect.slice(4));
      if (alt && near(alt.value, r.value)) return say(m);
    }
    return { correct: false, message: r.value > p.answer.value ? "That's too many." : "That's too few." };
  }

  if (p.answer.type === "build" && r.type === "build") {
    const want = p.answer.value;
    const got = norm(r.items);
    const dups = norm(r.items.filter((x, i) => r.items.indexOf(x) !== i));
    if (equal(got, want) && dups.length === 0) return { correct: true };
    const missing = diff(want, got), extra = diff(got, want);
    for (const m of ms) {
      const d = m.detect;
      if (d === "duplicates" && dups.length) return say(m, { x: list(dups) });
      if (d.startsWith("equals:") && p.env && dups.length === 0) {
        try {
          const v = evaluate(d.slice(7), p.env);
          if (equal(got, v) && !equal(v, want)) return say(m);
        } catch { /* expression needs a set this problem doesn't have */ }
      }
      if (d === "equals_one_side" && p.env) {
        for (const side of ["A", "B"])
          if (p.env[side] && equal(got, p.env[side]) && !equal(p.env[side], want)) return say(m, { side });
      }
      if (d.startsWith("alt:")) {
        const alt = p.alts?.find((a) => a.key === d.slice(4));
        if (alt && equal(got, alt.value) && !equal(alt.value, want)) return say(m);
      }
      if (d === "missing" && missing.length && !extra.length) return say(m, { x: list(missing) });
      if (d === "extra" && extra.length && !missing.length) return say(m, { x: list(extra) });
    }
    if (dups.length) return { correct: false, message: `You picked ${list(dups)} more than once. A set lists each element only once.` };
    if (got.length === 0) return { correct: false, message: "Your answer is empty. Is there really nothing that fits?" };
    const bits: string[] = [];
    if (missing.length) bits.push(`${list(missing)} should be in it`);
    if (extra.length) bits.push(`${list(extra)} should not`);
    return { correct: false, message: `Not quite: ${bits.join(", and ")}.` };
  }
  return { correct: false };
}
