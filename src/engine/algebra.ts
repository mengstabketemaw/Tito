// Generators for Unit 3 (Solving Equations) and Unit 4 (Solving Inequalities).
// Every answer and step is computed from the numbers the generator picked.

import type { GenParams, Problem, Step } from "./problems";
import { int, pick, shuffle, type Rng } from "./rng";
import { frac, gcd } from "./numbers";

const nz = (r: Rng, lo: number, hi: number) => { let v = 0; while (v === 0) v = int(r, lo, hi); return v; };

/** "3x − 5", "−x + 2", "x²  − 4x + 3" */
export function poly(coefs: number[], v = "x"): string {
  // coefs from highest power down to the constant
  const n = coefs.length - 1;
  const parts: string[] = [];
  coefs.forEach((c, i) => {
    if (c === 0) return;
    const p = n - i;
    const abs = Math.abs(c);
    const body = p === 0 ? `${abs}` : `${abs === 1 ? "" : abs}${v}${p === 2 ? "²" : p === 3 ? "³" : ""}`;
    if (!parts.length) parts.push(`${c < 0 ? "−" : ""}${body}`);
    else parts.push(`${c < 0 ? " − " : " + "}${body}`);
  });
  return parts.length ? parts.join("") : "0";
}
const num = (x: number) => (x < 0 ? `−${-x}` : `${x}`);
const showFrac = (n: number, d: number) => frac(n, d).replace(/^-/, "−");

// ---------------------------------------------------------------------------
// Unit 3: equations

function genLinearEq(r: Rng): Problem {
  const x = r() < 0.75 ? int(r, -9, 9) : nz(r, -9, 9) / pick(r, [2, 3, 4]);
  const a = nz(r, -6, 9);
  let c = nz(r, -6, 9);
  if (c === a) c = a + 1 || 2;
  const b = int(r, -12, 12);
  const d = (a - c) * x + b; // ax + b = cx + d
  const xs = Number.isInteger(x) ? num(x) : showFrac(Math.round(x * 12), 12);
  const dShown = Number.isInteger(d) ? d : NaN;
  if (!Number.isInteger(d)) return genLinearEq(r);
  const k = a - c, m = dShown - b;
  return {
    gen: "linear_eq",
    prompt: `Solve **${poly([a, b])} = ${poly([c, dShown])}**.`,
    given: [],
    answer: { type: "number", value: x, alts: [{ key: "sign", value: (dShown + b) / k }, { key: "flipped", value: k / m }, { key: "added_x", value: m / (a + c) }], hint: "x =" },
    steps: [
      { text: `Get the x terms on one side: subtract ${poly([c, 0])} from both sides. ${poly([k, b])} = ${dShown}.` },
      { text: `Get the numbers on the other side: ${b >= 0 ? `subtract ${b}` : `add ${-b}`}. ${poly([k, 0])} = ${m}.` },
      { text: `Divide both sides by ${k}: x = ${m}/${k} = ${xs}.` },
      { text: `Check: put x = ${xs} back in. Both sides give ${a * x + b}.` },
    ],
    answerText: `x = ${xs}`,
  };
}

function genSystemEq(r: Rng): Problem {
  const x = int(r, -6, 8), y = int(r, -6, 8);
  let a1 = nz(r, -4, 5), b1 = nz(r, -4, 5), a2 = nz(r, -4, 5), b2 = nz(r, -4, 5);
  if (r() < 0.4) { a1 = 1; b1 = pick(r, [1, -1]); } // easy elimination sometimes
  while (a1 * b2 - a2 * b1 === 0) { a2 = nz(r, -4, 5); b2 = nz(r, -4, 5); }
  const c1 = a1 * x + b1 * y, c2 = a2 * x + b2 * y;
  const eq = (a: number, b: number, c: number) => `${poly([a, 0])}${b < 0 ? " − " : " + "}${Math.abs(b) === 1 ? "" : Math.abs(b)}y = ${num(c)}`;
  // eliminate y: multiply eq1 by b2, eq2 by b1, subtract
  const steps: Step[] = [
    { text: `To remove y, multiply the first equation by ${num(b2)} and the second by ${num(b1)}: the y terms become equal.` },
    { text: `${eq(a1 * b2, b1 * b2, c1 * b2)} and ${eq(a2 * b1, b1 * b2, c2 * b1)}` },
    { text: `Subtract: ${a1 * b2 - a2 * b1}x = ${c1 * b2 - c2 * b1}, so x = ${x}.` },
    { text: `Put x = ${x} into the first equation: ${a1 * x} ${b1 < 0 ? "−" : "+"} ${Math.abs(b1) === 1 ? "" : Math.abs(b1)}y = ${c1}, so y = ${y}.` },
    { text: `Check in the second equation: ${a2} × ${num(x)} + ${b2} × ${num(y)} = ${c2}. ✓` },
  ];
  return {
    gen: "system_eq",
    prompt: `Solve the system:\n${eq(a1, b1, c1)}\n${eq(a2, b2, c2)}`,
    given: [{ name: "①", text: eq(a1, b1, c1) }, { name: "②", text: eq(a2, b2, c2) }],
    answer: { type: "fields", fields: [{ label: "x", value: x, before: "x =" }, { label: "y", value: y, before: "y =" }], alts: [{ key: "swapped", values: [y, x] }] },
    steps,
    answerText: `x = ${x}, y = ${y}`,
  };
}

