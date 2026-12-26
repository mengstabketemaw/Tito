import { useId } from "react";
import { evaluate, type Elem, type Env } from "../engine/sets";

const W = 400, H = 250, CY = 128, R = 92, AX = 150, BX = 250;

type Region = "a" | "ab" | "b" | "o";

function regionOf(x: Elem, A: Elem[], B: Elem[]): Region {
  const ia = A.includes(x), ib = B.includes(x);
  return ia && ib ? "ab" : ia ? "a" : ib ? "b" : "o";
}

/** Which of the 4 regions an expression covers, worked out on stand-in elements. */
export function shadedRegions(expr: string, names: [string, string]): Set<Region> {
  const env: Env = { [names[0]]: ["a", "ab"], [names[1]]: ["b", "ab"], U: ["a", "ab", "b", "o"] };
  try {
    return new Set(evaluate(expr, env) as Region[]);
  } catch {
    return new Set();
  }
}

function spots(region: Region, n: number, wordy: boolean): [number, number][] {
  const out: [number, number][] = [];
  if (region === "o") {
    const ring: [number, number][] = [[32, 30], [368, 30], [32, 222], [368, 222], [200, 236], [80, 236], [320, 236], [140, 18], [260, 18], [24, 128], [376, 128]];
    for (let i = 0; i < n; i++) out.push(ring[i % ring.length]);
    return out;
  }
  const cx = region === "a" ? 112 : region === "b" ? 288 : 200;
  const cols = region === "ab" || wordy ? 1 : n > 3 ? 2 : 1;
  const rows = Math.ceil(n / cols);
  const gap = wordy ? 22 : 26;
  const colGap = 34;
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / cols), c = i % cols;
    const x = cx + (cols === 2 ? (c === 0 ? -colGap / 2 : colGap / 2) : 0) + (region === "a" ? -6 : region === "b" ? 6 : 0);
    out.push([x, CY + (r - (rows - 1) / 2) * gap]);
  }
  return out;
}

export interface VennProps {
  names: [string, string];
  env: Env; // values for names[0], names[1] and optionally U
  labels?: Record<string, string>;
  shade?: string;
  reveal?: boolean; // show the shading and light up the result
  showElements?: boolean;
}

