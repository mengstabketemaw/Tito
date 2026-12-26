# Tito

A study app for the Ethiopian Grade 9 Mathematics textbook (MoE, 2023). It sits next to the printed book: students read short explanations that point to the book's pages, definitions, examples and exercises, and practise with lessons that check every answer, say *why* a wrong answer is wrong, and re-teach with a different explanation until it clicks.

The first unit is done: **Unit 1, Further on Sets** (all 5 sections, pages 1–26).

## What a student can do

- **Read** each section in simple English, with the book's numbers kept (Definition 1.7, Example 1 page 13, Exercise 1.5) so they can switch between the app and the printed book.
- **Tap a dotted word** (corresponding, respectively, such that, ...) to get a simple meaning, an example and Amharic.
- **Highlight** any text in two colours and **add notes**. Everything lands in the **Notebook**.
- **Learn by lessons**: a note with a picture, then a worked example step by step, then practice. A wrong answer gets a diagnosis ("You picked only the elements in both sets. That is the intersection.") plus the right answer and the steps, then a new explanation from a different angle. A part is mastered after 2–3 right in a row.
- **Find it from the book**: type "Exercise 1.5", "page 15" or "Example 2 p17" and jump there.
- **Exercise help** for every exercise in the book: what it tests, hints one at a time, and a twin question with new numbers.
- Works **offline** once opened, on a computer or a phone (install it from the browser menu: "Add to Home screen").

## How it is built

| Part | Where | What it does |
|---|---|---|
| Engine | `src/engine/` | Set maths, a small set-expression language (`(A | B)'`), problem generators, worked steps and wrong-answer diagnosis. **Every answer is computed, never typed by hand.** |
| Content pack | `content/g9-math-u1.json` | One JSON file per unit: book map with printed pages, reading sections, concepts, lessons, exercise hints, glossary, errata to check. See `src/content/types.ts`. |
| App | `src/screens/`, `src/ui/` | React + TypeScript + Vite, installable offline web app (PWA). Progress, highlights and notes are saved on the device. |
| Checks | `tests/` | Engine tests, content checks (every book item has a home in the app, every misconception can actually happen, every generator works), and UI smoke tests. |

Stack choice: a web app first, because the web version matters as much as the phone (students focus better on a computer), and one codebase covers both. An Android APK can wrap the same build later (Tauri 2, reusing the Gloss Reader release setup, or Capacitor).

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # engine, content and UI checks
npm run build      # offline web app in dist/
```

Pushing to `main` runs the tests and publishes the app with GitHub Pages, once Pages is turned on (Settings > Pages > Source: GitHub Actions).

## Editing the content

Edit `content/g9-math-u1.json`, then run `npm run check:content`. The rules the checks enforce:

- Our own words only. Never copy the textbook's sentences, questions or pictures; point to them by number and page.
- Every concept lesson needs at least two explanations from different angles (story, everyday, word, visual, contrast).
- Misconceptions are matched by data (`equals:A & B`, `missing`, `pick:said_equal`, `num:no_subtract`), so the message is shown only when the student really made that mistake.
- Amharic text is marked `draft` until a person has checked it.

Things still to confirm against the printed book are listed in the pack under `to_check` and `errata`.

## Note on the textbook

The app follows the MoE curriculum and refers to the official textbook by page and number, but does not reproduce it. Before charging money or partnering, check the rules for using MoE textbook material.
