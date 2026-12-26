// Generators for Unit 2, The Number System. Every answer and every step is computed.

import type { Choice, GenParams, Problem, Step } from "./problems";
import { int, pick, shuffle, range, type Rng } from "./rng";

// ---------------------------------------------------------------------------
// helpers

export const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
export const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
export const sup = (n: number) => (n < 0 ? "⁻" : "") + String(Math.abs(n)).split("").map((d) => SUP[+d]).join("");

export function factorize(n: number): [number, number][] {
  const out: [number, number][] = [];
  for (let p = 2; p * p <= n; p++) {
    let k = 0;
    while (n % p === 0) { n /= p; k++; }
    if (k) out.push([p, k]);
  }
  if (n > 1) out.push([n, 1]);
  return out;
}
export const showFactors = (f: [number, number][]) => f.map(([p, k]) => (k > 1 ? `${p}${sup(k)}` : `${p}`)).join(" × ");
export const isPrime = (n: number) => n > 1 && factorize(n).length === 1 && factorize(n)[0][1] === 1;

export function frac(n: number, d: number): string {
  if (d < 0) { n = -n; d = -d; }
  const g = gcd(n, d);
  n /= g; d /= g;
  return d === 1 ? `${n}` : `${n}/${d}`;
}

/** Decimal expansion of n/d with the repeating block marked: 1/6 -> 0.1(6) shown as 0.16̄ */
export function decimal(n: number, d: number): { text: string; repeating: boolean } {
  const neg = n * d < 0;
  n = Math.abs(n); d = Math.abs(d);
  const whole = Math.floor(n / d);
  let r = n % d;
  const digits: number[] = [];
  const seen = new Map<number, number>();
  while (r && !seen.has(r) && digits.length < 60) {
    seen.set(r, digits.length);
    r *= 10;
    digits.push(Math.floor(r / d));
    r %= d;
  }
  const sign = neg ? "-" : "";
  if (!r) return { text: `${sign}${whole}${digits.length ? "." + digits.join("") : ""}`, repeating: false };
  const at = seen.get(r)!;
  const fixed = digits.slice(0, at).join("");
  const rep = digits.slice(at).map((x) => `${x}\u0305`).join("");
  return { text: `${sign}${whole}.${fixed}${rep}`, repeating: true };
}

const roundTo = (x: number, dp: number) => Math.round((x + Number.EPSILON * Math.sign(x)) * 10 ** dp) / 10 ** dp;

// ---------------------------------------------------------------------------
// 2.1 natural numbers and integers

function genDivisionLemma(r: Rng): Problem {
  const b = int(r, 3, 16);
  const a = pick(r, [int(r, 10, 200), int(r, 200, 3000), int(r, 0, b - 1)]);
  const q = Math.floor(a / b), rem = a % b;
  return {
    gen: "division_lemma",
    prompt: `Divide **${a}** by **${b}**. Find the quotient q and the remainder r, so that ${a} = ${b}q + r with 0 ≤ r < ${b}.`,
    given: [],
    answer: { type: "fields", fields: [{ label: "q", value: q, before: "q =" }, { label: "r", value: rem, before: "r =" }], alts: [{ key: "swapped", values: [rem, q] }] },
    steps: [
      { text: `How many whole ${b}s fit in ${a}? ${b} × ${q} = ${b * q}${q + 1 ? `, and ${b} × ${q + 1} = ${b * (q + 1)} is too big` : ""}.` },
      { text: `So q = ${q}. What is left: r = ${a} − ${b * q} = ${rem}.` },
      { text: `Check: ${b} × ${q} + ${rem} = ${a}, and ${rem} < ${b}.` },
    ],
    answerText: `${a} = ${b} × ${q} + ${rem}, so q = ${q} and r = ${rem}`,
  };
}

function genPrimeComposite(r: Rng): Problem {
  const n = pick(r, [1, pick(r, [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97]), int(r, 4, 99), int(r, 4, 99), pick(r, [51, 57, 91, 87, 49, 77, 39, 93])]);
  const correct = n === 1 ? 2 : isPrime(n) ? 0 : 1;
  const f = n > 1 ? factorize(n) : [];
  const small = f.length ? f[0][0] : 0;
  const steps: Step[] =
    n === 1 ? [{ text: "1 has only one factor (itself). A prime needs exactly two different factors, so 1 is neither prime nor composite." }]
    : correct === 0 ? [{ text: `Try dividing ${n} by the primes up to √${n} ≈ ${Math.sqrt(n).toFixed(1)}: ${range(2, Math.floor(Math.sqrt(n))).filter(isPrime).join(", ") || "none"}.` }, { text: `None of them divides ${n}, so its only factors are 1 and ${n}. It is prime.` }]
    : [{ text: `${n} = ${small} × ${n / small}.` }, { text: `So ${n} has a factor other than 1 and itself. It is composite.` }];
  return {
    gen: "prime_composite",
    prompt: `Is **${n}** prime, composite, or neither?`,
    given: [],
    answer: { type: "choice", choices: [{ label: "Prime", key: "said_prime" }, { label: "Composite", key: "said_composite" }, { label: "Neither", key: "said_neither" }], correct },
    steps,
    answerText: ["prime", "composite", "neither prime nor composite"][correct],
    vars: { n: String(n), f: small ? `${small} × ${n / small}` : "" },
  };
}