function genSystemKind(r: Rng): Problem {
  const kind = pick(r, [0, 1, 2]);
  const a = nz(r, -4, 5), b = nz(r, -4, 5), c = int(r, -9, 9);
  const k = pick(r, [2, 3, -2]);
  let a2 = a * k, b2 = b * k, c2 = c * k;
  if (kind === 0) { b2 = b2 + pick(r, [1, -1, 2]); }
  if (kind === 1) { c2 = c2 + pick(r, [1, 2, -3]); }
  const eq = (p: number, q: number, s: number) => `${poly([p, 0])}${q < 0 ? " − " : " + "}${Math.abs(q) === 1 ? "" : Math.abs(q)}y = ${num(s)}`;
  const det = a * b2 - a2 * b;
  const correct = det !== 0 ? 0 : a * c2 === a2 * c ? 2 : 1;
  return {
    gen: "system_kind",
    prompt: `How many solutions does this system have?\n${eq(a, b, c)}\n${eq(a2, b2, c2)}`,
    given: [{ name: "①", text: eq(a, b, c) }, { name: "②", text: eq(a2, b2, c2) }],
    answer: { type: "choice", choices: [{ label: "Exactly one", key: "said_one" }, { label: "None", key: "said_none" }, { label: "Infinitely many", key: "said_many" }], correct },
    steps: correct === 0
      ? [{ text: `Compare the x and y parts: ${a}/${a2} and ${b}/${b2} are not in the same ratio, so the lines cross once.` }]
      : [{ text: `The second left side is ${k} × the first: the lines are parallel.` }, { text: correct === 2 ? `The right side is also ${k} × the first, so it is the same line: infinitely many solutions.` : `But the right side is not ${k} × ${num(c)}, so the lines never meet: no solution.` }],
    answerText: ["exactly one solution", "no solution", "infinitely many solutions"][correct],
  };
}

function rootsQuad(r: Rng, leading = false) {
  const a = leading ? pick(r, [2, 3, 4]) : 1;
  let p = int(r, -9, 9), q = int(r, -9, 9);
  if (leading) {
    // a(x − p)(x − q/a)  -> roots p and q/a
    q = nz(r, -9, 9);
    while (gcd(Math.abs(q), a) !== 1) q = nz(r, -9, 9);
    return { a, b: -a * p - q, c: p * q, roots: [p, q / a].sort((m, n) => m - n), show: [num(p), showFrac(q, a)] };
  }
  if (r() < 0.15) q = p = nz(r, -9, 9); // double root sometimes
  return { a, b: -(p + q), c: p * q, roots: [p, q].sort((m, n) => m - n), show: [num(p), num(q)] };
}

