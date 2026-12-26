// Works out WHY an answer is wrong, so the lesson can say something useful.

import { diff, equal, evaluate, norm, type Elem } from "./sets";
import type { Problem } from "./problems";

export interface Misconception { id: string; detect: string; say: string }

export type Response =
  | { type: "build"; items: Elem[] } // may hold repeats: the student can tap a shared element twice
  | { type: "choice"; index: number }
  | { type: "number"; value: number };

export interface Verdict { correct: boolean; message?: string; misconception?: string }

const list = (xs: Elem[]) => (xs.length === 1 ? String(xs[0]) : xs.slice(0, -1).join(", ") + " and " + xs[xs.length - 1]);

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

  if (p.answer.type === "number" && r.type === "number") {
    if (r.value === p.answer.value) return { correct: true };
    for (const m of ms) {
      if (!m.detect.startsWith("num:")) continue;
      const alt = p.answer.alts.find((a) => a.key === m.detect.slice(4));
      if (alt && alt.value === r.value) return say(m);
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