const DIV_RULES: Record<number, (n: number) => string> = {
  2: (n) => `last digit ${n % 10} is ${n % 2 ? "odd" : "even"}`,
  3: (n) => `digit sum ${digitSum(n)} ${digitSum(n) % 3 ? "is not" : "is"} divisible by 3`,
  4: (n) => `last two digits ${String(n % 100).padStart(2, "0")} ${(n % 100) % 4 ? "are not" : "are"} divisible by 4`,
  5: (n) => `last digit ${n % 10} ${n % 5 ? "is not" : "is"} 0 or 5`,
  6: (n) => `${n % 2 === 0 && digitSum(n) % 3 === 0 ? "it passes" : "it does not pass"} the tests for both 2 and 3`,
  8: (n) => `last three digits ${String(n % 1000).padStart(3, "0")} ${(n % 1000) % 8 ? "are not" : "are"} divisible by 8`,
  9: (n) => `digit sum ${digitSum(n)} ${digitSum(n) % 9 ? "is not" : "is"} divisible by 9`,
  10: (n) => `last digit ${n % 10} ${n % 10 ? "is not" : "is"} 0`,
};
const digitSum = (n: number) => String(n).split("").reduce((s, d) => s + +d, 0);

function genDivisibility(r: Rng): Problem {
  const divs = [2, 3, 4, 5, 6, 8, 9, 10];
  const n = r() < 0.2 ? int(r, 100, 9999) : int(r, 10, 999) * pick(r, [4, 5, 6, 8, 9, 10, 12, 15, 18, 24, 36]);
  const value = divs.filter((d) => n % d === 0);
  return {
    gen: "divisibility",
    prompt: `Which of these numbers divide **${n.toLocaleString("en")}** exactly? Use the divisibility tests, not long division.`,
    given: [],
    answer: { type: "build", value, pool: [{ items: divs }], resultName: "divides" },
    steps: divs.map((d) => ({ text: `${d}: ${DIV_RULES[d](n)}.`, ok: n % d === 0 })),
    answerText: value.length ? `${n} is divisible by ${value.join(", ")}` : `none of them divide ${n}`,
  };
}

function genPrimeFactorization(r: Rng): Problem {
  const primes = [2, 3, 5, 7];
  let n = 1, f: number[] = [];
  do {
    f = primes.map((p) => (p === 2 ? int(r, 0, 4) : p === 3 ? int(r, 0, 3) : int(r, 0, 1)));
    n = f.reduce((s, k, i) => s * primes[i] ** k, 1);
  } while (n < 12 || n > 2000 || f.filter(Boolean).length < 2);
  const steps: Step[] = [];
  let m = n;
  for (const p of primes) while (m % p === 0) { steps.push({ text: `${m} ÷ ${p} = ${m / p}` }); m /= p; }
  steps.push({ text: `So ${n} = ${showFactors(factorize(n))}.` });
  return {
    gen: "prime_factorization",
    prompt: `Write **${n}** as a product of primes: ${n} = 2ᵃ × 3ᵇ × 5ᶜ × 7ᵈ. Put 0 for a prime that doesn't appear.`,
    given: [],
    answer: { type: "fields", fields: primes.map((p, i) => ({ label: ["a", "b", "c", "d"][i], value: f[i], before: `${p}^` })), alts: [] },
    steps,
    answerText: `${n} = ${showFactors(factorize(n))}`,
  };
}

function genGcfLcm(r: Rng, p: GenParams): Problem {
  const what = (p.what as string) === "lcm" ? "lcm" : (p.what as string) === "gcf" ? "gcf" : pick(r, ["gcf", "lcm"]);
  const three = r() < 0.3;
  const base = pick(r, [2, 3, 4, 6, 5, 12]);
  let uniq: number[] = [];
  while (uniq.length < 2) {
    const nums = shuffle(r, [2, 3, 4, 5, 6, 7, 9]).slice(0, three ? 3 : 2).map((k) => k * base * (r() < 0.3 ? 2 : 1));
    uniq = [...new Set(nums)].sort((a, b) => a - b);
  }
  const g = uniq.reduce(gcd), l = uniq.reduce(lcm);
  const prod = uniq.reduce((a, b) => a * b, 1);
  const steps: Step[] = uniq.map((x) => ({ text: `${x} = ${showFactors(factorize(x))}` }));
  steps.push(what === "gcf"
    ? { text: `GCF: take the primes that all of them share, each with its **smallest** power: ${showFactors(factorize(g)) || "1"} = ${g}.` }
    : { text: `LCM: take every prime that appears, each with its **biggest** power: ${showFactors(factorize(l))} = ${l}.` });
  const value = what === "gcf" ? g : l;
  return {
    gen: "gcf_lcm",
    prompt: `Find the **${what === "gcf" ? "GCF" : "LCM"}** of ${uniq.join(", ")}.`,
    given: [],
    answer: { type: "number", value, alts: [{ key: "swapped", value: what === "gcf" ? l : g }, { key: "product", value: prod }, { key: "smallest", value: uniq[0] }] },
    steps,
    answerText: `${what === "gcf" ? "GCF" : "LCM"}(${uniq.join(", ")}) = ${value}`,
    vars: { other: what === "gcf" ? "LCM" : "GCF" },
  };
}

