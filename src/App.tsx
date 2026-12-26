import { useState } from "react";
import { exerciseByRef, lessonById, packs, sectionById, unslug } from "./pack";
import { useRoute, go } from "./router";
import { Home, UnitHome } from "./screens/Home";
import { Reader } from "./screens/Reader";
import { LessonPlayer } from "./screens/LessonPlayer";
import { Notebook } from "./screens/Notebook";
import { ExerciseHelp } from "./screens/ExerciseHelp";
import { GlossSheet } from "./ui/GlossSheet";

export function App() {
  const route = useRoute();
  const [word, setWord] = useState<string | null>(null);
  let screen = <Home />;

  if (route.startsWith("unit-")) {
    const p = packs.find((x) => String(x.unit.num) === route.slice(5));
    if (p) screen = <UnitHome key={p.unit.num} p={p} />;
  } else if (route.startsWith("read-")) {
    const m = route.slice(5).match(/^(.+?)(?:-b(\d+))?$/)!;
    const id = unslug(m[1], sectionById.keys());
    if (id) screen = <Reader key={id} id={id} block={m[2] ? +m[2] : undefined} onWord={setWord} />;
  } else if (route.startsWith("lesson-")) {
    const id = unslug(route.slice(7), lessonById.keys());
    if (id) screen = <LessonPlayer key={id} id={id} onWord={setWord} />;
  } else if (route.startsWith("exercise-")) {
    const id = unslug(route.slice(9), exerciseByRef.keys());
    if (id) screen = <ExerciseHelp key={id} id={id} />;
  } else if (route === "notebook") screen = <Notebook onWord={setWord} />;

  return (
    <>
      <nav className="topbar">
        <button className="brand" onClick={() => go("home")}>Tito</button>
        <span className="sub">Grade 9 Maths</span>
        <button className="link" onClick={() => go("notebook")}>Notebook</button>
      </nav>
      <main>{screen}</main>
      {word && <GlossSheet word={word} onClose={() => setWord(null)} />}
    </>
  );
}