function genQuadFactor(r: Rng, p: GenParams): Problem {
  const leading = p.leading === true;
  const { a, b, c, roots } = rootsQuad(r, leading);
  const [lo, hi] = roots;
  const fx = (v: number) => (v === 0 ? "x" : `(x ${v < 0 ? "+" : "−"} ${Math.abs(v)})`);
  const steps: Step[] = leading
    ? [{ text: `Use the quadratic formula or factor: ${poly([a, b, c])} = 0.` }, { text: `x = (−b ± √(b² − 4ac)) / 2a = (${-b} ± √${b * b - 4 * a * c}) / ${2 * a}.` }, { text: `x = ${fmtN(lo)} or x = ${fmtN(hi)}.` }]
    : lo === hi
      ? [{ text: `${poly([1, b, c])} is a perfect square: ${fx(lo)}² = 0.` }, { text: `So x = ${lo} (a double root).` }]
      : [{ text: `Find two numbers that multiply to ${c} and add to ${b}: ${-lo} and ${-hi}.` }, { text: `So ${poly([1, b, c])} = ${fx(lo)}${fx(hi)} = 0.` }, { text: `A product is 0 only if one factor is 0: x = ${lo} or x = ${hi}.` }];
  return {
    gen: "quad_factor",
    prompt: `Solve **${poly([a, b, c])} = 0**. Give the smaller solution first${lo === hi ? " (if both are the same, write it twice)" : ""}.`,
    given: [],
    answer: { type: "fields", fields: [{ label: "smaller", value: lo, before: "x =" }, { label: "larger", value: hi, before: "or x =" }], alts: [{ key: "signs", values: [-hi, -lo] }] },
    steps,
    answerText: lo === hi ? `x = ${fmtN(lo)}` : `x = ${fmtN(lo)} or x = ${fmtN(hi)}`,
  };
}
const fmtN = (v: number) => (Number.isInteger(v) ? num(v) : showFrac(Math.round(v * 12), 12));

function genDiscriminant(r: Rng): Problem {
  const kind = pick(r, [0, 1, 2]);
  let a = nz(r, -3, 4), b = int(r, -8, 8);
  let c: number;
  if (kind === 1) { a = pick(r, [1, 1, -1]); b = 2 * int(r, -5, 5); c = (b * b) / (4 * a); }
  else c = kind === 2 ? Math.floor((b * b) / (4 * a)) + (a > 0 ? int(r, 1, 6) : -int(r, 1, 6)) : Math.floor((b * b) / (4 * a)) - (a > 0 ? int(r, 1, 6) : -int(r, 1, 6));
  const D = b * b - 4 * a * c;
  const correct = D > 0 ? 0 : D === 0 ? 1 : 2;
  return {
    gen: "discriminant",
    prompt: `How many real solutions does **${poly([a, b, c])} = 0** have?`,
    given: [],
    answer: { type: "choice", choices: [{ label: "Two", key: "said_two" }, { label: "One (a double root)", key: "said_one" }, { label: "None", key: "said_none" }], correct },
    steps: [
      { text: `Work out the discriminant D = b² − 4ac with a = ${a}, b = ${b}, c = ${c}.` },
      { text: `D = ${b * b} − ${4 * a * c} = ${D}.` },
      { text: D > 0 ? "D > 0: two real solutions." : D === 0 ? "D = 0: exactly one real solution." : "D < 0: no real solutions (you can't take the square root of a negative number)." },
    ],
    answerText: ["two real solutions", "one real solution", "no real solutions"][correct],
    vars: { D: String(D) },
  };
}

function genAbsEq(r: Rng): Problem {
  const a = pick(r, [1, 1, 2, 3]);
  const b = a * int(r, -4, 4) + (a === 1 ? int(r, -4, 4) : 0);
  const c = a * int(r, 1, 6);
  const s1 = (c - b) / a, s2 = (-c - b) / a;
  const [lo, hi] = [s1, s2].sort((m, n) => m - n);
  return {
    gen: "abs_eq",
    prompt: `Solve **|${poly([a, b])}| = ${c}**. Give the smaller solution first.`,
    given: [],
    answer: { type: "fields", fields: [{ label: "smaller", value: lo, before: "x =" }, { label: "larger", value: hi, before: "or x =" }], alts: [] },
    steps: [
      { text: `|something| = ${c} means the something is ${c} or −${c}.` },
      { text: `${poly([a, b])} = ${c} gives x = ${s1}.` },
      { text: `${poly([a, b])} = −${c} gives x = ${s2}.` },
    ],
    answerText: `x = ${num(lo)} or x = ${num(hi)}`,
  };
}