interface Story { text: string; what: "gcf" | "lcm" }
function genGcfLcmWord(r: Rng, p: GenParams): Problem {
  const st = pick(r, p.stories as Story[]);
  const base = pick(r, [3, 4, 5, 6, 8, 10, 12]);
  const [x, y] = shuffle(r, [2, 3, 5, 7]).slice(0, 2).map((k) => k * base);
  const value = st.what === "gcf" ? gcd(x, y) : lcm(x, y);
  return {
    gen: "gcf_lcm_word",
    prompt: st.text.replace(/\{a\}/g, String(x)).replace(/\{b\}/g, String(y)),
    given: [],
    answer: { type: "number", value, alts: [{ key: "swapped", value: st.what === "gcf" ? lcm(x, y) : gcd(x, y) }, { key: "product", value: x * y }] },
    steps: [
      { text: st.what === "gcf" ? `You want the biggest equal size that fits both exactly: that is the GCF.` : `You want the first time both happen together: that is the LCM.` },
      { text: `${x} = ${showFactors(factorize(x))}, ${y} = ${showFactors(factorize(y))}` },
      { text: `${st.what === "gcf" ? "GCF" : "LCM"}(${x}, ${y}) = ${value}` },
    ],
    answerText: String(value),
  };
}

// ---------------------------------------------------------------------------
// 2.2 rational numbers

function genFractionToDecimal(r: Rng): Problem {
  const d = pick(r, [3, 6, 7, 9, 11, 12, 15, 4, 8, 20, 25, 16, 40]);
  let n = int(r, 1, d * 2);
  while (gcd(n, d) !== 1) n++;
  const right = decimal(n, d);
  const fakes = new Set<string>();
  const wrong: Choice[] = [];
  const add = (t: string, key: string) => { if (t !== right.text && !fakes.has(t)) { fakes.add(t); wrong.push({ label: t, key }); } };
  const plainDigits = (n / d).toFixed(3).replace(/0+$/, "");
  if (right.repeating) add(plainDigits, "cut_off");
  if (decimal(d, n).text.length < 9) add(decimal(d, n).text, "flipped");
  add(decimal(n, d + 1).text, "near");
  add(decimal(n + 1, d).text, "near");
  const choices = shuffle(r, [{ label: right.text, key: undefined as string | undefined }, ...wrong.slice(0, 3)]);
  return {
    gen: "fraction_to_decimal",
    prompt: `Write **${n}/${d}** as a decimal.`,
    given: [],
    answer: { type: "choice", choices, correct: choices.findIndex((c) => c.label === right.text) },
    steps: [
      { text: `Divide ${n} by ${d}.` },
      right.repeating
        ? { text: `The remainders start repeating, so the digits repeat forever. A bar marks the repeating part: ${right.text}.` }
        : { text: `The division ends with remainder 0: ${right.text}. It is a terminating decimal.` },
    ],
    answerText: `${n}/${d} = ${right.text}`,
  };
}

function genDecimalToFraction(r: Rng): Problem {
  const dp = int(r, 1, 3);
  const den = 10 ** dp;
  let num = int(r, 1, 9 * den) * (r() < 0.25 ? -1 : 1);
  if (num % 10 === 0) num += 1;
  const text = (num / den).toFixed(dp);
  const value = num / den;
  const g = gcd(Math.abs(num), den);
  return {
    gen: "decimal_to_fraction",
    prompt: `Write **${text}** as a fraction in simplest form.`,
    given: [],
    answer: { type: "number", value, alts: [], simplest: true, hint: "like 3/4" },
    steps: [
      { text: `${dp} decimal place${dp > 1 ? "s" : ""} means the bottom is ${den}: ${text} = ${num}/${den}.` },
      { text: g > 1 ? `Divide top and bottom by their GCF, ${g}: ${frac(num, den)}.` : `${num} and ${den} share no factor, so it is already simplest.` },
    ],
    answerText: `${text} = ${frac(num, den)}`,
  };
}

function genRepeatingToFraction(r: Rng): Problem {
  const kind = pick(r, ["pure1", "pure2", "mixed"]);
  let num: number, den: number, show: string, steps: Step[];
  if (kind === "pure1") {
    const a = int(r, 1, 8), w = int(r, 0, 3);
    num = w * 9 + a; den = 9;
    show = `${w}.${a}\u0305`;
    steps = [{ text: `Let x = ${w}.${a}${a}${a}...` }, { text: `One digit repeats, so multiply by 10: 10x = ${w}${a}.${a}${a}${a}...` }, { text: `Subtract: 10x − x = ${w}${a} − ${w}, so 9x = ${w * 10 + a - w}.` }, { text: `x = ${w * 9 + a}/9 = ${frac(num, den)}` }];
  } else if (kind === "pure2") {
    const ab = int(r, 10, 98);
    num = ab; den = 99;
    show = `0.${String(ab)[0]}\u0305${String(ab)[1]}\u0305`;
    steps = [{ text: `Let x = 0.${ab}${ab}${ab}...` }, { text: `Two digits repeat, so multiply by 100: 100x = ${ab}.${ab}${ab}...` }, { text: `Subtract: 99x = ${ab}.` }, { text: `x = ${ab}/99 = ${frac(num, den)}` }];
  } else {
    const a = int(r, 1, 9), b = int(r, 1, 9);
    num = 10 * a + b - a; den = 90;
    show = `0.${a}${b}\u0305`;
    steps = [{ text: `Let x = 0.${a}${b}${b}${b}...` }, { text: `Move the decimal point past the part that doesn't repeat: 10x = ${a}.${b}${b}${b}...` }, { text: `And past one repeat: 100x = ${a}${b}.${b}${b}...` }, { text: `Subtract: 100x − 10x = ${a}${b} − ${a}, so 90x = ${num}.` }, { text: `x = ${num}/90 = ${frac(num, den)}` }];
  }
  return {
    gen: "repeating_to_fraction",
    prompt: `Write **${show}** as a fraction in simplest form.`,
    given: [],
    answer: { type: "number", value: num / den, alts: [], simplest: true, hint: "like 5/9" },
    steps,
    answerText: `${show} = ${frac(num, den)}`,
  };
}

