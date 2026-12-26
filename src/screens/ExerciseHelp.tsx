import { useState } from "react";
import { bookById, conceptById, exerciseByRef, lessonById, slug } from "../pack";
import { makeProblem, type Problem } from "../engine/problems";
import { makeRng } from "../engine/rng";
import { addXp } from "../store";
import { Question } from "../ui/Question";
import { go } from "../router";

const rng = makeRng();

/** Help for an exercise in the printed book: what it tests, hints, and a twin to practise. */
export function ExerciseHelp({ id }: { id: string }) {
  const ex = exerciseByRef.get(id)!;
  const item = bookById.get(id)!;
  const lesson = lessonById.get(ex.lesson)!;
  const [hints, setHints] = useState(0);
  const [p, setP] = useState<Problem | null>(null);
  const [checked, setChecked] = useState(false);
  const sec = item.section ? `s${item.section}` : lesson.section;
  return (
    <div className="exhelp">
      <button className="link back" onClick={() => go(`read-${slug(sec)}`)}>← Section {sec.slice(1)}</button>
      <p className="kicker">In your book · page {item.page}</p>
      <h1>{item.label}</h1>
      <p>Do this exercise in your printed book. Here is help if you get stuck.</p>

      <h3>What it tests</h3>
      <div className="chips static">
        {ex.concepts.map((c) => <span key={c} className="chip">{conceptById.get(c)?.term}</span>)}
      </div>
      <button className="secondary" onClick={() => go(`lesson-${slug(lesson.id)}`)}>Open the lesson: {lesson.title}</button>

      <h3>Hints</h3>
      <ol className="hints">
        {ex.hints.slice(0, hints).map((h, i) => <li key={i}>{h}</li>)}
      </ol>
      {hints < ex.hints.length && (
        <button className="secondary" onClick={() => setHints(hints + 1)}>{hints ? "Another hint" : "Show a hint"}</button>
      )}

      <h3>A similar question</h3>
      <p className="muted">Same skill, new numbers, so you can check your method before you do the book's.</p>
      {!p && <button className="primary" onClick={() => { setP(makeProblem(ex.practice, rng)); setChecked(false); }}>Give me one</button>}
      {p && (
        <>
          <Question problem={p} onChecked={(v) => { setChecked(true); if (v.correct) addXp(5); }} />
          {checked && <button className="primary main" onClick={() => { setP(makeProblem(ex.practice, rng)); setChecked(false); }}>Another one</button>}
        </>
      )}
    </div>
  );
}
