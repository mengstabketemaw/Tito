// Generators for Unit 5 (Introduction to Trigonometry) and Unit 6 (Regular Polygons).

import type { GenParams, Problem, Step } from "./problems";
import { int, pick, shuffle, type Rng } from "./rng";
import { frac } from "./numbers";

const rad = (d: number) => (d * Math.PI) / 180;
const r2 = (x: number) => Math.round(x * 100) / 100;
const POLY_NAMES: Record<number, string> = { 3: "triangle", 4: "quadrilateral", 5: "pentagon", 6: "hexagon", 7: "heptagon", 8: "octagon", 9: "nonagon", 10: "decagon", 12: "dodecagon" };
const polyName = (n: number) => POLY_NAMES[n] ?? `${n}-sided polygon`;

const TRIPLES = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [6, 8, 10], [9, 12, 15], [20, 21, 29]];

// ---------------------------------------------------------------------------
// Unit 5

function genPythagoras(r: Rng): Problem {
  const [a, b, c] = pick(r, TRIPLES).map((x) => x * pick(r, [1, 1, 2]));
  const findHyp = r() < 0.5;
  const value = findHyp ? c : b;
  return {
    gen: "pythagoras",
    prompt: findHyp ? `A right triangle has legs **${a}** and **${b}**. How long is the hypotenuse?` : `A right triangle has hypotenuse **${c}** and one leg **${a}**. How long is the other leg?`,
    given: [],
    visual: { type: "triangle", a: String(a), b: findHyp ? String(b) : "?", c: findHyp ? "?" : String(c) },
    answer: { type: "number", value, alts: findHyp ? [{ key: "added", value: a + b }, { key: "no_root", value: a * a + b * b }] : [{ key: "added_squares", value: r2(Math.sqrt(a * a + c * c)) }, { key: "subtracted", value: c - a }], tol: 0.01 },
    steps: findHyp
      ? [{ text: `Pythagoras: c² = a² + b² = ${a * a} + ${b * b} = ${c * c}.` }, { text: `c = √${c * c} = ${c}.` }]
      : [{ text: `Pythagoras: c² = a² + b², so b² = c² − a² = ${c * c} − ${a * a} = ${b * b}.` }, { text: `b = √${b * b} = ${b}.` }],
    answerText: String(value),
  };
}

function genTrigRatio(r: Rng): Problem {
  const [a, b, c] = pick(r, TRIPLES.slice(0, 4));
  const ratio = pick(r, ["sin", "cos", "tan"]);
  // angle θ opposite side a, adjacent b, hypotenuse c
  const [n, d] = ratio === "sin" ? [a, c] : ratio === "cos" ? [b, c] : [a, b];
  const wrong = ratio === "sin" ? [[b, c], [a, b]] : ratio === "cos" ? [[a, c], [b, a]] : [[b, a], [a, c]];
  const labels = shuffle(r, [frac(n, d), ...wrong.map(([x, y]) => frac(x, y))]);
  return {
    gen: "trig_ratio",
    prompt: `In the right triangle, the side opposite θ is ${a}, the side next to θ is ${b} and the hypotenuse is ${c}. What is **${ratio} θ**?`,
    given: [],
    visual: { type: "triangle", a: String(a), b: String(b), c: String(c), angle: true },
    answer: { type: "choice", choices: labels.map((l) => ({ label: l, key: l === frac(n, d) ? undefined : "mixed_sides" })), correct: labels.indexOf(frac(n, d)) },
    steps: [
      { text: "SOH CAH TOA: sin = opposite/hypotenuse, cos = adjacent/hypotenuse, tan = opposite/adjacent." },
      { text: `${ratio} θ = ${ratio === "sin" ? "opposite/hypotenuse" : ratio === "cos" ? "adjacent/hypotenuse" : "opposite/adjacent"} = ${n}/${d}.` },
    ],
    answerText: `${ratio} θ = ${frac(n, d)}`,
    vars: { ratio },
  };
}

const SPECIAL: Record<string, Record<number, string>> = {
  sin: { 30: "1/2", 45: "√2/2", 60: "√3/2" },
  cos: { 30: "√3/2", 45: "√2/2", 60: "1/2" },
  tan: { 30: "√3/3", 45: "1", 60: "√3" },
};
function genSpecialAngles(r: Rng): Problem {
  const f = pick(r, ["sin", "cos", "tan"]), ang = pick(r, [30, 45, 60]);
  const right = SPECIAL[f][ang];
  const opts = shuffle(r, ["1/2", "√2/2", "√3/2", "√3", "1", "√3/3"]).filter((o) => o !== right).slice(0, 3);
  const choices = shuffle(r, [right, ...opts]);
  return {
    gen: "special_angles",
    prompt: `What is the exact value of **${f} ${ang}°**?`,
    given: [],
    answer: { type: "choice", choices: choices.map((c) => ({ label: c, key: "mixed_up" })), correct: choices.indexOf(right) },
    steps: [
      ang === 45
        ? { text: "Half of a square with side 1: a right triangle with angles 45°, 45°, legs 1 and 1, hypotenuse √2." }
        : { text: "Half of an equilateral triangle with side 2: angles 30°, 60°, 90°, sides 1, √3 and 2." },
      { text: `${f} ${ang}° = ${right}.` },
    ],
    answerText: `${f} ${ang}° = ${right}`,
  };
}

