import type { Visual as PVisual } from "../engine/problems";
import type { TeachVisual } from "../content/types";
import { Grid, Venn, VennCount } from "./Venn";
import { Plane, Polygon, Similar, Triangle } from "./Geo";

/** Draws the picture for a problem or a teaching note. */
export function Visual({ v, reveal }: { v: PVisual | TeachVisual; reveal?: boolean }) {
  if (v.type === "triangle") return <Triangle a={v.a} b={v.b} c={v.c} angle={v.angle} angleLabel={v.angleLabel} />;
  if (v.type === "polygon") return <Polygon n={v.n} diagonals={v.diagonals} allDiagonals={v.allDiagonals} radius={v.radius} />;
  if (v.type === "plane") return <Plane arrows={v.arrows} size={v.size} />;
  if (v.type === "similar") return <Similar small={v.small} big={v.big} />;
  if (v.type === "grid") return <Grid rows={v.rows} cols={v.cols} rowName={v.rowName} colName={v.colName} reveal={reveal} />;
  if (v.type === "venn_count")
    return <VennCount labels={v.labels} aOnly={v.aOnly} both={v.both} bOnly={v.bOnly} neither={v.neither} hide={reveal ? [] : "hide" in v ? v.hide : []} />;
  if ("env" in v) return <Venn names={v.sets} env={v.env} labels={v.labels} shade={v.shade} reveal={reveal} />;
  const names = Object.keys(v.sets) as [string, string];
  const env = { ...v.sets, ...(v.U ? { U: v.U } : {}) };
  return <Venn names={names} env={env} labels={v.labels} shade={v.shade} reveal={reveal} />;
}
