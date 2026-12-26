// Simple, labelled geometry pictures for trigonometry and polygons.

export function Triangle({ a, b, c, angle, angleLabel }: { a: string; b: string; c: string; angle?: boolean; angleLabel?: string }) {
  // θ at bottom-left (40,190), right angle at bottom-right (300,190), top at (300,50)
  return (
    <figure className="geo">
      <svg viewBox="0 0 360 230" role="img" aria-label="right triangle">
        <polygon className="shape" points="40,190 300,190 300,50" />
        <polyline className="mark" points="282,190 282,172 300,172" />
        {angle && <path className="mark" d="M 80 190 A 40 40 0 0 0 75.4 171.2" />}
        {angle && <text className="lab" x={92} y={182}>{angleLabel ?? "θ"}</text>}
        {a && <text className={`lab${a === "?" ? " ask" : ""}`} x={312} y={125}>{a}</text>}
        {b && <text className={`lab${b === "?" ? " ask" : ""}`} x={170} y={215} textAnchor="middle">{b}</text>}
        {c && <text className={`lab${c === "?" ? " ask" : ""}`} x={150} y={108} textAnchor="end">{c}</text>}
        <text className="tiny" x={312} y={140}>{a ? "opposite" : ""}</text>
        <text className="tiny" x={170} y={228} textAnchor="middle">{b ? "adjacent" : ""}</text>
        <text className="tiny" x={150} y={124} textAnchor="end">{c ? "hypotenuse" : ""}</text>
      </svg>
    </figure>
  );
}

export function Polygon({ n, diagonals, allDiagonals, radius }: { n: number; diagonals?: boolean; allDiagonals?: boolean; radius?: boolean }) {
  const cx = 180, cy = 120, R = 95;
  const pts = Array.from({ length: n }, (_, i) => {
    const t = -Math.PI / 2 + (2 * Math.PI * i) / n + (n % 2 === 0 ? Math.PI / n : 0);
    return [cx + R * Math.cos(t), cy + R * Math.sin(t)] as [number, number];
  });
  const lines: [number, number][] = [];
  if (diagonals) for (let j = 2; j < n - 1; j++) lines.push([0, j]);
  if (allDiagonals) for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) if (!(i === 0 && j === n - 1)) lines.push([i, j]);
  const mid = [(pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2];
  return (
    <figure className="geo">
      <svg viewBox="0 0 360 240" role="img" aria-label={`polygon with ${n} sides`}>
        {radius && <circle className="ring" cx={cx} cy={cy} r={R} />}
        <polygon className="shape" points={pts.map((p) => p.join(",")).join(" ")} />
        {lines.map(([i, j], k) => <line key={k} className="diag" x1={pts[i][0]} y1={pts[i][1]} x2={pts[j][0]} y2={pts[j][1]} />)}
        {radius && <line className="mark" x1={cx} y1={cy} x2={pts[0][0]} y2={pts[0][1]} />}
        {radius && <line className="diag" x1={cx} y1={cy} x2={mid[0]} y2={mid[1]} />}
        {radius && <text className="tiny" x={(cx + pts[0][0]) / 2 + 6} y={(cy + pts[0][1]) / 2}>r</text>}
        {radius && <text className="tiny" x={(cx + mid[0]) / 2 + 6} y={(cy + mid[1]) / 2 + 10}>apothem</text>}
        {pts.map((p, i) => <circle key={i} className="dot" cx={p[0]} cy={p[1]} r={3.5} />)}
      </svg>
    </figure>
  );
}

export interface Arrow { from: [number, number]; to: [number, number]; label?: string; tone?: "blue" | "coral" | "sun" }

/** A coordinate plane with vectors drawn as arrows. */
export function Plane({ arrows, size = 6 }: { arrows: Arrow[]; size?: number }) {
  const S = 34, W = size * 2 * S, c = (v: number) => W / 2 + v * S, cy = (v: number) => W / 2 - v * S;
  const ticks = Array.from({ length: size * 2 + 1 }, (_, i) => i - size);
  const color = { blue: "var(--blue-ink)", coral: "var(--coral)", sun: "#c98f00" };
  return (
    <figure className="geo plane">
      <svg viewBox={`-10 -10 ${W + 20} ${W + 20}`} role="img" aria-label={arrows.map((a) => `${a.label ?? "arrow"} from (${a.from}) to (${a.to})`).join("; ")}>
        <defs>
          {Object.entries(color).map(([k, v]) => (
            <marker key={k} id={`tip-${k}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="14" markerHeight="14" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill={v} />
            </marker>
          ))}
        </defs>
        {ticks.map((t) => <line key={`v${t}`} x1={c(t)} y1={0} x2={c(t)} y2={W} className={t ? "gridline" : "axis"} />)}
        {ticks.map((t) => <line key={`h${t}`} x1={0} y1={cy(t)} x2={W} y2={cy(t)} className={t ? "gridline" : "axis"} />)}
        {arrows.map((a, i) => {
          const tone = a.tone ?? "blue";
          const dx = c(a.to[0]) - c(a.from[0]), dy = cy(a.to[1]) - cy(a.from[1]), len = Math.hypot(dx, dy) || 1;
          const mx = (c(a.from[0]) + c(a.to[0])) / 2 + (dy / len) * 16, my = (cy(a.from[1]) + cy(a.to[1])) / 2 - (dx / len) * 16;
          return (
            <g key={i}>
              <line x1={c(a.from[0])} y1={cy(a.from[1])} x2={c(a.to[0])} y2={cy(a.to[1])} stroke={color[tone]} strokeWidth={4} markerEnd={`url(#tip-${tone})`} />
              {a.label && <text x={mx} y={my + 6} textAnchor="middle" className="lab" style={{ fill: color[tone] }}>{a.label}</text>}
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

/** Two similar triangles, the second scaled by k, with side labels. */
export function Similar({ small, big }: { small: [string, string, string]; big: [string, string, string] }) {
  const P = [[0, 0], [4, 0], [1, 3]] as const;
  const draw = (k: number, ox: number, labels: [string, string, string]) => {
    const pts = P.map(([x, y]) => [ox + x * 26 * k, 150 - y * 26 * k]);
    const mid = (i: number, j: number) => [(pts[i][0] + pts[j][0]) / 2, (pts[i][1] + pts[j][1]) / 2];
    const [m0, m1, m2] = [mid(0, 1), mid(1, 2), mid(2, 0)];
    return (
      <g>
        <polygon points={pts.map((p) => p.join(",")).join(" ")} className="shape" />
        <text x={m0[0]} y={m0[1] + 22} textAnchor="middle" className="lab">{labels[0]}</text>
        <text x={m1[0] + 10} y={m1[1]} className="lab">{labels[1]}</text>
        <text x={m2[0] - 10} y={m2[1]} textAnchor="end" className="lab">{labels[2]}</text>
      </g>
    );
  };
  return (
    <figure className="geo">
      <svg viewBox="0 0 420 180" role="img" aria-label={`Similar triangles with sides ${small.join(", ")} and ${big.join(", ")}`}>
        {draw(1, 30, small)}
        {draw(1.6, 190, big)}
      </svg>
    </figure>
  );
}
