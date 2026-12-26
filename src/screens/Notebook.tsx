import { pack, sectionById, slug } from "../pack";
import { update, useStore } from "../store";
import { go } from "../router";

/** Everything the student highlighted, noted and saved, in book order. */
export function Notebook({ onWord }: { onWord: (w: string) => void }) {
  const st = useStore();
  const bySection = pack.sections
    .map((s) => ({ s, hs: st.highlights.filter((h) => h.para.startsWith(`${s.id}:`)).sort((a, b) => +a.para.split(":")[1] - +b.para.split(":")[1] || a.start - b.start) }))
    .filter((x) => x.hs.length);
  return (
    <div className="notebook">
      <button className="link back" onClick={() => go("home")}>← Unit {pack.unit.num}</button>
      <h1>My notebook</h1>
      <p className="muted">Your highlights, notes and saved words. Select any text while reading to add more.</p>

      <h2>Saved words</h2>
      {st.words.length === 0 && <p className="muted">Tap a dotted word while reading, then "Save word".</p>}
      <div className="chips static">
        {st.words.map((w) => (
          <span key={w} className="chip word">
            <button className="link" onClick={() => onWord(w)}>{w}</button>
            <button className="x" aria-label={`remove ${w}`} onClick={() => update((s) => ({ ...s, words: s.words.filter((x) => x !== w) }))}>×</button>
          </span>
        ))}
      </div>

      <h2>Highlights and notes</h2>
      {bySection.length === 0 && <p className="muted">Nothing yet.</p>}
      {bySection.map(({ s, hs }) => (
        <section key={s.id}>
          <h3>{s.num} {sectionById.get(s.id)?.title} <span className="muted">pages {s.pages[0]}–{s.pages[1]}</span></h3>
          {hs.map((h) => (
            <button key={h.id} className="nb-item" onClick={() => go(`read-${slug(s.id)}-b${h.para.split(":")[1]}`)}>
              <span className={`hl-${h.color}`}>{h.text}</span>
              {h.note && <span className="note">{h.note}</span>}
            </button>
          ))}
        </section>
      ))}
    </div>
  );
}