// ---------------------------------------------------------------------------
// 2.3 and 2.4 irrational and real numbers

/** Numbers shown to classify, with the set they belong to. */
const CLASSIFY: { show: (r: Rng) => [string, number, string] }[] = [
  { show: (r) => { const n = int(r, 1, 50); return [`${n}`, 0, `${n} is a counting number.`]; } },
  { show: (r) => { const n = -int(r, 1, 50); return [`${n}`, 1, `${n} is a whole number below zero: an integer, not natural.`]; } },
  { show: () => ["0", 1, "0 is an integer, but ℕ starts at 1."] },
  { show: (r) => { const k = int(r, 2, 12); return [`√${k * k}`, 0, `√${k * k} = ${k}, a natural number.`]; } },
  { show: (r) => { const d = pick(r, [3, 4, 5, 7, 8]); const n = int(r, 1, d - 1); return [`${n}/${d}`, 2, `${n}/${d} is a fraction of integers that is not a whole number.`]; } },
  { show: (r) => { const n = int(r, 1, 9); return [`0.${n}\u0305`, 2, `A repeating decimal is rational (0.${n}̅ = ${frac(n, 9)}).`]; } },
  { show: (r) => { const n = int(r, 11, 99); return [`${n / 100}`, 2, `A terminating decimal is rational (${n / 100} = ${frac(n, 100)}).`]; } },
  { show: (r) => { const k = pick(r, [2, 3, 5, 6, 7, 10, 11, 13, 15, 17]); return [`√${k}`, 3, `${k} is not a perfect square, so √${k} is irrational.`]; } },
  { show: () => ["π", 3, "π's decimals never end and never repeat."] },
  { show: () => ["0.1010010001...", 3, "The pattern grows, so no block repeats: the decimal never ends and never repeats."] },
  { show: () => ["22/7", 2, "22/7 is a fraction of integers, so it is rational (it is only close to π)."] },
  { show: (r) => { const k = int(r, 2, 9); return [`−√${k * k}`, 1, `−√${k * k} = −${k}, an integer.`]; } },
];

function genClassifyNumber(r: Rng): Problem {
  const [shown, correct, why] = pick(r, CLASSIFY).show(r);
  return {
    gen: "classify_number",
    prompt: `Which is the **smallest** set that **${shown}** belongs to?`,
    given: [],
    answer: { type: "choice", choices: [{ label: "ℕ, natural numbers", key: "said_n" }, { label: "ℤ, integers (not natural)", key: "said_z" }, { label: "ℚ, rational (not an integer)", key: "said_q" }, { label: "Irrational", key: "said_irr" }], correct },
    steps: [{ text: why }, { text: "Remember ℕ ⊂ ℤ ⊂ ℚ ⊂ ℝ, and the irrationals are the reals that are not in ℚ." }],
    answerText: ["ℕ", "ℤ", "ℚ", "irrational"][correct],
  };
}

function genSqrtEval(r: Rng): Problem {
  const kind = pick(r, ["int", "int", "dec", "frac"]);
  const k = int(r, 2, 15);
  let shown: string, value: number, steps: Step[];
  const neg = r() < 0.25;
  if (kind === "int") { shown = `√${k * k}`; value = k; steps = [{ text: `${k} × ${k} = ${k * k}, so √${k * k} = ${k}.` }]; }
  else if (kind === "dec") { const s = pick(r, [[0.04, 0.2], [0.09, 0.3], [0.16, 0.4], [0.25, 0.5], [0.0016, 0.04], [0.0081, 0.09], [1.44, 1.2], [0.36, 0.6]]); shown = `√${s[0]}`; value = s[1]; steps = [{ text: `${s[1]} × ${s[1]} = ${s[0]}, so √${s[0]} = ${s[1]}.` }]; }
  else { const d = pick(r, [4, 9, 16, 25, 36, 49]); const n = pick(r, [1, 4, 9].filter((x) => x < d)); shown = `√(${n}/${d})`; value = Math.sqrt(n) / Math.sqrt(d); steps = [{ text: `Take the root of top and bottom: √${n}/√${d} = ${Math.sqrt(n)}/${Math.sqrt(d)}.` }]; }
  if (neg) { shown = `−${shown}`; value = -value; steps.push({ text: `The minus sign is outside the root, so the answer is negative.` }); }
  return {
    gen: "sqrt_eval",
    prompt: `Evaluate **${shown}**.`,
    given: [],
    answer: { type: "number", value, alts: [...(kind === "int" ? [{ key: "halved", value: (neg ? -1 : 1) * (k * k) / 2 }] : []), { key: "sign", value: -value }] },
    steps,
    answerText: `${shown} = ${Number.isInteger(value) ? value : String(+value.toFixed(6))}`,
  };
}

function genSimplifyRadical(r: Rng): Problem {
  const b = pick(r, [2, 3, 5, 6, 7, 10]);
  const a = int(r, 2, 7);
  const n = a * a * b;
  return {
    gen: "simplify_radical",
    prompt: `Write **√${n}** in the form a√b, with b as small as possible.`,
    given: [],
    answer: { type: "fields", fields: [{ label: "a", value: a }, { label: "b", value: b, before: "√" }], alts: a % 2 === 0 ? [{ key: "not_simplest", values: [a / 2, 4 * b] }] : [] },
    steps: [
      { text: `Find the biggest perfect square that divides ${n}: ${a * a}.` },
      { text: `√${n} = √(${a * a} × ${b}) = √${a * a} × √${b} = ${a}√${b}.` },
    ],
    answerText: `√${n} = ${a}√${b}`,
  };
}