function genTrigSide(r: Rng): Problem {
  const ang = pick(r, [25, 30, 35, 40, 50, 55, 60, 65]);
  const h = int(r, 5, 40);
  const want = pick(r, ["opp", "adj"]);
  const value = r2(want === "opp" ? h * Math.sin(rad(ang)) : h * Math.cos(rad(ang)));
  const f = want === "opp" ? "sin" : "cos";
  return {
    gen: "trig_side",
    prompt: `A right triangle has hypotenuse **${h}** and an angle of **${ang}°**. Find the side ${want === "opp" ? "opposite" : "next to"} that angle, to 2 decimal places.`,
    given: [],
    visual: { type: "triangle", a: want === "opp" ? "?" : "", b: want === "adj" ? "?" : "", c: String(h), angle: true, angleLabel: `${ang}°` },
    answer: { type: "number", value, tol: 0.011, alts: [{ key: "other_ratio", value: r2(want === "opp" ? h * Math.cos(rad(ang)) : h * Math.sin(rad(ang))) }, { key: "divided", value: r2(h / (want === "opp" ? Math.sin(rad(ang)) : Math.cos(rad(ang)))) }] },
    steps: [
      { text: `${f} ${ang}° = ${want === "opp" ? "opposite" : "adjacent"} / hypotenuse.` },
      { text: `So the side = ${h} × ${f} ${ang}° = ${h} × ${Math.round((want === "opp" ? Math.sin(rad(ang)) : Math.cos(rad(ang))) * 10000) / 10000} ≈ ${value}.` },
    ],
    answerText: `≈ ${value}`,
  };
}

function genElevation(r: Rng, p: GenParams): Problem {
  const story = pick(r, (p.stories as string[]) ?? ["You stand {d} m from a tree. The angle of elevation to its top is {a}°. How tall is the tree, to the nearest tenth of a metre?"]);
  const d = int(r, 10, 60), a = pick(r, [20, 25, 30, 35, 40, 45, 50, 60]);
  const value = Math.round(d * Math.tan(rad(a)) * 10) / 10;
  return {
    gen: "elevation",
    prompt: story.replace("{d}", String(d)).replace("{a}", String(a)),
    given: [],
    visual: { type: "triangle", a: "?", b: `${d} m`, c: "", angle: true, angleLabel: `${a}°` },
    answer: { type: "number", value, tol: 0.06, unit: "m", alts: [{ key: "used_sin", value: Math.round(d * Math.sin(rad(a)) * 10) / 10 }, { key: "used_cos", value: Math.round(d * Math.cos(rad(a)) * 10) / 10 }] },
    steps: [
      { text: "The height is opposite the angle, and the distance along the ground is next to it. Opposite and adjacent: use tan." },
      { text: `tan ${a}° = height / ${d}, so height = ${d} × tan ${a}° ≈ ${d} × ${Math.round(Math.tan(rad(a)) * 10000) / 10000} ≈ ${value} m.` },
    ],
    answerText: `≈ ${value} m`,
  };
}

// ---------------------------------------------------------------------------
// Unit 6

function genAngleSum(r: Rng): Problem {
  const n = int(r, 3, 12);
  const value = (n - 2) * 180;
  return {
    gen: "angle_sum",
    prompt: `What is the sum of the interior angles of a convex **${polyName(n)}** (${n} sides)?`,
    given: [],
    visual: { type: "polygon", n, diagonals: true },
    answer: { type: "number", value, unit: "°", alts: [{ key: "n_times", value: n * 180 }, { key: "minus_one", value: (n - 1) * 180 }, { key: "exterior", value: 360 }] },
    steps: [
      { text: `From one corner, draw diagonals to every corner you can. They cut the ${polyName(n)} into ${n - 2} triangles.` },
      { text: `Each triangle has 180°, so the sum is (${n} − 2) × 180° = ${value}°.` },
    ],
    answerText: `${value}°`,
  };
}

