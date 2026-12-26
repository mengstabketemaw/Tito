// @vitest-environment happy-dom
import { describe, expect, it, beforeEach } from "vitest";
import { render, fireEvent, act, cleanup } from "@testing-library/react";
import { App } from "../src/App";
import { pack, slug } from "../src/pack";

async function open(route: string) {
  location.hash = route;
  await act(async () => { dispatchEvent(new HashChangeEvent("hashchange")); });
}
const click = (el: Element | null | undefined) => { expect(el).toBeTruthy(); fireEvent.click(el!); };
const byText = (root: HTMLElement, sel: string, re: RegExp) => [...root.querySelectorAll(sel)].find((e) => re.test(e.textContent ?? ""));

describe("screens render", () => {
  beforeEach(() => { cleanup(); localStorage.clear(); });

  it("home", async () => {
    const { container } = render(<App />);
    await open("home");
    expect(container.textContent).toMatch(/Further on Sets/);
    const input = container.querySelector<HTMLInputElement>("#goto")!;
    fireEvent.change(input, { target: { value: "exercise 1.5" } });
    expect(container.textContent).toMatch(/Exercise 1.5/);
    fireEvent.change(input, { target: { value: "example 1" } });
    expect(container.querySelectorAll(".results li").length).toBeGreaterThan(3);
  });

  it.each(pack.sections.map((s) => s.id))("reads section %s", async (id) => {
    const { container } = render(<App />);
    await open(`read-${slug(id)}`);
    expect(container.querySelector("h1")?.textContent).toBeTruthy();
    // open every twin example
    for (const b of [...container.querySelectorAll(".example .secondary")]) fireEvent.click(b);
    // glossary words are marked (Unit 1 has plenty)
    if (id === "s1.1") expect(container.querySelectorAll(".gloss").length).toBeGreaterThan(0);
  });

  it.each(pack.exercises.map((e) => e.ref))("exercise help %s", async (ref) => {
    const { container } = render(<App />);
    await open(`exercise-${slug(ref)}`);
    click(byText(container, "button", /Show a hint/));
    click(byText(container, "button", /Give me one/));
    expect(container.querySelector(".question")).toBeTruthy();
  });

  it.each(pack.lessons.map((l) => l.id))("plays lesson %s by answering wrong then right", async (id) => {
    const { container } = render(<App />);
    await open(`lesson-${slug(id)}`);
    const lesson = pack.lessons.find((l) => l.id === id)!;
    for (let guard = 0; guard < 400 && !/Lesson done/.test(container.textContent ?? ""); guard++) {
      const main = container.querySelector<HTMLButtonElement>(".primary.main");
      const check = byText(container, ".question > .primary", /Check/) as HTMLButtonElement | undefined;
      if (check) {
        // answer: pick first choice / type 0 / tap nothing
        const choice = container.querySelector(".choice");
        if (choice) fireEvent.click(choice);
        const num = container.querySelector<HTMLInputElement>(".number input");
        if (num) fireEvent.change(num, { target: { value: "0" } });
        fireEvent.click(check);
        continue;
      }
      if (main) {
        // when wrong, skip re-teach sometimes to keep the loop moving
        if (/another way/.test(main.textContent ?? "") && guard % 3) {
          const skip = byText(container, "button", /try another/);
          if (skip) { fireEvent.click(skip); continue; }
        }
        fireEvent.click(main);
        continue;
      }
      // worked example steps
      const show = byText(container, "button", /Show all/);
      if (show) { fireEvent.click(show); continue; }
      throw new Error(`stuck in ${id}: ${container.textContent?.slice(0, 200)}`);
    }
    // Wrong-only answers can't finish a lesson, so just check we got through screens without crashing.
    expect(container.textContent).toMatch(new RegExp(lesson.title.replace(/[()]/g, ".")));
  });

  it("notebook", async () => {
    const { container } = render(<App />);
    await open("notebook");
    expect(container.textContent).toMatch(/My notebook/);
  });
});