interface WordStory { text: string; kind: "consecutive" | "age" | "rectangle" | "tickets" }
function genEqWord(r: Rng, p: GenParams): Problem {
  const st = pick(r, p.stories as WordStory[]);
  if (st.kind === "consecutive") {
    const n = int(r, 5, 60), k = pick(r, [2, 3]);
    const sum = k === 2 ? 2 * n + 1 : 3 * n + 3;
    return {
      gen: "eq_word", prompt: st.text.replace("{k}", k === 2 ? "two" : "three").replace("{sum}", String(sum)), given: [],
      answer: { type: "number", value: n, alts: [{ key: "divided", value: sum / k }] },
      steps: [{ text: `Call the smallest one n. The others are n + 1${k === 3 ? " and n + 2" : ""}.` }, { text: `${k === 2 ? "n + (n + 1) = 2n + 1" : "n + (n + 1) + (n + 2) = 3n + 3"} = ${sum}.` }, { text: `${k}n = ${sum - (k === 2 ? 1 : 3)}, so n = ${n}.` }],
      answerText: `The smallest is ${n}`,
    };
  }
  if (st.kind === "age") {
    const child = int(r, 4, 15), mult = pick(r, [2, 3, 4]), years = int(r, 2, 10);
    // parent is mult times child now; in `years` the sum is S
    const parent = mult * child, S = parent + child + 2 * years;
    return {
      gen: "eq_word", prompt: st.text.replace("{m}", String(mult)).replace("{y}", String(years)).replace("{s}", String(S)), given: [],
      answer: { type: "number", value: child, alts: [{ key: "forgot_years", value: S / (mult + 1) }] },
      steps: [{ text: `Call the child's age now c. The parent is ${mult}c.` }, { text: `In ${years} years: (c + ${years}) + (${mult}c + ${years}) = ${S}.` }, { text: `${mult + 1}c + ${2 * years} = ${S}, so ${mult + 1}c = ${S - 2 * years} and c = ${child}.` }],
      answerText: `The child is ${child} now`,
    };
  }
  if (st.kind === "rectangle") {
    const w = int(r, 3, 15), extra = int(r, 2, 8), L = w + extra, A = w * L;
    return {
      gen: "eq_word", prompt: st.text.replace("{d}", String(extra)).replace("{A}", String(A)), given: [],
      answer: { type: "number", value: w, unit: "m", alts: [{ key: "length", value: L }] },
      steps: [{ text: `Call the width w. The length is w + ${extra}.` }, { text: `w(w + ${extra}) = ${A}, so w² + ${extra}w − ${A} = 0.` }, { text: `Factor: (w − ${w})(w + ${L}) = 0. A width can't be negative, so w = ${w}.` }],
      answerText: `${w} m wide (and ${L} m long)`,
    };
  }
  // tickets: adults pay a, students pay s; total people n, total money T
  const aP = pick(r, [50, 60, 80, 100]), sP = pick(r, [20, 25, 30, 40]);
  const adults = int(r, 5, 40), students = int(r, 5, 60);
  const n = adults + students, T = adults * aP + students * sP;
  return {
    gen: "eq_word", prompt: st.text.replace("{a}", String(aP)).replace("{s}", String(sP)).replace("{n}", String(n)).replace("{T}", T.toLocaleString("en")), given: [],
    answer: { type: "fields", fields: [{ label: "adults", value: adults, before: "adults:" }, { label: "students", value: students, before: "students:" }], alts: [{ key: "swapped", values: [students, adults] }] },
    steps: [{ text: `Let a = adults and s = students. a + s = ${n} and ${aP}a + ${sP}s = ${T}.` }, { text: `From the first, s = ${n} − a. Put it in the second: ${aP}a + ${sP}(${n} − a) = ${T}.` }, { text: `${aP - sP}a = ${T - sP * n}, so a = ${adults} and s = ${students}.` }],
    answerText: `${adults} adults and ${students} students`,
  };
}

// ---------------------------------------------------------------------------
// Unit 4: inequalities

const iv = (lo: string | null, loIn: boolean, hi: string | null, hiIn: boolean) =>
  `${lo === null ? "(−∞" : `${loIn ? "[" : "("}${lo}`}, ${hi === null ? "∞)" : `${hi}${hiIn ? "]" : ")"}`}`;

function genLinearIneq(r: Rng): Problem {
  const a = nz(r, -5, 6), x0 = int(r, -8, 8), b = int(r, -10, 10);
  const c = a * x0 + b;
  const op = pick(r, ["<", "≤", ">", "≥"]);
  // ax + b op c  ->  x op' x0, flipping if a < 0
  const flip = a < 0;
  const greater = (op === ">" || op === "≥") !== flip;
  const incl = op === "≤" || op === "≥";
  const res = greater ? iv(num(x0), incl, null, false) : iv(null, false, num(x0), incl);
  const wrongDir = greater ? iv(null, false, num(x0), incl) : iv(num(x0), incl, null, false);
  const wrongEnd = greater ? iv(num(x0), !incl, null, false) : iv(null, false, num(x0), !incl);
  const choices = shuffle(r, [res, wrongDir, wrongEnd, greater ? iv(null, false, num(x0), !incl) : iv(num(x0), !incl, null, false)]);
  const finalOp = greater ? (incl ? "≥" : ">") : incl ? "≤" : "<";
  return {
    gen: "linear_ineq",
    prompt: `Solve **${poly([a, b])} ${op} ${num(c)}**. Which interval is the solution?`,
    given: [],
    answer: { type: "choice", choices: choices.map((ch) => ({ label: ch, key: ch === wrongDir ? "no_flip" : "end" })), correct: choices.indexOf(res) },
    steps: [
      { text: `${b >= 0 ? `Subtract ${b}` : `Add ${-b}`} on both sides: ${poly([a, 0])} ${op} ${num(c - b)}.` },
      { text: flip ? `Divide by ${a}. It is **negative**, so the inequality sign flips: x ${finalOp} ${num(x0)}.` : `Divide by ${a}: x ${finalOp} ${num(x0)}.` },
      { text: `As an interval: ${res}.` },
    ],
    answerText: `x ${finalOp} ${num(x0)}, that is ${res}`,
  };
}