function genLikeRadicals(r: Rng): Problem {
  const b = pick(r, [2, 3, 5]);
  const terms = Array.from({ length: int(r, 2, 3) }, () => ({ k: int(r, 1, 6), s: r() < 0.3 ? -1 : 1 }));
  terms[0].s = 1;
  const shown = terms.map((t, i) => `${i ? (t.s < 0 ? " − " : " + ") : ""}√${t.k * t.k * b}`).join("");
  const coef = terms.reduce((s, t) => s + t.s * t.k, 0);
  return {
    gen: "like_radicals",
    prompt: `Simplify **${shown}**. Write it as a number times √${b}.`,
    given: [],
    answer: { type: "fields", fields: [{ label: "coefficient", value: coef, after: `√${b}` }], alts: [] },
    steps: [
      ...terms.map((t) => ({ text: `√${t.k * t.k * b} = √(${t.k * t.k} × ${b}) = ${t.k === 1 ? "" : t.k}√${b}` })),
      { text: `Now they are like radicals, so add the numbers in front: ${terms.map((t, i) => `${i ? (t.s < 0 ? " − " : " + ") : ""}${t.k}`).join("")} = ${coef}.` },
      { text: `Answer: ${coef}√${b}` },
    ],
    answerText: `${shown} = ${coef}√${b}`,
  };
}

function genMultiplyRadicals(r: Rng): Problem {
  const pairs = [[2, 8], [3, 12], [2, 18], [5, 20], [3, 27], [2, 6], [3, 15], [6, 10], [2, 10], [5, 15], [7, 14]];
  const [x, y] = pick(r, pairs);
  const prod = x * y;
  // simplify √prod
  let a = 1, b = prod;
  for (let k = Math.floor(Math.sqrt(prod)); k > 1; k--) if (prod % (k * k) === 0) { a = k; b = prod / (k * k); break; }
  return {
    gen: "multiply_radicals",
    prompt: `Simplify **√${x} × √${y}**. Write it as a√b (if b = 1, put 1).`,
    given: [],
    answer: { type: "fields", fields: [{ label: "a", value: a }, { label: "b", value: b, before: "√" }], alts: [{ key: "unsimplified", values: [1, prod] }] },
    steps: [
      { text: `√a × √b = √(ab), so √${x} × √${y} = √${prod}.` },
      a > 1 ? { text: `${prod} = ${a * a} × ${b}, so √${prod} = ${a}${b > 1 ? `√${b}` : ""}.` } : { text: `${prod} has no square factor, so it stays √${prod}.` },
    ],
    answerText: `√${x} × √${y} = ${a > 1 ? a : ""}${b > 1 ? `√${b}` : a > 1 ? "" : "1"}`,
  };
}

function genCompareRoots(r: Rng): Problem {
  const kind = pick(r, ["roots", "root_num", "neg"]);
  let L: string, R: string, lv: number, rv: number, steps: Step[];
  if (kind === "roots") { const a = int(r, 2, 30); let b = int(r, 2, 30); if (b === a) b++; L = `√${a}`; R = `√${b}`; lv = Math.sqrt(a); rv = Math.sqrt(b); steps = [{ text: `Compare what is under the roots: ${a} ${a < b ? "<" : ">"} ${b}, so √${a} ${a < b ? "<" : ">"} √${b}.` }]; }
  else if (kind === "root_num") { const n = int(r, 2, 9); const a = n * n + int(r, -n, n); L = `√${a}`; R = `${n}`; lv = Math.sqrt(a); rv = n; steps = [{ text: `Square both: (√${a})² = ${a} and ${n}² = ${n * n}.` }, { text: `${a} ${a < n * n ? "<" : a > n * n ? ">" : "="} ${n * n}, so √${a} ${a < n * n ? "<" : a > n * n ? ">" : "="} ${n}.` }]; }
  else { const a = int(r, 2, 20); let b = int(r, 2, 20); if (b === a) b++; L = `−√${a}`; R = `−√${b}`; lv = -Math.sqrt(a); rv = -Math.sqrt(b); steps = [{ text: `√${a} ${a < b ? "<" : ">"} √${b}.` }, { text: `Putting a minus sign in front flips the order: −√${a} ${a < b ? ">" : "<"} −√${b}.` }]; }
  const correct = lv < rv ? 0 : lv > rv ? 2 : 1;
  return {
    gen: "compare_roots",
    prompt: `Which is true?`,
    given: [],
    answer: { type: "choice", choices: [{ label: `${L} < ${R}`, key: "said_less" }, { label: `${L} = ${R}`, key: "said_equal" }, { label: `${L} > ${R}`, key: "said_more" }], correct },
    steps,
    answerText: `${L} ${["<", "=", ">"][correct]} ${R}`,
  };
}

