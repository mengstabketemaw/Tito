import { pack } from "../pack";
import { update, useStore } from "../store";

/** Word help for "textbook English": simple meaning, an example, and Amharic. */
export function GlossSheet({ word, onClose }: { word: string; onClose: () => void }) {
  const g = pack.glossary[word];
  const st = useStore();
  if (!g) return null;
  const saved = st.words.includes(word);
  return (
    <div className="sheet-wrap" onClick={onClose}>
      <div className="sheet" role="dialog" aria-label={`Meaning of ${word}`} onClick={(e) => e.stopPropagation()}>
        <h3>{word}</h3>
        <p className="mean">{g.simple_en}</p>
        <p className="eg">{g.example}</p>
        {g.am && (
          <p className="am" lang="am">
            {g.am} {g.am_status === "draft" && <span className="badge">draft</span>}
          </p>
        )}
        <div className="row">
          <button className="primary" onClick={() => update((s) => ({ ...s, words: saved ? s.words.filter((w) => w !== word) : [...s.words, word] }))}>
            {saved ? "Saved ✓" : "Save word"}
          </button>
          <button className="link" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}
