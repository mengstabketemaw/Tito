import { useState } from "react";
import { goTo } from "../pack";
import { go } from "../router";

/** Type what the book says ("Exercise 1.5", "page 15", "Example 2 p17") and jump there. */
export function GoTo({ autoFocus = false, unit }: { autoFocus?: boolean; unit?: number }) {
  const [q, setQ] = useState("");
  const res = goTo(q, unit);
  return (
    <section className="goto">
      <label htmlFor="goto">Find it from your book</label>
      <input
        id="goto"
        type="search"
        autoFocus={autoFocus}
        placeholder={unit ? `Exercise ${unit}.2, page ${unit === 1 ? 15 : 40}, Definition ${unit}.1, Example 2` : "Exercise 2.5, page 15, Definition 1.7, Example 2 p17"}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter" && res[0]) go(res[0].route); }}
      />
      {q && (
        <ul className="results">
          {res.length === 0 && <li className="none">Nothing matches yet. Try "Exercise 1.4" or "page 13".</li>}
          {res.map((r) => (
            <li key={r.item.id}>
              <button onClick={() => go(r.route)}>
                <b>{r.item.label}</b>
                <span>{r.item.kind === "example" ? r.item.topic ?? "" : `page ${r.item.page}`}{r.item.title ? ` · ${r.item.title}` : ""}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
