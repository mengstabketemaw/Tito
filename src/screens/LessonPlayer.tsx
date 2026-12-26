import { useCallback, useEffect, useMemo, useState } from "react";
import { conceptById, lessonById, pack, slug } from "../pack";
import { makeProblem, type Problem } from "../engine/problems";
import type { Verdict } from "../engine/diagnose";
import { pick, makeRng } from "../engine/rng";
import { addXp, markDone, useStore } from "../store";
import type { ConceptBlock, MixedBlock } from "../content/types";
import { Question } from "../ui/Question";
import { Rich, Inline } from "../ui/Text";
import { Visual } from "../ui/Visual";
import { Steps } from "../ui/Steps";
import { go } from "../router";

type Phase = "teach" | "worked" | "practice" | "finished";
const rng = makeRng();

function newProblem(b: ConceptBlock | MixedBlock): Problem {
  return makeProblem(b.kind === "concept" ? b.practice : pick(rng, b.practice), rng);
}

export function LessonPlayer({ id, onWord }: { id: string; onWord: (w: string) => void }) {
  const lesson = lessonById.get(id)!;
  const st = useStore();
  const key = (i: number) => `${id}:${i}`;
  const firstOpen = lesson.blocks.findIndex((_, i) => !st.done[key(i)]);
  const [bi, setBi] = useState(firstOpen < 0 ? 0 : firstOpen);
  const block = lesson.blocks[bi];
  const [phase, setPhase] = useState<Phase>(block.kind === "concept" ? "teach" : "practice");
  const [teachIdx, setTeachIdx] = useState(0);
  const [reveal, setReveal] = useState(false);
  const [problem, setProblem] = useState<Problem>(() => newProblem(block));
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [streak, setStreak] = useState(0);
  const [count, setCount] = useState(0); // mixed: questions answered
  const [workedDone, setWorkedDone] = useState(false);

  const startBlock = useCallback((i: number) => {
    const b = lesson.blocks[i];
    setBi(i);
    setPhase(b.kind === "concept" ? "teach" : "practice");
    setTeachIdx(0);
    setReveal(false);
    setProblem(newProblem(b));
    setVerdict(null);
    setStreak(0);
    setCount(0);
    window.scrollTo({ top: 0 });
  }, [lesson]);

  const next = () => {
    setProblem(newProblem(block));
    setVerdict(null);
    setWorkedDone(false);
  };

  const finishBlock = () => {
    markDone(key(bi));
    if (bi + 1 < lesson.blocks.length) startBlock(bi + 1);
    else { setPhase("finished"); window.scrollTo({ top: 0 }); }
  };

  const onChecked = (v: Verdict) => {
    setVerdict(v);
    if (v.correct) { addXp(5); setStreak((s) => s + 1); }
    else setStreak(0);
    if (block.kind === "mixed") setCount((c) => c + 1);
  };

  const reteach = () => {
    if (block.kind !== "concept") return;
    setTeachIdx((t) => (t + 1) % block.teach.length);
    setReveal(false);
    setPhase("teach");
    next();
    window.scrollTo({ top: 0 });
  };

  const mastered = block.kind === "concept" ? streak >= block.mastery : count >= block.count;

  // The main button: Enter presses it.
  const primary: { label: string; act: () => void } | null = useMemo(() => {
    if (phase === "teach") return { label: "See a worked example", act: () => { setPhase("worked"); setProblem(newProblem(block)); setWorkedDone(false); } };
    if (phase === "worked") return { label: "Now you try", act: () => { setPhase("practice"); next(); } };
    if (phase === "practice" && verdict) {
      if (mastered) return { label: bi + 1 < lesson.blocks.length ? "Continue" : "Finish lesson", act: finishBlock };
      if (!verdict.correct && block.kind === "concept") return { label: "Explain it another way", act: reteach };
      return { label: "Next question", act: next };
    }
    return null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, verdict, mastered, bi, block]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || !primary || (e.target as HTMLElement)?.tagName === "BUTTON") return;
      e.preventDefault();
      primary.act();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [primary]);

  if (phase === "finished") {
    const idx = pack.lessons.findIndex((l) => l.id === id);
    const nextLesson = pack.lessons[idx + 1];
    return (
      <div className="lesson done-screen">
        <h1>Lesson done</h1>
        <p className="big">{lesson.title}</p>
        <p>You worked through every part. +{20 * lesson.blocks.length} XP.</p>
        <div className="row">
          {nextLesson && <button className="primary" onClick={() => go(`lesson-${slug(nextLesson.id)}`)}>Next: {nextLesson.title}</button>}
          <button className="secondary" onClick={() => go(`read-${slug(lesson.section)}`)}>Back to the reading</button>
        </div>
      </div>
    );
  }

  const concept = block.kind === "concept" ? conceptById.get(block.concept) : undefined;
  const teach = block.kind === "concept" ? block.teach[teachIdx] : undefined;
  const hasShade = teach?.visual && teach.visual.type === "venn" && teach.visual.shade;

  return (
    <div className="lesson">
      <header className="lesson-top">
        <button className="link back" onClick={() => go(`read-${slug(lesson.section)}`)}>← {lesson.title}</button>
        <div className="blocks" aria-label="parts of this lesson">
          {lesson.blocks.map((b, i) => (
            <button key={i} className={`blk${i === bi ? " cur" : ""}${st.done[key(i)] ? " ok" : ""}`} onClick={() => startBlock(i)} title={b.kind === "concept" ? b.title ?? conceptById.get(b.concept)?.term : b.title} />
          ))}
        </div>
      </header>

      <h2 className="block-title">{block.kind === "concept" ? block.title ?? concept?.term : block.title}</h2>

      {phase === "teach" && teach && (
        <section className="teach">
          <Rich text={teach.text} onWord={onWord} />
          {teach.visual && <Visual v={teach.visual} reveal={!hasShade || reveal} />}
          {hasShade && !reveal && <button className="secondary" onClick={() => setReveal(true)}>Show me</button>}
          {concept && (
            <details className="def">
              <summary>Definition{concept.ref ? ` · ${concept.ref}, page ${concept.page}` : ` · page ${concept.page}`}</summary>
              <p><Inline text={concept.definition} onWord={onWord} /></p>
              {concept.am && <p className="am" lang="am"><span className="badge">Amharic · draft</span> {concept.am}</p>}
            </details>
          )}
          {block.kind === "concept" && block.teach.length > 1 && (
            <button className="link" onClick={() => { setTeachIdx((teachIdx + 1) % block.teach.length); setReveal(false); }}>Explain it another way</button>
          )}
        </section>
      )}

      {phase === "worked" && (
        <section className="worked">
          <p className="tag">Worked example</p>
          <p className="prompt"><Inline text={problem.prompt} /></p>
          {problem.given.length > 0 && <ul className="given">{problem.given.map((g) => <li key={g.name}><b>{g.name}</b> = {g.text}</li>)}</ul>}
          {problem.visual && <Visual v={problem.visual} reveal={workedDone} />}
          {problem.answer.type === "choice" && (
            <ul className="opts">{problem.answer.choices.map((c, i) => <li key={i}><Inline text={c.label} /></li>)}</ul>
          )}
          <Steps steps={problem.steps} stepwise onAllShown={() => setWorkedDone(true)} />
          {workedDone && <p className="answer">Answer: <Inline text={problem.answerText} /></p>}
        </section>
      )}

      {phase === "practice" && (
        <section className="practice">
          <p className="tag">
            {block.kind === "concept"
              ? `Your turn · ${Math.min(streak, block.mastery)} of ${block.mastery} right in a row`
              : `Question ${Math.min(count + (verdict ? 0 : 1), block.count)} of ${block.count}`}
          </p>
          <Question problem={problem} misconceptions={block.misconceptions} onChecked={onChecked} />
          {verdict && !verdict.correct && block.kind === "concept" && (
            <button className="link" onClick={next}>Skip the explanation and try another</button>
          )}
        </section>
      )}

      {primary && <button className="primary main" onClick={primary.act}>{primary.label}</button>}
    </div>
  );
}
