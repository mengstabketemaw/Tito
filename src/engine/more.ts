// Generators for Unit 7 (Congruency and Similarity), Unit 8 (Vectors) and Unit 9 (Statistics and Probability).

import type { GenParams, Problem } from "./problems";
import { int, pick, shuffle, type Rng } from "./rng";
import { frac, gcd } from "./numbers";

const r2 = (x: number) => Math.round(x * 100) / 100;
const num = (x: number) => (x < 0 ? `−${-x}` : `${x}`);
const vec = (x: number, y: number) => `(${num(x)}, ${num(y)})`;

// ---------------------------------------------------------------------------
// Unit 7

const CONGRUENCE: { text: string; correct: number; why: string }[] = [
  { text: "AB = DE, BC = EF and CA = FD", correct: 0, why: "Three pairs of equal sides: SSS." },
  { text: "AB = DE, ∠B = ∠E and BC = EF", correct: 1, why: "Two sides and the angle between them: SAS." },
  { text: "∠A = ∠D, AB = DE and ∠B = ∠E", correct: 2, why: "Two angles and the side between them: ASA." },
  { text: "Both are right triangles, the hypotenuses are equal and one pair of legs is equal", correct: 3, why: "Right angle, hypotenuse and a side: RHS." },
  { text: "∠A = ∠D, ∠B = ∠E and ∠C = ∠F", correct: 4, why: "Equal angles only fix the shape, not the size: the triangles are similar but may not be congruent." },
  { text: "AB = DE, BC = EF and ∠A = ∠D (the angle is not between the two sides)", correct: 4, why: "Two sides and an angle that is not between them (SSA) can make two different triangles, so it does not prove congruence." },
  { text: "BC = EF, ∠B = ∠E and ∠C = ∠F", correct: 2, why: "Two angles and the side between them: ASA." },
  { text: "AC = DF, ∠C = ∠F and CB = FE", correct: 1, why: "Two sides and the angle between them: SAS." },
];
function genCongruence(r: Rng): Problem {
  const it = pick(r, CONGRUENCE);
  return {
    gen: "congruence",
    prompt: `In triangles ABC and DEF: ${it.text}. Which rule proves ΔABC ≅ ΔDEF?`,
    given: [],
    answer: { type: "choice", choices: ["SSS", "SAS", "ASA", "RHS", "Not enough to prove it"].map((l, i) => ({ label: l, key: i === 4 ? "said_proved" : "said_rule" })), correct: it.correct },
    steps: [{ text: it.why }],
    answerText: ["SSS", "SAS", "ASA", "RHS", "It can't be proved from this"][it.correct],
  };
}

function genSimilarSide(r: Rng): Problem {
  const k = pick(r, [2, 3, 1.5, 2.5, 4]);
  const a = int(r, 2, 9), b = int(r, 2, 9);
  const A = a * k, B = b * k;
  const askBig = r() < 0.6;
  return {
    gen: "similar_side",
    prompt: askBig
      ? `Two triangles are similar. A side of **${a} cm** in the small one matches **${A} cm** in the big one. Another side of the small one is **${b} cm**. How long is the matching side in the big one?`
      : `Two triangles are similar. A side of **${A} cm** in the big one matches **${a} cm** in the small one. Another side of the big one is **${B} cm**. How long is the matching side in the small one?`,
    given: [],
    answer: { type: "number", value: askBig ? B : b, unit: "cm", alts: [{ key: "added", value: askBig ? b + (A - a) : B - (A - a) }, { key: "flipped", value: askBig ? r2(b / k) : r2(B * k) }] },
    steps: [
      { text: `Scale factor (big ÷ small) = ${A} ÷ ${a} = ${k}.` },
      { text: askBig ? `Every side of the big triangle is ${k} times as long: ${b} × ${k} = ${B} cm.` : `Every side of the small triangle is the big one ÷ ${k}: ${B} ÷ ${k} = ${b} cm.` },
    ],
    answerText: `${askBig ? B : b} cm`,
  };
}