function genRegularAngles(r: Rng): Problem {
  const n = pick(r, [3, 4, 5, 6, 8, 9, 10, 12, 15, 18, 20, 24, 36]);
  const want = pick(r, ["interior", "exterior"]);
  const ext = 360 / n, inn = 180 - ext;
  const value = want === "interior" ? inn : ext;
  return {
    gen: "regular_angles",
    prompt: `Find each **${want}** angle of a regular ${polyName(n)} (${n} sides).`,
    given: [],
    visual: { type: "polygon", n },
    answer: { type: "number", value, unit: "°", alts: [{ key: "other_angle", value: want === "interior" ? ext : inn }, { key: "sum", value: want === "interior" ? (n - 2) * 180 : 360 }] },
    steps: [
      { text: `The exterior angles of any convex polygon add up to 360°. A regular one has ${n} equal ones: 360° ÷ ${n} = ${ext}°.` },
      { text: `An interior and an exterior angle make a straight line: 180° − ${ext}° = ${inn}°.` },
    ],
    answerText: `${value}°`,
  };
}

function genSidesFromAngle(r: Rng): Problem {
  const n = pick(r, [5, 6, 8, 9, 10, 12, 15, 18, 20, 24, 30, 36]);
  const byInterior = r() < 0.5;
  const ext = 360 / n, inn = 180 - ext;
  return {
    gen: "sides_from_angle",
    prompt: `Each ${byInterior ? "interior" : "exterior"} angle of a regular polygon is **${byInterior ? inn : ext}°**. How many sides does it have?`,
    given: [],
    answer: { type: "number", value: n, alts: [{ key: "used_interior", value: byInterior ? 360 / inn : NaN }] },
    steps: [
      ...(byInterior ? [{ text: `Each exterior angle is 180° − ${inn}° = ${ext}°.` }] : []),
      { text: `The exterior angles add up to 360°, so the number of sides is 360° ÷ ${ext}° = ${n}.` },
    ],
    answerText: `${n} sides`,
  };
}

function genDiagonals(r: Rng): Problem {
  const n = int(r, 4, 15);
  const value = (n * (n - 3)) / 2;
  return {
    gen: "diagonals",
    prompt: `How many diagonals does a ${polyName(n)} (${n} sides) have?`,
    given: [],
    visual: { type: "polygon", n, allDiagonals: n <= 8 },
    answer: { type: "number", value, alts: [{ key: "not_halved", value: n * (n - 3) }, { key: "from_one", value: n - 3 }] },
    steps: [
      { text: `From each corner you can draw a diagonal to ${n} − 3 = ${n - 3} others (not to itself or its two neighbours).` },
      { text: `${n} corners × ${n - 3} = ${n * (n - 3)}, but that counts each diagonal twice (once from each end).` },
      { text: `So there are ${n * (n - 3)} ÷ 2 = ${value} diagonals.` },
    ],
    answerText: `${value} diagonals`,
  };
}

function genRegularMeasures(r: Rng): Problem {
  const n = pick(r, [3, 4, 6, 8]);
  const R = int(r, 4, 20);
  const want = pick(r, ["side", "apothem", "perimeter", "area"]);
  const half = 180 / n;
  const side = 2 * R * Math.sin(rad(half)), ap = R * Math.cos(rad(half));
  const per = n * side, area = 0.5 * per * ap;
  const value = r2(want === "side" ? side : want === "apothem" ? ap : want === "perimeter" ? per : area);
  return {
    gen: "regular_measures",
    prompt: `A regular ${polyName(n)} fits in a circle of radius **${R} cm**. Find its **${want}**, to 2 decimal places.`,
    given: [],
    visual: { type: "polygon", n, radius: true },
    answer: { type: "number", value, tol: 0.011, unit: want === "area" ? "cm²" : "cm", alts: [] },
    steps: [
      { text: `Join the centre to two neighbouring corners: an isosceles triangle with two sides ${R} cm and a top angle of 360° ÷ ${n} = ${2 * half}°.` },
      { text: `Cut it in half: a right triangle with angle ${half}°. Half the side = ${R} × sin ${half}°, apothem = ${R} × cos ${half}°.` },
      { text: `Side s = 2 × ${R} × sin ${half}° ≈ ${r2(side)} cm, apothem a ≈ ${r2(ap)} cm.` },
      ...(want === "perimeter" || want === "area" ? [{ text: `Perimeter = ${n} × s ≈ ${r2(per)} cm.` }] : []),
      ...(want === "area" ? [{ text: `Area = ½ × perimeter × apothem ≈ ${r2(area)} cm².` }] : []),
    ],
    answerText: `≈ ${value} ${want === "area" ? "cm²" : "cm"}`,
  };
}

export const GEOMETRY_GENERATORS: Record<string, (r: Rng, p: GenParams) => Problem> = {
  pythagoras: (r) => genPythagoras(r),
  trig_ratio: (r) => genTrigRatio(r),
  special_angles: (r) => genSpecialAngles(r),
  trig_side: (r) => genTrigSide(r),
  elevation: genElevation,
  angle_sum: (r) => genAngleSum(r),
  regular_angles: (r) => genRegularAngles(r),
  sides_from_angle: (r) => genSidesFromAngle(r),
  diagonals: (r) => genDiagonals(r),
  regular_measures: (r) => genRegularMeasures(r),
};
export type { Step };
