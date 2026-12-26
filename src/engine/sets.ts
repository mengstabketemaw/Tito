// Set maths for Tito. Every answer the app shows is computed here, never typed by hand.

export type Elem = number | string;
export type SetVal = Elem[]; // kept unique and sorted (see norm)

const cmp = (a: Elem, b: Elem): number => {
  if (typeof a === "number" && typeof b === "number") return a - b;
  if (typeof a === "number") return -1;
  if (typeof b === "number") return 1;
  return a < b ? -1 : a > b ? 1 : 0;
};

/** Remove repeats and sort: numbers first (ascending), then words/pairs. */
export function norm(xs: Iterable<Elem>): SetVal {
  return [...new Set(xs)].sort(cmp);
}

export const has = (s: SetVal, x: Elem) => s.includes(x);
export const union = (a: SetVal, b: SetVal) => norm([...a, ...b]);
export const inter = (a: SetVal, b: SetVal) => norm(a.filter((x) => b.includes(x)));
export const diff = (a: SetVal, b: SetVal) => norm(a.filter((x) => !b.includes(x)));
export const symDiff = (a: SetVal, b: SetVal) => union(diff(a, b), diff(b, a));
export const complement = (a: SetVal, u: SetVal) => diff(u, a);
export const equal = (a: SetVal, b: SetVal) => {
  const x = norm(a), y = norm(b);
  return x.length === y.length && x.every((v, i) => v === y[i]);
};
export const subsetOf = (a: SetVal, b: SetVal) => a.every((x) => b.includes(x));
export const properSubsetOf = (a: SetVal, b: SetVal) => subsetOf(a, b) && norm(a).length < norm(b).length;

export const pair = (a: Elem, b: Elem) => `(${a}, ${b})`;
export const product = (a: SetVal, b: SetVal): SetVal => {
  const out: string[] = [];
  for (const x of norm(a)) for (const y of norm(b)) out.push(pair(x, y));
  return out; // keep row order: (a1,b1), (a1,b2) ... reads like the book
};

export function fmt(s: SetVal): string {
  if (s.length === 0) return "{ }";
  return `{${s.join(", ")}}`;
}

/** All subsets, smallest first, used for worked steps when counting subsets. */
export function allSubsets(s: SetVal): SetVal[] {
  const xs = norm(s);
  const out: SetVal[] = [];
  for (let m = 0; m < 1 << xs.length; m++) out.push(xs.filter((_, i) => m & (1 << i)));
  return out.sort((a, b) => a.length - b.length);
}

// ---------------------------------------------------------------------------
// Expression language (same as SPEC 5.1):
//   names: single capital letters; U is the universal set
//   '  complement (postfix)   >   &  intersection   >   |  union,  -  difference,  ^  symmetric difference
//   parentheses group; {} is the empty set. Left associative.

export type Expr =
  | { t: "name"; n: string }
  | { t: "empty" }
  | { t: "comp"; a: Expr }
  | { t: "bin"; op: "&" | "|" | "-" | "^"; a: Expr; b: Expr };

export function parse(src: string): Expr {
  const s = src.replace(/\s+/g, "");
  let i = 0;
  const peek = () => s[i];
  function atom(): Expr {
    let e: Expr;
    const c = peek();
    if (c === "(") {
      i++;
      e = low();
      if (peek() !== ")") throw new Error(`expected ) in ${src}`);
      i++;
    } else if (c === "{" && s[i + 1] === "}") {
      i += 2;
      e = { t: "empty" };
    } else if (c && /[A-Z]/.test(c)) {
      i++;
      e = { t: "name", n: c };
    } else throw new Error(`unexpected '${c ?? "end"}' in ${src}`);
    while (peek() === "'") {
      i++;
      e = { t: "comp", a: e };
    }
    return e;
  }
  function mid(): Expr {
    let e = atom();
    while (peek() === "&") {
      i++;
      e = { t: "bin", op: "&", a: e, b: atom() };
    }
    return e;
  }
  function low(): Expr {
    let e = mid();
    while (peek() === "|" || peek() === "-" || peek() === "^") {
      const op = s[i++] as "|" | "-" | "^";
      e = { t: "bin", op, a: e, b: mid() };
    }
    return e;
  }
  const e = low();
  if (i !== s.length) throw new Error(`trailing input in ${src}`);
  return e;
}

const SYM: Record<string, string> = { "&": " ∩ ", "|": " ∪ ", "-": " − ", "^": " Δ " };

/** Pretty print with the textbook's symbols. */
export function show(e: Expr | string, top = true): string {
  if (typeof e === "string") e = parse(e);
  switch (e.t) {
    case "name": return e.n;
    case "empty": return "∅";
    case "comp": {
      const inner = show(e.a, true);
      return (e.a.t === "bin" ? `(${inner})` : inner) + "′";
    }
    case "bin": {
      const out = show(e.a, false) + SYM[e.op] + show(e.b, false);
      return top ? out : `(${out})`;
    }
  }
}

export type Env = Record<string, SetVal>;

export function evaluate(e: Expr | string, env: Env): SetVal {
  if (typeof e === "string") e = parse(e);
  switch (e.t) {
    case "name": {
      const v = env[e.n];
      if (!v) throw new Error(`set ${e.n} is not defined`);
      return norm(v);
    }
    case "empty": return [];
    case "comp": {
      if (!env.U) throw new Error("complement needs a universal set U");
      return complement(evaluate(e.a, env), norm(env.U));
    }
    case "bin": {
      const a = evaluate(e.a, env), b = evaluate(e.b, env);
      return e.op === "&" ? inter(a, b) : e.op === "|" ? union(a, b) : e.op === "-" ? diff(a, b) : symDiff(a, b);
    }
  }
}

/** Inner results in the order a student would work them out (for worked steps). */
export function trace(e: Expr | string, env: Env): { label: string; value: SetVal }[] {
  if (typeof e === "string") e = parse(e);
  const out: { label: string; value: SetVal }[] = [];
  const walk = (x: Expr) => {
    if (x.t === "name" || x.t === "empty") return;
    if (x.t === "comp") walk(x.a);
    else { walk(x.a); walk(x.b); }
    out.push({ label: show(x), value: evaluate(x, env) });
  };
  walk(e);
  return out;
}

/** Names of sets an expression uses. */
export function names(e: Expr | string): string[] {
  if (typeof e === "string") e = parse(e);
  const s = new Set<string>();
  const walk = (x: Expr) => {
    if (x.t === "name") s.add(x.n);
    else if (x.t === "comp") { s.add("U"); walk(x.a); }
    else if (x.t === "bin") { walk(x.a); walk(x.b); }
  };
  walk(e);
  return [...s];
}
