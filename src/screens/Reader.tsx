import { useEffect, useRef, useState } from "react";
import { bookById, conceptById, lessonById, sectionById, shortRef, slug, unitOfSection } from "../pack";
import { makeProblem, type GenParams, type Problem } from "../engine/problems";
import { makeRng } from "../engine/rng";
import type { SectionBlock } from "../content/types";
import { update, useStore, uid, type Highlight } from "../store";
import { Inline } from "../ui/Text";
import { Visual } from "../ui/Visual";
import { Steps } from "../ui/Steps";
import { go } from "../router";

const rng = makeRng();

interface Sel { para: string; start: number; end: number; text: string }

function offsetIn(el: HTMLElement, node: Node, off: number): number {
  const r = document.createRange();
  r.setStart(el, 0);
  r.setEnd(node, off);
  return r.toString().length;
}

export function Reader({ id, block, onWord }: { id: string; block?: number; onWord: (w: string) => void }) {
  const sec = sectionById.get(id)!;
  const st = useStore();
  const [sel, setSel] = useState<Sel | null>(null);
  const [open, setOpen] = useState<Highlight | null>(null);
  const unit = unitOfSection(id);
  const idx = unit.sections.findIndex((s) => s.id === id);
  const prev = unit.sections[idx - 1], nxt = unit.sections[idx + 1];

  useEffect(() => {
    if (block === undefined) { window.scrollTo({ top: 0 }); return; }
    const el = document.getElementById(`b${block}`);
    if (el) {
      el.scrollIntoView({ block: "center" });
      el.classList.add("flash");
      setTimeout(() => el.classList.remove("flash"), 1800);
    }
  }, [id, block]);

  // Watch text selection inside paragraphs, to offer highlighting.
  useEffect(() => {
    const onSel = () => {
      const s = document.getSelection();
      if (!s || s.isCollapsed || !s.rangeCount) return setSel(null);
      const r = s.getRangeAt(0);
      const host = (n: Node | null) => (n instanceof HTMLElement ? n : n?.parentElement)?.closest<HTMLElement>("[data-para]");
      const a = host(r.startContainer), b = host(r.endContainer);
      if (!a || a !== b) return setSel(null);
      const start = offsetIn(a, r.startContainer, r.startOffset);
      const end = offsetIn(a, r.endContainer, r.endOffset);
      const text = r.toString().trim();
      if (!text) return setSel(null);
      setSel({ para: a.dataset.para!, start, end, text });
    };
    document.addEventListener("selectionchange", onSel);
    return () => document.removeEventListener("selectionchange", onSel);
  }, []);

  const addHighlight = (color: Highlight["color"], withNote = false) => {
    if (!sel) return;
    const h: Highlight = { id: uid(), ...sel, color, at: Date.now() };
    update((s) => ({ ...s, highlights: [...s.highlights.filter((x) => !(x.para === h.para && x.start < h.end && x.end > h.start)), h] }));
    document.getSelection()?.removeAllRanges();
    setSel(null);
    if (withNote) setOpen(h);
  };

  const hlFor = (para: string) => st.highlights.filter((h) => h.para === para);

  return (
    <article className="reader">
      <header className="sec-head">
        <button className="link back" onClick={() => go(`unit-${unit.unit.num}`)}>← Unit {unit.unit.num}: {unit.unit.title}</button>
        <p className="kicker">Section {sec.num} · pages {sec.pages[0]}–{sec.pages[1]}</p>
        <h1>{sec.title}</h1>
      </header>

      {sec.blocks.map((b, i) => (
        <BlockView key={i} b={b} i={i} para={`${sec.id}:${i}`} highlights={hlFor(`${sec.id}:${i}`)} onWord={onWord} onHighlight={setOpen} done={st.done} />
      ))}

      <nav className="sec-nav">
        {prev ? <button className="secondary" onClick={() => go(`read-${slug(prev.id)}`)}>← {prev.num} {prev.title}</button> : <span />}
        {nxt ? <button className="secondary" onClick={() => go(`read-${slug(nxt.id)}`)}>{nxt.num} {nxt.title} →</button> : <span />}
      </nav>

      {sel && (
        <div className="selbar" role="toolbar" onMouseDown={(e) => e.preventDefault()}>
          <button className="sw sun" onClick={() => addHighlight("sun")} aria-label="Highlight yellow" />
          <button className="sw sky" onClick={() => addHighlight("sky")} aria-label="Highlight blue" />
          <button className="secondary" onClick={() => addHighlight("sun", true)}>Add a note</button>
          <button className="link" onClick={() => { document.getSelection()?.removeAllRanges(); setSel(null); }}>Cancel</button>
        </div>
      )}

      {open && <HighlightSheet h={open} onClose={() => setOpen(null)} />}
    </article>
  );
}

function RefChip({ id }: { id?: string }) {
  if (!id || !bookById.has(id)) return null;
  return <span className="ref">{shortRef(id)}</span>;
}