function genAbsolute(r: Rng): Problem {
  const kind = pick(r, ["value", "distance", "value"]);
  if (kind === "distance") {
    const a = int(r, -15, 10), b = int(r, -10, 15);
    return {
      gen: "absolute",
      prompt: `How far apart are **${a}** and **${b}** on the number line?`,
      given: [],
      answer: { type: "number", value: Math.abs(a - b), alts: [{ key: "no_abs", value: a - b }, { key: "added", value: Math.abs(a) + Math.abs(b) === Math.abs(a - b) ? NaN : Math.abs(a + b) }] },
      steps: [{ text: `Distance = |a − b| = |${a} − (${b})| = |${a - b}| = ${Math.abs(a - b)}.` }],
      answerText: `${Math.abs(a - b)}`,
    };
  }
  const x = pick(r, [-int(r, 1, 40), int(r, 1, 40), -int(r, 1, 9) / 4]);
  return {
    gen: "absolute",
    prompt: `Evaluate **|${x}|**.`,
    given: [],
    answer: { type: "number", value: Math.abs(x), alts: [{ key: "sign", value: -Math.abs(x) }] },
    steps: [{ text: x < 0 ? `${x} is negative, so |${x}| = −(${x}) = ${-x}. Absolute value is a distance from 0, never negative.` : `${x} is positive, so |${x}| = ${x}.` }],
    answerText: `|${x}| = ${Math.abs(x)}`,
  };
}

function genExponents(r: Rng): Problem {
  const kind = pick(r, ["mult", "div", "power", "neg", "zero", "fracexp"]);
  const a = pick(r, [2, 3, 5, 7, 10]);
  const m = int(r, 2, 7), n = int(r, 2, 5);
  switch (kind) {
    case "mult": return expField(`${a}${sup(m)} × ${a}${sup(n)}`, a, m + n, [{ key: "multiplied", values: [m * n] }], [{ text: `Same base, multiply: add the exponents. ${m} + ${n} = ${m + n}.` }]);
    case "div": { const big = m + n; return expField(`${a}${sup(big)} ÷ ${a}${sup(n)}`, a, m, [{ key: "divided", values: [big / n] }], [{ text: `Same base, divide: subtract the exponents. ${big} − ${n} = ${m}.` }]); }
    case "power": return expField(`(${a}${sup(m)})${sup(n)}`, a, m * n, [{ key: "added", values: [m + n] }], [{ text: `Power of a power: multiply the exponents. ${m} × ${n} = ${m * n}.` }]);
    case "neg": {
      const k = int(r, 1, 3), b = pick(r, [2, 3, 4, 5, 10]);
      return {
        gen: "exponents", prompt: `Evaluate **${b}${sup(-k)}**. Write it as a fraction.`, given: [],
        answer: { type: "number", value: 1 / b ** k, alts: [{ key: "negative", value: -(b ** k) }, { key: "times", value: -b * k }], hint: "like 1/8" },
        steps: [{ text: `A negative exponent means \"one over\": ${b}${sup(-k)} = 1/${b}${sup(k)} = 1/${b ** k}.` }],
        answerText: `${b}${sup(-k)} = 1/${b ** k}`,
      };
    }
    case "zero": {
      const b = pick(r, [5, 17, 2.5, 100]);
      return {
        gen: "exponents", prompt: `Evaluate **${b}⁰**.`, given: [],
        answer: { type: "number", value: 1, alts: [{ key: "zero", value: 0 }, { key: "base", value: b }] },
        steps: [{ text: `Any non-zero number to the power 0 is 1. (Divide ${b}${sup(2)} by ${b}${sup(2)}: you get 1, and also ${b}${sup(0)}.)` }],
        answerText: `${b}⁰ = 1`,
      };
    }
    default: {
      const [b, root, p] = pick(r, [[8, 3, 2], [27, 3, 2], [16, 4, 3], [4, 2, 3], [9, 2, 3], [32, 5, 2], [25, 2, 3], [64, 3, 2]]);
      const v = Math.round(Math.pow(b, p / root));
      return {
        gen: "exponents", prompt: `Evaluate **${b}^(${p}/${root})**.`, given: [],
        answer: { type: "number", value: v, alts: [{ key: "times_fraction", value: (b * p) / root }] },
        steps: [{ text: `The bottom of the fraction is the root: ${root === 2 ? "√" : root === 3 ? "∛" : `${root}th root of `}${b} = ${Math.round(Math.pow(b, 1 / root))}.` }, { text: `The top is the power: ${Math.round(Math.pow(b, 1 / root))}${sup(p)} = ${v}.` }],
        answerText: `${b}^(${p}/${root}) = ${v}`,
      };
    }
  }
}
function expField(shown: string, a: number, e: number, alts: { key: string; values: number[] }[], steps: Step[]): Problem {
  return {
    gen: "exponents",
    prompt: `Simplify **${shown}**. Write it as ${a} to a power.`,
    given: [],
    answer: { type: "fields", fields: [{ label: "power", value: e, before: `${a}^` }], alts },
    steps: [...steps, { text: `${shown} = ${a}${sup(e)}` }],
    answerText: `${shown} = ${a}${sup(e)}`,
  };
}