function genAbsIneq(r: Rng): Problem {
  const m = int(r, -5, 5), k = int(r, 1, 7);
  const inside = r() < 0.5; // |x − m| < k  or > k
  const incl = r() < 0.5;
  const lo = m - k, hi = m + k;
  const op = inside ? (incl ? "≤" : "<") : incl ? "≥" : ">";
  const right = inside ? iv(num(lo), incl, num(hi), incl) : `${iv(null, false, num(lo), incl)} ∪ ${iv(num(hi), incl, null, false)}`;
  const other = inside ? `${iv(null, false, num(lo), incl)} ∪ ${iv(num(hi), incl, null, false)}` : iv(num(lo), incl, num(hi), incl);
  const wrongEnds = inside ? iv(num(lo), !incl, num(hi), !incl) : `${iv(null, false, num(lo), !incl)} ∪ ${iv(num(hi), !incl, null, false)}`;
  const shifted = inside ? iv(num(-k), incl, num(k), incl) : `${iv(null, false, num(-k), incl)} ∪ ${iv(num(k), incl, null, false)}`;
  const choices = shuffle(r, [...new Set([right, other, wrongEnds, shifted])]);
  const inner = m === 0 ? "x" : `x ${m < 0 ? "+" : "−"} ${Math.abs(m)}`;
  return {
    gen: "abs_ineq",
    prompt: `Solve **|${inner}| ${op} ${k}**.`,
    given: [],
    answer: { type: "choice", choices: choices.map((c) => ({ label: c, key: c === other ? "wrong_side" : c === shifted ? "forgot_center" : "end" })), correct: choices.indexOf(right) },
    steps: [
      { text: `|${inner}| is the distance from x to ${num(m)}.` },
      { text: inside ? `Distance ${op} ${k} means x is within ${k} of ${num(m)}: between ${num(lo)} and ${num(hi)}.` : `Distance ${op} ${k} means x is more than ${k} away from ${num(m)}: below ${num(lo)} or above ${num(hi)}.` },
      { text: `Solution: ${right}.` },
    ],
    answerText: right,
  };
}

function genQuadIneq(r: Rng): Problem {
  let p = int(r, -7, 6), q = int(r, -6, 8);
  if (p === q) q++;
  [p, q] = [Math.min(p, q), Math.max(p, q)];
  const b = -(p + q), c = p * q;
  const op = pick(r, ["<", "≤", ">", "≥"]);
  const incl = op === "≤" || op === "≥";
  const between = op === "<" || op === "≤"; // x² + bx + c < 0 between the roots (a = 1 > 0)
  const right = between ? iv(num(p), incl, num(q), incl) : `${iv(null, false, num(p), incl)} ∪ ${iv(num(q), incl, null, false)}`;
  const other = between ? `${iv(null, false, num(p), incl)} ∪ ${iv(num(q), incl, null, false)}` : iv(num(p), incl, num(q), incl);
  const ends = between ? iv(num(p), !incl, num(q), !incl) : `${iv(null, false, num(p), !incl)} ∪ ${iv(num(q), !incl, null, false)}`;
  const signs = between ? iv(num(-q), incl, num(-p), incl) : `${iv(null, false, num(-q), incl)} ∪ ${iv(num(-p), incl, null, false)}`;
  const choices = shuffle(r, [...new Set([right, other, ends, signs])]);
  const fx = (v: number) => (v === 0 ? "x" : `(x ${v < 0 ? "+" : "−"} ${Math.abs(v)})`);
  return {
    gen: "quad_ineq",
    prompt: `Solve **${poly([1, b, c])} ${op} 0**.`,
    given: [],
    answer: { type: "choice", choices: choices.map((ch) => ({ label: ch, key: ch === other ? "wrong_side" : ch === signs ? "signs" : "end" })), correct: choices.indexOf(right) },
    steps: [
      { text: `Factor: ${poly([1, b, c])} = ${fx(p)}${fx(q)}. The roots are ${num(p)} and ${num(q)}.` },
      { text: `The graph is a U-shape (x² is positive), so it is below 0 **between** the roots and above 0 **outside** them.` },
      { text: `We want ${between ? "below" : "above"} 0${incl ? " or equal" : ""}: ${right}.` },
    ],
    answerText: right,
  };
}