export function Venn({ names, env, labels = {}, shade, reveal = false, showElements = true }: VennProps) {
  const id = useId().replace(/:/g, "");
  const A = env[names[0]] ?? [], B = env[names[1]] ?? [];
  const U = env.U;
  const shaded = shade ? shadedRegions(shade, names) : new Set<Region>();
  let result: Elem[] = [];
  try { if (shade && reveal) result = evaluate(shade, env); } catch { /* no result */ }
  const all = U ? U : [...new Set([...A, ...B])];
  const wordy = all.some((x) => typeof x === "string" && x.length > 2);
  const groups: Record<Region, Elem[]> = { a: [], ab: [], b: [], o: [] };
  for (const x of all) groups[regionOf(x, A, B)].push(x);
  const on = (r: Region) => (reveal && shaded.has(r) ? 1 : 0);
  const la = labels[names[0]] ?? names[0], lb = labels[names[1]] ?? names[1];
  return (
    <figure className="venn">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Venn diagram of ${la} and ${lb}`}>
        <defs>
          <clipPath id={`ca${id}`}><circle cx={AX} cy={CY} r={R} /></clipPath>
          <mask id={`nb${id}`}><rect width={W} height={H} fill="#fff" /><circle cx={BX} cy={CY} r={R} fill="#000" /></mask>
          <mask id={`na${id}`}><rect width={W} height={H} fill="#fff" /><circle cx={AX} cy={CY} r={R} fill="#000" /></mask>
          <mask id={`nab${id}`}><rect width={W} height={H} fill="#fff" /><circle cx={AX} cy={CY} r={R} fill="#000" /><circle cx={BX} cy={CY} r={R} fill="#000" /></mask>
        </defs>
        <rect className="u" x={3} y={3} width={W - 6} height={H - 6} rx={14} />
        <rect className="shade" x={3} y={3} width={W - 6} height={H - 6} rx={14} mask={`url(#nab${id})`} style={{ opacity: on("o") }} />
        <circle className="shade" cx={AX} cy={CY} r={R} mask={`url(#nb${id})`} style={{ opacity: on("a") }} />
        <circle className="shade" cx={BX} cy={CY} r={R} mask={`url(#na${id})`} style={{ opacity: on("b") }} />
        <circle className="shade" cx={BX} cy={CY} r={R} clipPath={`url(#ca${id})`} style={{ opacity: on("ab") }} />
        <circle className="ca" cx={AX} cy={CY} r={R} />
        <circle className="cb" cx={BX} cy={CY} r={R} />
        <text className="lab la" x={AX - 60} y={CY - R + 2} textAnchor="middle">{trim(la)}</text>
        <text className="lab lb" x={BX + 60} y={CY - R + 2} textAnchor="middle">{trim(lb)}</text>
        {U && <text className="lab" x={16} y={22}>U</text>}
        {showElements &&
          (Object.keys(groups) as Region[]).flatMap((r) =>
            spots(r, groups[r].length, wordy).map(([x, y], i) => {
              const el = groups[r][i];
              const lit = result.includes(el);
              return (
                <text key={`${r}${i}`} className={`el${lit ? " lit" : ""}${wordy ? " word" : ""}`} x={x} y={y} textAnchor="middle" dominantBaseline="middle" style={{ transitionDelay: `${i * 80}ms` }}>
                  {String(el)}
                </text>
              );
            }),
          )}
      </svg>
    </figure>
  );
}

const trim = (s: string) => (s.length > 20 ? s.slice(0, 19) + "…" : s);

export interface VennCountProps {
  labels: [string, string];
  aOnly: number; both: number; bOnly: number; neither?: number;
  hide?: string[];
}

export function VennCount({ labels, aOnly, both, bOnly, neither, hide = [] }: VennCountProps) {
  const v = (k: string, n: number) => (hide.includes(k) ? "?" : String(n));
  return (
    <figure className="venn">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Venn diagram with numbers for ${labels[0]} and ${labels[1]}`}>
        <rect className="u" x={3} y={3} width={W - 6} height={H - 6} rx={14} />
        <circle className="ca" cx={AX} cy={CY} r={R} />
        <circle className="cb" cx={BX} cy={CY} r={R} />
        <text className="lab la" x={AX - 60} y={CY - R + 2} textAnchor="middle">{trim(labels[0])}</text>
        <text className="lab lb" x={BX + 60} y={CY - R + 2} textAnchor="middle">{trim(labels[1])}</text>
        <text className="num" x={105} y={CY} textAnchor="middle" dominantBaseline="middle">{v("aOnly", aOnly)}</text>
        <text className="num" x={200} y={CY} textAnchor="middle" dominantBaseline="middle">{v("both", both)}</text>
        <text className="num" x={295} y={CY} textAnchor="middle" dominantBaseline="middle">{v("bOnly", bOnly)}</text>
        {neither !== undefined && <text className="num" x={360} y={226} textAnchor="middle">{v("neither", neither)}</text>}
      </svg>
    </figure>
  );
}

export function Grid({ rows, cols, rowName, colName, reveal = true }: { rows: Elem[]; cols: Elem[]; rowName: string; colName: string; reveal?: boolean }) {
  return (
    <figure className="grid">
      <table>
        <thead>
          <tr><th className="corner">{rowName} \ {colName}</th>{cols.map((c) => <th key={String(c)}>{String(c)}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={String(r)}>
              <th>{String(r)}</th>
              {cols.map((c, j) => (
                <td key={String(c)} className={reveal ? "lit" : ""} style={{ transitionDelay: `${(i * cols.length + j) * 90}ms` }}>
                  ({String(r)}, {String(c)})
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
