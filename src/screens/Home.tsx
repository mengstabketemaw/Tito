import { useState } from "react";
import { course, pack, slug } from "../pack";
import type { Pack } from "../content/types";
import { currentStreak, useStore, type State } from "../store";
import { go } from "../router";
import { Venn } from "../ui/Venn";
import { GoTo } from "./GoTo";

const lessonDone = (st: State, id: string) => {
  const l = pack.lessons.find((x) => x.id === id)!;
  return l.blocks.every((_, i) => st.done[`${id}:${i}`]);
};

/** The whole book: every unit, with the ones that have lessons ready. */
export function Home() {
  const st = useStore();
  const [demo, setDemo] = useState(false);
  const ready = course.units.filter((u) => u.pack);
  const doneCount = pack.lessons.filter((l) => lessonDone(st, l.id)).length;
  const nextLesson = pack.lessons.find((l) => !lessonDone(st, l.id));
  const started = Object.keys(st.done).length > 0;

  return (
    <div className="home">
      <section className="hero">
        <div className="hero-text">
          <p className="kicker">{course.book}</p>
          <h1>{course.title}</h1>
          <p className="lede">Read each section in simple English, tap any hard word, and practise until it clicks. Every page, example and exercise number matches your printed book.</p>
          <div className="row">
            {nextLesson && (
              <button className="primary" onClick={() => go(started ? `lesson-${slug(nextLesson.id)}` : `unit-1`)}>
                {started ? `Continue: ${nextLesson.title}` : "Start with Unit 1"}
              </button>
            )}
            <button className="secondary" onClick={() => go("notebook")}>My notebook</button>
          </div>
        </div>
        <button className="hero-pic" onClick={() => setDemo(!demo)} aria-label="Switch the picture between union and intersection">
          <Venn names={["F", "C"]} env={{ F: ["Abebe", "Sara", "Dawit", "Yonas"], C: ["Sara", "Lidya", "Yonas", "Hana"] }} labels={{ F: "Football team", C: "Chess club" }} shade={demo ? "F & C" : "F | C"} reveal />
          <span className="pic-cap">{demo ? "Intersection F ∩ C: in both clubs" : "Union F ∪ C: in either club"} · tap to switch</span>
        </button>
      </section>

      <section className="stats">
        <div><b>{currentStreak(st)}</b><span>day streak</span></div>
        <div><b>{st.xp}</b><span>XP</span></div>
        <div><b>{doneCount}/{pack.lessons.length}</b><span>lessons done</span></div>
      </section>

      <GoTo />

      <section className="units">
        <h2>Units</h2>
        {course.units.map((u) => {
          const ls = u.pack?.lessons ?? [];
          const d = ls.filter((l) => lessonDone(st, l.id)).length;
          return (
            <button key={u.num} className={`unit-row${u.pack ? "" : " soon"}`} disabled={!u.pack} onClick={() => go(`unit-${u.num}`)}>
              <span className="sec-num">{u.num}</span>
              <span className="sec-title">{u.title}</span>
              <span className="sec-pages">from page {u.page}</span>
              {u.pack ? (
                <>
                  <span className="bar"><i style={{ width: `${ls.length ? (100 * d) / ls.length : 0}%` }} /></span>
                  <span className="sec-meta">{d} of {ls.length} lessons{u.pack.bookmap.every((b) => b.kind === "section") ? " · book numbers coming" : ""}</span>
                </>
              ) : (
                <span className="sec-meta wide">Coming soon · {u.sections.map((s) => s[1]).join(" · ")}</span>
              )}
            </button>
          );
        })}
        <p className="muted small">{ready.length} of {course.units.length} units have lessons so far.</p>
      </section>

      <footer className="foot">
        <p>Tito follows the MoE Grade 9 Mathematics student textbook (2023). It points to the book's pages, definitions, examples and exercises and explains them in its own words. Keep your printed book next to you.</p>
      </footer>
    </div>
  );
}

/** One unit: its sections, pages and progress. */
export function UnitHome({ p }: { p: Pack }) {
  const st = useStore();
  const ls = p.lessons;
  const nextLesson = ls.find((l) => !lessonDone(st, l.id));
  const started = ls.some((l) => l.blocks.some((_, i) => st.done[`${l.id}:${i}`]));
  return (
    <div className="home">
      <button className="link back" onClick={() => go("home")}>← All units</button>
      <section className="unit-head">
        <p className="kicker">Unit {p.unit.num} · pages {p.unit.pages[0]}–{p.unit.pages[1]}</p>
        <h1>{p.unit.title}</h1>
        <p className="lede">{p.unit.intro}</p>
        <div className="row">
          {nextLesson && (
            <button className="primary" onClick={() => go(started ? `lesson-${slug(nextLesson.id)}` : `read-${slug(p.sections[0].id)}`)}>
              {started ? `Continue: ${nextLesson.title}` : "Start reading"}
            </button>
          )}
        </div>
        <details className="outcomes">
          <summary>What you will be able to do</summary>
          <ul>{p.unit.outcomes.map((o) => <li key={o}>{o}</li>)}</ul>
        </details>
      </section>

      <GoTo unit={p.unit.num} />

      <section className="sections">
        <h2>Section by section</h2>
        {p.sections.map((s) => {
          const sl = ls.filter((l) => l.section === s.id);
          const d = sl.filter((l) => lessonDone(st, l.id)).length;
          return (
            <button key={s.id} className="sec-row" onClick={() => go(`read-${slug(s.id)}`)}>
              <span className="sec-num">{s.num}</span>
              <span className="sec-title">{s.title}</span>
              <span className="sec-pages">pages {s.pages[0]}–{s.pages[1]}</span>
              <span className="bar"><i style={{ width: `${sl.length ? (100 * d) / sl.length : 0}%` }} /></span>
              <span className="sec-meta">{d} of {sl.length} lessons</span>
            </button>
          );
        })}
      </section>
    </div>
  );
}
