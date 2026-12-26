import { useEffect, useState } from "react";
import type { Step } from "../engine/problems";
import { Inline } from "./Text";

/** Worked steps, shown one at a time so the student follows the thinking. */
export function Steps({ steps, title, stepwise = false, onAllShown }: { steps: Step[]; title?: string; stepwise?: boolean; onAllShown?: () => void }) {
  const [n, setN] = useState(stepwise ? 1 : steps.length);
  useEffect(() => setN(stepwise ? 1 : steps.length), [steps, stepwise]);
  useEffect(() => { if (n >= steps.length) onAllShown?.(); }, [n, steps.length, onAllShown]);
  return (
    <div className="steps">
      {title && <h4>{title}</h4>}
      <ol>
        {steps.slice(0, n).map((s, i) => (
          <li key={i} className={s.ok === true ? "yes" : s.ok === false ? "no" : ""}>
            <Inline text={s.text} />
          </li>
        ))}
      </ol>
      {n < steps.length && (
        <div className="row">
          <button className="secondary" onClick={() => setN(n + 1)}>Next step</button>
          <button className="link" onClick={() => setN(steps.length)}>Show all</button>
        </div>
      )}
    </div>
  );
}