function genSimilarRatio(r: Rng): Problem {
  const p = int(r, 1, 4), q = int(r, p + 1, 7);
  const g = gcd(p, q);
  const [m, n] = [p / g, q / g];
  const what = pick(r, ["perimeter", "area"]);
  const value = what === "perimeter" ? m / n : (m * m) / (n * n);
  return {
    gen: "similar_ratio",
    prompt: `Two similar figures have matching sides in the ratio **${m} : ${n}**. What is the ratio of their **${what}s** (small ÷ big)? Write it as a fraction.`,
    given: [],
    answer: { type: "number", value, alts: [{ key: what === "area" ? "not_squared" : "squared", value: what === "area" ? m / n : (m * m) / (n * n) }], hint: "like 4/9" },
    steps: [
      what === "perimeter"
        ? { text: `Every length scales by ${m}/${n}, so the perimeter does too: ${frac(m, n)}.` }
        : { text: `Area is length × length, so it scales by the square: (${m}/${n})² = ${frac(m * m, n * n)}.` },
    ],
    answerText: what === "perimeter" ? frac(m, n) : frac(m * m, n * n),
  };
}

function genShadow(r: Rng): Problem {
  const person = pick(r, [1.5, 1.6, 1.7, 1.8]), shadow = pick(r, [1, 1.2, 2, 2.4, 3]);
  const tShadow = int(r, 5, 30);
  const value = r2((person * tShadow) / shadow);
  return {
    gen: "shadow",
    prompt: `A ${person} m tall student casts a ${shadow} m shadow. At the same time, a pole casts a ${tShadow} m shadow. How tall is the pole, to 2 decimal places?`,
    given: [],
    answer: { type: "number", value, unit: "m", tol: 0.011, alts: [{ key: "flipped", value: r2((shadow * tShadow) / person) }] },
    steps: [
      { text: "The sun's rays hit both at the same angle, so the two triangles (height, shadow, ray) are similar." },
      { text: `height ÷ shadow is the same: pole ÷ ${tShadow} = ${person} ÷ ${shadow}.` },
      { text: `pole = ${tShadow} × ${person} ÷ ${shadow} ≈ ${value} m.` },
    ],
    answerText: `≈ ${value} m`,
  };
}

// ---------------------------------------------------------------------------
// Unit 8

const TRIPLES = [[3, 4, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17], [9, 12, 15]];
function genMagnitude(r: Rng): Problem {
  const [a, b, c] = pick(r, TRIPLES);
  const x = a * pick(r, [1, -1]), y = b * pick(r, [1, -1]);
  const [vx, vy] = r() < 0.5 ? [x, y] : [y, x];
  return {
    gen: "magnitude",
    prompt: `Find the magnitude (length) of the vector **v = ${vec(vx, vy)}**.`,
    given: [],
    answer: { type: "number", value: c, alts: [{ key: "added", value: Math.abs(vx) + Math.abs(vy) }, { key: "no_root", value: c * c }] },
    steps: [{ text: `|v| = √(x² + y²) = √(${vx * vx} + ${vy * vy}) = √${c * c} = ${c}.` }, { text: "It's Pythagoras: the vector is the hypotenuse of a right triangle with legs |x| and |y|." }],
    answerText: `|v| = ${c}`,
  };
}

function genVectorOps(r: Rng): Problem {
  const [a, b, c, d] = [int(r, -6, 6), int(r, -6, 6), int(r, -6, 6), int(r, -6, 6)];
  const k = pick(r, [2, 3, -2, -1]), m = pick(r, [1, 2, -1]);
  const op = pick(r, ["add", "sub", "comb"]);
  const [x, y] = op === "add" ? [a + c, b + d] : op === "sub" ? [a - c, b - d] : [k * a + m * c, k * b + m * d];
  const shown = op === "add" ? "u + v" : op === "sub" ? "u − v" : `${k === -1 ? "−" : k}u ${m < 0 ? "−" : "+"} ${Math.abs(m) === 1 ? "" : Math.abs(m)}v`;
  return {
    gen: "vector_ops",
    prompt: `u = ${vec(a, b)} and v = ${vec(c, d)}. Find **${shown}**.`,
    given: [],
    answer: { type: "fields", fields: [{ label: "x", value: x, before: "(" }, { label: "y", value: y, before: ",", after: ")" }], alts: [{ key: "swapped", values: [y, x] }] },
    steps: [
      ...(op === "comb" ? [{ text: `Multiply first: ${k}u = ${vec(k * a, k * b)} and ${m}v = ${vec(m * c, m * d)}.` }] : []),
      { text: `Work with each part separately: x parts give ${x}, y parts give ${y}.` },
      { text: `${shown} = ${vec(x, y)}` },
    ],
    answerText: `${shown} = ${vec(x, y)}`,
  };
}

