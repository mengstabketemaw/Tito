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