function genRounding(r: Rng): Problem {
  const kind = pick(r, ["dp", "sf", "nearest"]);
  if (kind === "nearest") {
    const x = int(r, 1000, 99999), to = pick(r, [10, 100, 1000]);
    const v = Math.round(x / to) * to;
    return {
      gen: "rounding", prompt: `Round **${x.toLocaleString("en")}** to the nearest ${to.toLocaleString("en")}.`, given: [],
      answer: { type: "number", value: v, alts: [{ key: "truncated", value: Math.floor(x / to) * to }, { key: "up", value: Math.ceil(x / to) * to }] },
      steps: [{ text: `Look at the digit just after the ${to}s place. ${(x % to) >= to / 2 ? "It is 5 or more, so round up." : "It is less than 5, so round down."}` }, { text: `${x} ≈ ${v}` }],
      answerText: `${x} ≈ ${v}`,
    };
  }
  const x = +(int(r, 1, 999) + r()).toFixed(int(r, 3, 4)) / pick(r, [1, 1, 10, 100]);
  if (kind === "dp") {
    const dp = int(r, 1, 2);
    const v = roundTo(x, dp);
    return {
      gen: "rounding", prompt: `Write **${x}** correct to ${dp} decimal place${dp > 1 ? "s" : ""}.`, given: [],
      answer: { type: "number", value: v, alts: [{ key: "truncated", value: Math.trunc(x * 10 ** dp) / 10 ** dp }] },
      steps: [{ text: `Keep ${dp} digit${dp > 1 ? "s" : ""} after the point and look at the next one.` }, { text: `${x} ≈ ${v.toFixed(dp)}` }],
      answerText: `${x} ≈ ${v.toFixed(dp)}`,
    };
  }
  const sf = int(r, 1, 3);
  const mag = Math.floor(Math.log10(Math.abs(x)));
  const dp = sf - 1 - mag;
  const v = dp >= 0 ? roundTo(x, dp) : Math.round(x / 10 ** -dp) * 10 ** -dp;
  return {
    gen: "rounding", prompt: `Write **${x}** correct to ${sf} significant figure${sf > 1 ? "s" : ""}.`, given: [],
    answer: { type: "number", value: v, alts: [{ key: "used_dp", value: roundTo(x, sf) }] },
    steps: [{ text: `Start counting at the first digit that isn't 0. Keep ${sf} digit${sf > 1 ? "s" : ""} and look at the next one.` }, { text: `${x} ≈ ${dp > 0 ? v.toFixed(dp) : v}` }],
    answerText: `${x} ≈ ${dp > 0 ? v.toFixed(dp) : v}`,
  };
}

function genBounds(r: Rng): Problem {
  const kind = pick(r, ["whole", "dp1", "dp2"]);
  const unit = kind === "whole" ? pick(r, [1, 10, 100]) : kind === "dp1" ? 0.1 : 0.01;
  const v = kind === "whole" ? int(r, 3, 99) * unit : +(int(r, 10, 999) * unit).toFixed(kind === "dp1" ? 1 : 2);
  const half = unit / 2;
  const lo = +(v - half).toFixed(4), hi = +(v + half).toFixed(4);
  const what = kind === "whole" ? (unit === 1 ? "the nearest whole number" : `the nearest ${unit}`) : kind === "dp1" ? "1 decimal place" : "2 decimal places";
  return {
    gen: "bounds",
    prompt: `A length is **${v} m**, correct to ${what}. Find its lower and upper bounds.`,
    given: [],
    answer: { type: "fields", fields: [{ label: "lower", value: lo, after: "m ≤ length <" }, { label: "upper", value: hi, after: "m" }], alts: [{ key: "full_unit", values: [+(v - unit).toFixed(4), +(v + unit).toFixed(4)] }] },
    steps: [{ text: `It was rounded to the nearest ${unit}, so the real value can be up to half of that, ${half}, either side.` }, { text: `Lower bound ${v} − ${half} = ${lo}, upper bound ${v} + ${half} = ${hi}.` }],
    answerText: `${lo} m ≤ length < ${hi} m`,
  };
}

function genScientific(r: Rng): Problem {
  const big = r() < 0.6;
  const mant = +(int(r, 100, 999) / 100).toFixed(2);
  const n = big ? int(r, 3, 9) : -int(r, 2, 7);
  const value = mant * 10 ** n;
  const shown = big ? Math.round(value).toLocaleString("en") : value.toFixed(-n + 2).replace(/0+$/, "");
  return {
    gen: "scientific",
    prompt: `Write **${shown}** in scientific notation: a × 10ⁿ with 1 ≤ a < 10.`,
    given: [],
    answer: { type: "fields", fields: [{ label: "a", value: mant, after: "× 10^" }, { label: "n", value: n }], alts: [{ key: "sign", values: [mant, -n] }] },
    steps: [
      { text: `Move the decimal point until exactly one non-zero digit is in front of it: ${mant}.` },
      { text: big ? `You moved it ${n} places to the left, so n = ${n}.` : `You moved it ${-n} places to the right, so n = ${n} (negative, because the number is small).` },
      { text: `${shown} = ${mant} × 10${sup(n)}` },
    ],
    answerText: `${mant} × 10${sup(n)}`,
  };
}

function genRationalize(r: Rng): Problem {
  const k = pick(r, [2, 3, 5, 6, 7]);
  const a = int(r, 1, 12);
  const g = gcd(a, k);
  const num = a / g, den = k / g;
  const right = den === 1 ? `${num === 1 ? "" : num}√${k}` : `${num === 1 ? "" : num}√${k}/${den}`;
  const wrongs = [`${a}/${k}`, `${a}√${k}`, `√${k}/${a}`, `${a}√${k}/${k * k}`].filter((w) => w !== right);
  const choices = shuffle(r, [right, ...[...new Set(wrongs)].slice(0, 3)]);
  return {
    gen: "rationalize",
    prompt: `Rationalize the denominator of **${a}/√${k}**.`,
    given: [],
    answer: { type: "choice", choices: choices.map((c) => ({ label: c, key: c === `${a}√${k}` ? "forgot_bottom" : c === `${a}/${k}` ? "lost_root" : "other" })), correct: choices.indexOf(right) },
    steps: [
      { text: `Multiply top and bottom by √${k}: (${a} × √${k}) / (√${k} × √${k}) = ${a}√${k}/${k}.` },
      ...(g > 1 ? [{ text: `Simplify the numbers ${a}/${k}: ${right}.` }] : []),
    ],
    answerText: `${a}/√${k} = ${right}`,
  };
}