function genPositionVector(r: Rng): Problem {
  const [ax, ay, bx, by] = [int(r, -6, 6), int(r, -6, 6), int(r, -6, 6), int(r, -6, 6)];
  return {
    gen: "position_vector",
    prompt: `A = ${vec(ax, ay)} and B = ${vec(bx, by)}. Find the vector **AB** (from A to B).`,
    given: [],
    answer: { type: "fields", fields: [{ label: "x", value: bx - ax, before: "(" }, { label: "y", value: by - ay, before: ",", after: ")" }], alts: [{ key: "backwards", values: [ax - bx, ay - by] }, { key: "added", values: [ax + bx, ay + by] }] },
    steps: [{ text: "AB = position of B − position of A (end minus start)." }, { text: `AB = ${vec(bx, by)} − ${vec(ax, ay)} = ${vec(bx - ax, by - ay)}.` }],
    answerText: `AB = ${vec(bx - ax, by - ay)}`,
  };
}

const QUANTITIES: { text: string; correct: number; why: string }[] = [
  { text: "the mass of a bag of teff, 50 kg", correct: 0, why: "Mass has a size but no direction." },
  { text: "a wind of 20 km/h blowing north-east", correct: 1, why: "It has a size (20 km/h) and a direction (north-east)." },
  { text: "the temperature in Addis Ababa, 18 °C", correct: 0, why: "Temperature has a size but no direction." },
  { text: "a push of 30 N to the left", correct: 1, why: "A force has a size and a direction." },
  { text: "the time of a race, 2 hours", correct: 0, why: "Time has a size but no direction." },
  { text: "walking 3 km due south", correct: 1, why: "A displacement has a size and a direction." },
  { text: "a speed of 60 km/h", correct: 0, why: "Speed alone has no direction. With a direction it would be a velocity." },
  { text: "a velocity of 60 km/h towards Adama", correct: 1, why: "Velocity is speed with a direction." },
];
function genScalarVector(r: Rng): Problem {
  const q = pick(r, QUANTITIES);
  return {
    gen: "scalar_vector",
    prompt: `Is **${q.text}** a scalar or a vector quantity?`,
    given: [],
    answer: { type: "choice", choices: [{ label: "Scalar", key: "said_scalar" }, { label: "Vector", key: "said_vector" }], correct: q.correct },
    steps: [{ text: q.why }],
    answerText: q.correct ? "vector" : "scalar",
  };
}

// ---------------------------------------------------------------------------
// Unit 9

function dataSet(r: Rng, n: number, lo = 2, hi = 20) {
  return Array.from({ length: n }, () => int(r, lo, hi));
}
function genStats(r: Rng, p: GenParams): Problem {
  const what = (p.what as string) ?? pick(r, ["mean", "median", "mode", "range"]);
  let xs = dataSet(r, int(r, 5, 9));
  if (what === "mean") { const s = xs.reduce((a, b) => a + b, 0); xs[0] += (xs.length - (s % xs.length)) % xs.length; }
  if (what === "mode") { const v = pick(r, xs); xs = shuffle(r, [...xs.slice(0, -2), v, v]); }
  const sorted = [...xs].sort((a, b) => a - b);
  const n = xs.length, sum = xs.reduce((a, b) => a + b, 0);
  const counts = new Map<number, number>();
  xs.forEach((x) => counts.set(x, (counts.get(x) ?? 0) + 1));
  const maxc = Math.max(...counts.values());
  const modes = [...counts.entries()].filter(([, c]) => c === maxc).map(([v]) => v);
  if (what === "mode" && modes.length !== 1) return genStats(r, p);
  const median = n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
  const value = what === "mean" ? sum / n : what === "median" ? median : what === "mode" ? modes[0] : sorted[n - 1] - sorted[0];
  const steps =
    what === "mean" ? [{ text: `Add them: ${xs.join(" + ")} = ${sum}.` }, { text: `Divide by how many there are (${n}): ${sum} ÷ ${n} = ${value}.` }]
    : what === "median" ? [{ text: `Put them in order: ${sorted.join(", ")}.` }, { text: n % 2 ? `The middle one (number ${(n + 1) / 2}) is ${median}.` : `Two middle ones, ${sorted[n / 2 - 1]} and ${sorted[n / 2]}: their average is ${median}.` }]
    : what === "mode" ? [{ text: `Count each value. ${modes[0]} appears ${maxc} times, more than any other.` }]
    : [{ text: `Largest − smallest = ${sorted[n - 1]} − ${sorted[0]} = ${value}.` }];
  return {
    gen: "stats",
    prompt: `Find the **${what}** of: ${xs.join(", ")}.`,
    given: [],
    answer: { type: "number", value, alts: what === "median" ? [{ key: "unsorted", value: n % 2 ? xs[(n - 1) / 2] : (xs[n / 2 - 1] + xs[n / 2]) / 2 }] : what === "mean" ? [{ key: "median", value: median }] : [] },
    steps,
    answerText: `${what} = ${value}`,
  };
}