function genIneqPoint(r: Rng): Problem {
  // Which point satisfies both y > ax + b and y ≤ cx + d ?
  const a = int(r, -2, 2), b = int(r, -3, 3), c = int(r, -2, 2), d = int(r, 1, 6);
  const sat = (x: number, y: number) => y > a * x + b && y <= c * x + d;
  const pts: [number, number][] = [];
  for (let i = 0; i < 200 && pts.length < 40; i++) pts.push([int(r, -4, 4), int(r, -4, 6)]);
  const good = pts.find(([x, y]) => sat(x, y));
  const seen = new Set<string>();
  const bad = shuffle(r, pts.filter(([x, y]) => !sat(x, y))).filter(([x, y]) => !seen.has(`${x},${y}`) && (seen.add(`${x},${y}`), true)).slice(0, 3);
  if (!good || bad.length < 3) return genIneqPoint(r);
  const all = shuffle(r, [good, ...bad]);
  const lab = (p: [number, number]) => `(${num(p[0])}, ${num(p[1])})`;
  const l1 = `y > ${poly([a, b])}`, l2 = `y ≤ ${poly([c, d])}`;
  return {
    gen: "ineq_point",
    prompt: `Which point is a solution of the system **${l1}** and **${l2}**?`,
    given: [],
    answer: { type: "choice", choices: all.map((p) => ({ label: lab(p), key: "fails_one" })), correct: all.indexOf(good) },
    steps: all.map((p) => ({ text: `${lab(p)}: ${l1} is ${p[1] > a * p[0] + b ? "true" : "false"}, ${l2} is ${p[1] <= c * p[0] + d ? "true" : "false"}.`, ok: sat(...p) })),
    answerText: `${lab(good)} satisfies both`,
  };
}

interface IneqStory { text: string; unit: string }
function genIneqWord(r: Rng, p: GenParams): Problem {
  const st = pick(r, p.stories as IneqStory[]);
  const fixed = pick(r, [20, 25, 30, 40, 50]), rate = pick(r, [5, 8, 10, 12, 15]), budget = fixed + rate * int(r, 3, 20) + int(r, 0, rate - 1);
  const most = Math.floor((budget - fixed) / rate);
  return {
    gen: "ineq_word",
    prompt: st.text.replace("{f}", String(fixed)).replace("{r}", String(rate)).replace("{b}", String(budget)),
    given: [],
    answer: { type: "number", value: most, unit: st.unit, alts: [{ key: "no_fixed", value: Math.floor(budget / rate) }, { key: "rounded_up", value: Math.ceil((budget - fixed) / rate) }] },
    steps: [
      { text: `Call the number n. The cost is ${fixed} + ${rate}n, and it must be at most ${budget}: ${fixed} + ${rate}n ≤ ${budget}.` },
      { text: `${rate}n ≤ ${budget - fixed}, so n ≤ ${(budget - fixed) / rate === most ? most : ((budget - fixed) / rate).toFixed(2)}.` },
      { text: `n must be a whole number, so the most is ${most}.` },
    ],
    answerText: `${most} ${st.unit}`,
  };
}

export const ALGEBRA_GENERATORS: Record<string, (r: Rng, p: GenParams) => Problem> = {
  linear_eq: (r) => genLinearEq(r),
  system_eq: (r) => genSystemEq(r),
  system_kind: (r) => genSystemKind(r),
  quad_factor: genQuadFactor,
  discriminant: (r) => genDiscriminant(r),
  abs_eq: (r) => genAbsEq(r),
  eq_word: genEqWord,
  linear_ineq: (r) => genLinearIneq(r),
  abs_ineq: (r) => genAbsIneq(r),
  quad_ineq: (r) => genQuadIneq(r),
  ineq_point: (r) => genIneqPoint(r),
  ineq_word: genIneqWord,
};
