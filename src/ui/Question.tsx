import { useEffect, useRef, useState } from "react";
import type { Problem } from "../engine/problems";
import { diagnose, parseNumber, type Misconception, type Verdict } from "../engine/diagnose";
import { fmt, type Elem } from "../engine/sets";
import { Inline } from "./Text";
import { Visual } from "./Visual";
import { Steps } from "./Steps";

interface Props {
  problem: Problem;
  misconceptions?: Misconception[];
  onChecked: (v: Verdict) => void;
}

/** One question: answer it, check it, and see why if it's wrong. */
export function Question({ problem, misconceptions = [], onChecked }: Props) {
  const [picked, setPicked] = useState<Elem[]>([]);
  const [choice, setChoice] = useState<number | null>(null);
  const [num, setNum] = useState("");
  const [fields, setFields] = useState<string[]>([]);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const numRef = useRef<HTMLInputElement>(null);
  const a = problem.answer;

  useEffect(() => {
    setPicked([]); setChoice(null); setNum(""); setVerdict(null);
    setFields(a.type === "fields" ? a.fields.map(() => "") : []);
    if (a.type === "number") setTimeout(() => numRef.current?.focus(), 50);
  }, [problem, a.type]);

  const ready =
    a.type === "build" ? true
    : a.type === "choice" ? choice !== null
    : a.type === "fields" ? fields.length === a.fields.length && fields.every((f) => !isNaN(parseNumber(f)))
    : !isNaN(parseNumber(num));

  const check = () => {
    if (verdict || !ready) return;
    const v =
      a.type === "build" ? diagnose(problem, { type: "build", items: picked }, misconceptions)
      : a.type === "choice" ? diagnose(problem, { type: "choice", index: choice! }, misconceptions)
      : a.type === "fields" ? diagnose(problem, { type: "fields", values: fields.map(parseNumber) }, misconceptions)
      : diagnose(problem, { type: "number", value: parseNumber(num), text: num }, misconceptions);
    setVerdict(v);
    onChecked(v);
  };

  // Keyboard: 1-4 choose, Enter checks (the parent handles Enter after checking).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (verdict) return;
      if ((e.target as HTMLElement)?.tagName === "INPUT") {
        if (e.key === "Enter") { e.preventDefault(); check(); }
        return;
      }
      if (a.type === "choice" && /^[1-9]$/.test(e.key) && +e.key <= a.choices.length) setChoice(+e.key - 1);
      if (e.key === "Enter" && ready) { e.preventDefault(); e.stopPropagation(); check(); }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  });

  const showPictureFirst = problem.gen === "sets" || problem.gen === "count_union";

  return (
    <div className={`question${verdict ? (verdict.correct ? " right" : " wrong") : ""}`}>
      <p className="prompt"><Inline text={problem.prompt} /></p>
      {problem.given.length > 0 && (
        <ul className="given">
          {problem.given.map((g) => <li key={g.name}><b>{g.name}</b> = {g.text}</li>)}
        </ul>
      )}
      {problem.visual && (showPictureFirst || verdict) && <Visual v={problem.visual} reveal={!!verdict} />}

      {a.type === "build" && (
        <div className="build">
          {a.pool.map((g, gi) => (
            <div className="pool" key={gi}>
              {g.label && a.pool.length > 1 && <span className="pool-label">from {g.label}</span>}
              <div className="chips">
                {g.items.map((x, i) => (
                  <button key={`${gi}-${i}`} className="chip" disabled={!!verdict} onClick={() => setPicked((p) => [...p, x])}>
                    {String(x)}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <div className="tray" aria-live="polite">
            <span className="tray-name">{a.resultName} =</span>
            <span className="brace">{"{"}</span>
            {picked.length === 0 && <span className="tray-empty">tap elements to add them</span>}
            {picked.map((x, i) => (
              <button key={i} className="pill" disabled={!!verdict} onClick={() => setPicked((p) => p.filter((_, k) => k !== i))} aria-label={`remove ${x}`}>
                {String(x)}
              </button>
            ))}
            <span className="brace">{"}"}</span>
            {picked.length > 0 && !verdict && <button className="link clear" onClick={() => setPicked([])}>clear</button>}
          </div>
          {!verdict && picked.length === 0 && <p className="hint-empty">If nothing fits, check with an empty set: that's the answer ∅.</p>}
        </div>
      )}

      {a.type === "choice" && (
        <div className="choices">
          {a.choices.map((c, i) => (
            <button
              key={i}
              className={`choice${choice === i ? " on" : ""}${verdict && i === a.correct ? " correct" : ""}${verdict && choice === i && i !== a.correct ? " picked-wrong" : ""}`}
              disabled={!!verdict}
              onClick={() => setChoice(i)}
            >
              <span className="key">{i + 1}</span>
              <Inline text={c.label} />
            </button>
          ))}
        </div>
      )}

      {a.type === "number" && (
        <div className="number">
          <input ref={numRef} type="text" inputMode="decimal" autoComplete="off" value={num} disabled={!!verdict} onChange={(e) => setNum(e.target.value)} aria-label="your answer" placeholder={a.hint ?? "your answer"} />
          {!verdict && (
            <span className="keys">
              {["−", "/", "."].map((k) => (
                <button key={k} className="chip small" onClick={() => { setNum((n) => n + (k === "−" ? "-" : k)); numRef.current?.focus(); }}>{k}</button>
              ))}
            </span>
          )}
          {a.unit && <span className="unit">{a.unit}</span>}
        </div>
      )}

      {a.type === "fields" && (
        <div className="fields">
          {a.fields.map((f, i) => (
            <label key={i} className="field">
              {f.before && <span className="fx">{f.before}</span>}
              <input
                type="text" inputMode="decimal" autoComplete="off" aria-label={f.label} placeholder={f.label} disabled={!!verdict}
                value={fields[i] ?? ""}
                onChange={(e) => setFields((fs) => fs.map((x, k) => (k === i ? e.target.value : x)))}
              />
              {f.after && <span className="fx">{f.after}</span>}
            </label>
          ))}
        </div>
      )}

      {!verdict && (
        <button className="primary" disabled={!ready} onClick={check}>Check</button>
      )}

      {verdict && (
        <div className="feedback" role="status">
          {verdict.correct ? (
            <p className="ok">Correct! <Inline text={problem.answerText} /></p>
          ) : (
            <>
              <p className="why"><Inline text={verdict.message ?? "Not quite."} /></p>
              <p className="answer">Answer: <Inline text={problem.answerText} /></p>
              {a.type === "build" && picked.length > 0 && <p className="yours">You wrote {fmt(picked)}.</p>}
              <Steps steps={problem.steps} title="How to get it" />
            </>
          )}
        </div>
      )}
    </div>
  );
}
