import { useState } from "react";
import { pack, slug } from "../pack";
import { currentStreak, useStore } from "../store";
import { go } from "../router";
import { Venn } from "../ui/Venn";
import { GoTo } from "./GoTo";

export function Home() {
  const st = useStore();
  const [demo, setDemo] = useState(false);
  const lessonDone = (id: string) => {
    const l = pack.lessons.find((x) => x.id === id)!;
    return l.blocks.every((_, i) => st.done[`${id}:${i}`]);
  };
  const doneCount = pack.lessons.filter((l) => lessonDone(l.id)).length;
  const nextLesson = pack.lessons.find((l) => !lessonDone(l.id));
  const started = Object.keys(st.done).length > 0;

  return (
    <div className="home">
      <section className="hero">
        <div className="hero-text">
          <p className="kicker">Grade 9 Mathematics · Unit {pack.unit.num} · pages {pack.unit.pages[0]}–{pack.unit.pages[1]}</p>
          <h1>{pack.unit.title}</h1>
          <p className="lede">{pack.unit.intro}</p>
          <div className="row">
            {nextLesson && (
              <button className="primary" onClick={() => go(started ? `lesson-${slug(nextLesson.id)}` : `read-${slug(pack.sections[0].id)}`)}>
                {started ? `Continue: ${nextLesson.title}` : "Start reading"}
              </button>
            )}
            <button className="secondary" onClick={() => go("notebook")}>My notebook</button>
          </div>
        </div>
        <button className="hero-pic" onClick={() => setDemo(!demo)} aria-label="Show the union in the picture">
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

      <section className="sections">
        <h2>The unit, section by section</h2>
        {pack.sections.map((s) => {
          const ls = pack.lessons.filter((l) => l.section === s.id);
          const d = ls.filter((l) => lessonDone(l.id)).length;
          return (
            <button key={s.id} className="sec-row" onClick={() => go(`read-${slug(s.id)}`)}>
              <span className="sec-num">{s.num}</span>
              <span className="sec-title">{s.title}</span>
              <span className="sec-pages">pages {s.pages[0]}–{s.pages[1]}</span>
              <span className="bar"><i style={{ width: `${ls.length ? (100 * d) / ls.length : 0}%` }} /></span>
              <span className="sec-meta">{d} of {ls.length} lessons</span>
            </button>
          );
        })}
      </section>

      <footer className="foot">
        <p>Tito follows the MoE Grade 9 Mathematics student textbook (2023). It points to the book's pages, definitions, examples and exercises and explains them in its own words. Keep your printed book next to you.</p>
      </footer>
    </div>
  );
}