function BlockView({ b, i, para, highlights, onWord, onHighlight, done }: {
  b: SectionBlock; i: number; para: string; highlights: Highlight[]; onWord: (w: string) => void; onHighlight: (h: Highlight) => void; done: Record<string, boolean>;
}) {
  const [am, setAm] = useState(false);
  switch (b.type) {
    case "heading":
      return <h2 id={`b${i}`}>{b.text} <RefChip id={b.ref} /></h2>;
    case "para":
      return <p id={`b${i}`} data-para={para} className="para"><Inline text={b.text} onWord={onWord} highlights={highlights} onHighlight={onHighlight} /></p>;
    case "key": {
      const c = b.concept ? conceptById.get(b.concept) : undefined;
      return (
        <div id={`b${i}`} className="key">
          <div className="key-top"><span className="key-term">{c?.term ?? "Key idea"}</span><RefChip id={b.ref} /></div>
          <p data-para={para}><Inline text={b.text} onWord={onWord} highlights={highlights} onHighlight={onHighlight} /></p>
          {c?.am && (
            <>
              <button className="link" onClick={() => setAm(!am)}>{am ? "Hide Amharic" : "Explain in Amharic"}</button>
              {am && <p className="am" lang="am"><span className="badge">draft</span> {c.am}</p>}
            </>
          )}
        </div>
      );
    }
    case "try": {
      const l = lessonById.get(b.lesson)!;
      const n = l.blocks.filter((_, k) => done[`${l.id}:${k}`]).length;
      return (
        <button id={`b${i}`} className="card try" onClick={() => go(`lesson-${slug(l.id)}`)}>
          <span className="card-kicker">Lesson</span>
          <span className="card-title">{b.text}</span>
          <span className="dots">{l.blocks.map((_, k) => <i key={k} className={done[`${l.id}:${k}`] ? "on" : ""} />)}</span>
          <span className="card-meta">{n === l.blocks.length ? "Done. Practise again" : n ? `${n} of ${l.blocks.length} parts done` : "Start"}</span>
        </button>
      );
    }
    case "example":
      return <ExampleCard id={`b${i}`} refId={b.ref} text={b.text} practice={b.practice} onWord={onWord} />;
    case "exercise": {
      const item = bookById.get(b.ref)!;
      return (
        <button id={`b${i}`} className="card exercise" onClick={() => go(`exercise-${slug(b.ref)}`)}>
          <span className="card-kicker">In your book</span>
          <span className="card-title">{item.label}, page {item.page}</span>
          <span className="card-meta">Hints and a similar question to practise</span>
        </button>
      );
    }
    case "activity": {
      const item = bookById.get(b.ref)!;
      return (
        <div id={`b${i}`} className="activity">
          <span className="card-kicker">{item.label}, page {item.page}</span>
          <p><Inline text={b.text} onWord={onWord} /></p>
        </div>
      );
    }
  }
}

function ExampleCard({ id, refId, text, practice, onWord }: { id: string; refId: string; text: string; practice?: GenParams; onWord: (w: string) => void }) {
  const item = bookById.get(refId)!;
  const [p, setP] = useState<Problem | null>(null);
  const [all, setAll] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const twin = () => { setP(makeProblem(practice!, rng)); setAll(false); };
  return (
    <div id={id} className="example" ref={top}>
      <span className="card-kicker">{item.label}{item.topic ? ` · ${item.topic}` : ""}</span>
      <p><Inline text={text} onWord={onWord} /></p>
      {practice && !p && <button className="secondary" onClick={twin}>Work through a twin</button>}
      {p && (
        <div className="twin">
          <p className="prompt"><Inline text={p.prompt} /></p>
          {p.given.length > 0 && <ul className="given">{p.given.map((g) => <li key={g.name}><b>{g.name}</b> = {g.text}</li>)}</ul>}
          {p.answer.type === "choice" && <ul className="opts">{p.answer.choices.map((c, k) => <li key={k}><Inline text={c.label} /></li>)}</ul>}
          {p.visual && <Visual v={p.visual} reveal={all} />}
          <Steps steps={p.steps} stepwise onAllShown={() => setAll(true)} />
          {all && <p className="answer">Answer: <Inline text={p.answerText} /></p>}
          <button className="link" onClick={twin}>Another twin</button>
        </div>
      )}
    </div>
  );
}

function HighlightSheet({ h, onClose }: { h: Highlight; onClose: () => void }) {
  const [note, setNote] = useState(h.note ?? "");
  const save = () => {
    update((s) => ({ ...s, highlights: s.highlights.map((x) => (x.id === h.id ? { ...x, note: note.trim() || undefined } : x)) }));
    onClose();
  };
  const remove = () => {
    update((s) => ({ ...s, highlights: s.highlights.filter((x) => x.id !== h.id) }));
    onClose();
  };
  return (
    <div className="sheet-wrap" onClick={onClose}>
      <div className="sheet" role="dialog" aria-label="Highlight" onClick={(e) => e.stopPropagation()}>
        <blockquote className={`hl-${h.color}`}>{h.text}</blockquote>
        <label htmlFor="note">Your note</label>
        <textarea id="note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Write it in your own words, in English or Amharic" />
        <div className="row">
          <button className="primary" onClick={save}>Save</button>
          <button className="link danger" onClick={remove}>Remove highlight</button>
        </div>
      </div>
    </div>
  );
}
