// Renders our small text format: **bold**, *italic*, blank line = new paragraph.
// In the reader it also marks glossary words and the student's highlights.

import { Fragment, type ReactNode } from "react";
import { pack } from "../pack";
import type { Highlight } from "../store";

interface Run { text: string; b?: boolean; i?: boolean }

/** Show a minus sign, not a hyphen, in front of numbers: "-5" -> "−5". */
const minus = (s: string) => s.replace(/(^|[\s(\[{|,=<>≤≥×+÷/])-(?=[\d√.π])/g, "$1−");

export function runs(src: string): Run[] {
  src = minus(src);
  const out: Run[] = [];
  const re = /\*\*(.+?)\*\*|\*(.+?)\*/g;
  let last = 0;
  for (let m: RegExpExecArray | null; (m = re.exec(src)); ) {
    if (m.index > last) out.push({ text: src.slice(last, m.index) });
    out.push(m[1] !== undefined ? { text: m[1], b: true } : { text: m[2], i: true });
    last = m.index + m[0].length;
  }
  if (last < src.length) out.push({ text: src.slice(last) });
  return out;
}

export const plain = (src: string) => runs(src).map((r) => r.text).join("");

// Glossary forms, longest first so "at least" wins over shorter matches.
const FORMS = Object.entries(pack.glossary)
  .flatMap(([word, g]) => g.forms.map((f) => ({ f: f.toLowerCase(), word })))
  .sort((a, b) => b.f.length - a.f.length);

function glossRanges(text: string): { start: number; end: number; word: string }[] {
  const low = text.toLowerCase();
  const out: { start: number; end: number; word: string }[] = [];
  const taken = new Array(text.length).fill(false);
  for (const { f, word } of FORMS) {
    let i = 0;
    while ((i = low.indexOf(f, i)) >= 0) {
      const end = i + f.length;
      const before = i === 0 || !/[a-z]/i.test(low[i - 1]);
      const after = end >= low.length || !/[a-z]/i.test(low[end]);
      if (before && after && !taken.slice(i, end).some(Boolean)) {
        out.push({ start: i, end, word });
        for (let k = i; k < end; k++) taken[k] = true;
      }
      i = end;
    }
  }
  return out;
}

interface Props {
  text: string;
  onWord?: (word: string) => void;
  highlights?: Highlight[];
  onHighlight?: (h: Highlight) => void;
}

/** One inline paragraph (no paragraph breaks). */
export function Inline({ text, onWord, highlights = [], onHighlight }: Props) {
  const rs = runs(text);
  const full = rs.map((r) => r.text).join("");
  const gl = onWord ? glossRanges(full) : [];
  const cuts = new Set<number>([0, full.length]);
  let pos = 0;
  for (const r of rs) { cuts.add(pos); pos += r.text.length; }
  for (const g of gl) { cuts.add(g.start); cuts.add(g.end); }
  for (const h of highlights) { cuts.add(Math.max(0, h.start)); cuts.add(Math.min(full.length, h.end)); }
  const points = [...cuts].sort((a, b) => a - b);
  const runAt = (i: number) => {
    let p = 0;
    for (const r of rs) { if (i < p + r.text.length) return r; p += r.text.length; }
    return rs[rs.length - 1];
  };
  const pieces: ReactNode[] = [];
  for (let k = 0; k < points.length - 1; k++) {
    const a = points[k], b = points[k + 1];
    if (a >= b) continue;
    const r = runAt(a);
    let node: ReactNode = full.slice(a, b);
    if (r?.b) node = <strong>{node}</strong>;
    if (r?.i) node = <em>{node}</em>;
    const g = gl.find((x) => a >= x.start && b <= x.end);
    if (g) node = <span className="gloss" role="button" tabIndex={0} onClick={() => onWord!(g.word)} onKeyDown={(e) => e.key === "Enter" && onWord!(g.word)}>{node}</span>;
    const h = highlights.find((x) => a >= x.start && b <= x.end);
    if (h) node = <mark className={`hl-${h.color}${h.note ? " has-note" : ""}`} onClick={() => onHighlight?.(h)}>{node}</mark>;
    pieces.push(<Fragment key={a}>{node}</Fragment>);
  }
  return <>{pieces}</>;
}

/** Several paragraphs separated by blank lines; single newlines become line breaks. */
export function Rich({ text, onWord }: { text: string; onWord?: (w: string) => void }) {
  return (
    <>
      {text.split(/\n\n+/).map((p, i) => (
        <p key={i}>
          {p.split("\n").map((line, j) => (
            <Fragment key={j}>
              {j > 0 && <br />}
              <Inline text={line} onWord={onWord} />
            </Fragment>
          ))}
        </p>
      ))}
    </>
  );
}