function genSpread(r: Rng): Problem {
  // small data with whole-number mean, ask variance (population)
  const n = pick(r, [4, 5]);
  let xs = dataSet(r, n, 1, 12);
  const s = xs.reduce((a, b) => a + b, 0);
  xs[0] += (n - (s % n)) % n;
  const mean = xs.reduce((a, b) => a + b, 0) / n;
  const dev2 = xs.map((x) => (x - mean) ** 2);
  const variance = dev2.reduce((a, b) => a + b, 0) / n;
  return {
    gen: "spread",
    prompt: `Find the **variance** of: ${xs.join(", ")}. (Divide by the number of values.)`,
    given: [],
    answer: { type: "number", value: r2(variance), tol: 0.011, alts: [{ key: "no_square", value: r2(xs.map((x) => Math.abs(x - mean)).reduce((a, b) => a + b, 0) / n) }, { key: "sd", value: r2(Math.sqrt(variance)) }] },
    steps: [
      { text: `Mean = ${xs.reduce((a, b) => a + b, 0)} ÷ ${n} = ${mean}.` },
      { text: `Squared distances from the mean: ${xs.map((x) => `(${x} − ${mean})² = ${(x - mean) ** 2}`).join(", ")}.` },
      { text: `Variance = their mean = ${dev2.reduce((a, b) => a + b, 0)} ÷ ${n} ≈ ${r2(variance)}. (The standard deviation is its square root, ≈ ${r2(Math.sqrt(variance))}.)` },
    ],
    answerText: `variance ≈ ${r2(variance)}`,
  };
}

function genProbability(r: Rng): Problem {
  const kind = pick(r, ["die", "bag", "not", "cards"]);
  let prompt: string, fav: number, total: number, why: string;
  if (kind === "die") {
    const ev = pick(r, [["an even number", [2, 4, 6]], ["a number greater than 4", [5, 6]], ["a prime number", [2, 3, 5]], ["a multiple of 3", [3, 6]], ["a 6", [6]]] as [string, number[]][]);
    prompt = `A fair die is rolled. What is the probability of getting **${ev[0]}**?`;
    fav = ev[1].length; total = 6; why = `The good outcomes are ${ev[1].join(", ")}: ${fav} out of 6.`;
  } else if (kind === "bag" || kind === "not") {
    const red = int(r, 1, 8), blue = int(r, 1, 8), green = int(r, 1, 6);
    total = red + blue + green;
    const not = kind === "not";
    fav = not ? total - red : blue;
    prompt = `A bag has ${red} red, ${blue} blue and ${green} green balls. One is picked at random. What is the probability it is **${not ? "not red" : "blue"}**?`;
    why = not ? `P(not red) = 1 − P(red) = 1 − ${red}/${total} = ${fav}/${total}.` : `${blue} blue balls out of ${total} balls.`;
  } else {
    const ev = pick(r, [["a heart", 13], ["a king", 4], ["a red card", 26], ["a picture card (J, Q or K)", 12]] as [string, number][]);
    prompt = `A card is drawn from a full pack of 52 playing cards. What is the probability it is **${ev[0]}**?`;
    fav = ev[1]; total = 52; why = `${fav} of the 52 cards are ${ev[0].replace(/^an? /, "")}s.`;
  }
  return {
    gen: "probability",
    prompt: `${prompt} Write it as a fraction.`,
    given: [],
    answer: { type: "number", value: fav / total, alts: [{ key: "flipped", value: total / fav }, { key: "complement", value: (total - fav) / total }], hint: "like 1/2" },
    steps: [{ text: "P(event) = number of good outcomes ÷ number of possible outcomes (all equally likely)." }, { text: `${why} So P = ${frac(fav, total)}.` }],
    answerText: `P = ${frac(fav, total)}`,
  };
}

export const MORE_GENERATORS: Record<string, (r: Rng, p: GenParams) => Problem> = {
  congruence: (r) => genCongruence(r),
  similar_side: (r) => genSimilarSide(r),
  similar_ratio: (r) => genSimilarRatio(r),
  shadow: (r) => genShadow(r),
  magnitude: (r) => genMagnitude(r),
  vector_ops: (r) => genVectorOps(r),
  position_vector: (r) => genPositionVector(r),
  scalar_vector: (r) => genScalarVector(r),
  stats: genStats,
  spread: (r) => genSpread(r),
  probability: (r) => genProbability(r),
};