function genInverses(r: Rng): Problem {
  const additive = r() < 0.5;
  const [shown, v, opp, rec] = pick(r, [["3/4", 0.75, "−3/4", "4/3"], ["−2/5", -0.4, "2/5", "−5/2"], ["0.5", 0.5, "−0.5", "2"], ["−6", -6, "6", "−1/6"], ["7", 7, "−7", "1/7"], ["1/8", 0.125, "−1/8", "8"]] as [string, number, string, string][]);
  return {
    gen: "inverses",
    prompt: `What is the **${additive ? "additive inverse (opposite)" : "multiplicative inverse (reciprocal)"}** of ${shown}?`,
    given: [],
    answer: { type: "number", value: additive ? -v : 1 / v, alts: [{ key: "other_inverse", value: additive ? 1 / v : -v }], hint: "like -3/4" },
    steps: [additive ? { text: `The additive inverse is what you add to get 0: ${shown} + (${opp}) = 0.` } : { text: `The reciprocal is what you multiply by to get 1: ${shown} × ${rec} = 1. Flip the fraction; the sign stays.` }],
    answerText: additive ? opp : rec,
  };
}

interface IntervalSpec { lo?: number; hi?: number; loIn: boolean; hiIn: boolean }
const ivText = (s: IntervalSpec) => `${s.lo === undefined ? "(−∞" : s.loIn ? `[${s.lo}` : `(${s.lo}`}, ${s.hi === undefined ? "∞)" : s.hiIn ? `${s.hi}]` : `${s.hi})`}`;
const ivSet = (s: IntervalSpec) =>
  s.lo !== undefined && s.hi !== undefined
    ? `{x | ${s.lo} ${s.loIn ? "≤" : "<"} x ${s.hiIn ? "≤" : "<"} ${s.hi}}`
    : s.lo !== undefined ? `{x | x ${s.loIn ? "≥" : ">"} ${s.lo}}` : `{x | x ${s.hiIn ? "≤" : "<"} ${s.hi}}`;
function genIntervals(r: Rng): Problem {
  const lo = int(r, -6, 4), hi = lo + int(r, 1, 7);
  const kind = pick(r, ["both", "left", "right"]);
  const s: IntervalSpec = kind === "both" ? { lo, hi, loIn: r() < 0.5, hiIn: r() < 0.5 } : kind === "left" ? { lo, loIn: r() < 0.5, hiIn: false } : { hi, loIn: false, hiIn: r() < 0.5 };
  const right = ivText(s);
  const alts: IntervalSpec[] = [
    { ...s, loIn: !s.loIn },
    { ...s, hiIn: !s.hiIn },
    { ...s, loIn: !s.loIn, hiIn: !s.hiIn },
  ];
  const labels = [...new Set([right, ...alts.map(ivText), ...(s.lo === undefined || s.hi === undefined ? [`[${s.lo ?? s.hi}, ∞]`] : [])])].slice(0, 4);
  const choices = shuffle(r, labels);
  return {
    gen: "intervals",
    prompt: `Write **${ivSet(s)}** in interval notation.`,
    given: [],
    answer: { type: "choice", choices: choices.map((c) => ({ label: c, key: c.includes("∞]") || c.includes("[−∞") ? "infinity_closed" : "bracket" })), correct: choices.indexOf(right) },
    steps: [
      { text: "Square bracket [ ] means the end number is included (≤ or ≥). Round bracket ( ) means it is not (< or >)." },
      ...(s.lo === undefined || s.hi === undefined ? [{ text: "∞ is not a number you can reach, so it always gets a round bracket." }] : []),
      { text: `So ${ivSet(s)} = ${right}.` },
    ],
    answerText: right,
  };
}

export const NUMBER_GENERATORS: Record<string, (r: Rng, p: GenParams) => Problem> = {
  division_lemma: (r) => genDivisionLemma(r),
  prime_composite: (r) => genPrimeComposite(r),
  divisibility: (r) => genDivisibility(r),
  prime_factorization: (r) => genPrimeFactorization(r),
  gcf_lcm: genGcfLcm,
  gcf_lcm_word: genGcfLcmWord,
  fraction_to_decimal: (r) => genFractionToDecimal(r),
  decimal_to_fraction: (r) => genDecimalToFraction(r),
  repeating_to_fraction: (r) => genRepeatingToFraction(r),
  classify_number: (r) => genClassifyNumber(r),
  sqrt_eval: (r) => genSqrtEval(r),
  simplify_radical: (r) => genSimplifyRadical(r),
  like_radicals: (r) => genLikeRadicals(r),
  multiply_radicals: (r) => genMultiplyRadicals(r),
  compare_roots: (r) => genCompareRoots(r),
  absolute: (r) => genAbsolute(r),
  exponents: (r) => genExponents(r),
  rounding: (r) => genRounding(r),
  bounds: (r) => genBounds(r),
  scientific: (r) => genScientific(r),
  rationalize: (r) => genRationalize(r),
  inverses: (r) => genInverses(r),
  intervals: (r) => genIntervals(r),
};
