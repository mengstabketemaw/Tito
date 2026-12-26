// Shape of a content pack (one JSON file per textbook unit). See SPEC.md section 4.

import type { GenParams } from "../engine/problems";
import type { Misconception } from "../engine/diagnose";

export type BookKind = "section" | "definition" | "theorem" | "example" | "activity" | "exercise" | "summary" | "review";

export interface BookItem {
  id: string;
  kind: BookKind;
  num?: string;
  section?: string | null;
  topic?: string | null;
  page: number; // printed page number
  label: string; // exactly how a student would say it: "Example 1, page 13"
  title?: string;
}

export interface Gloss {
  simple_en: string;
  example: string;
  forms: string[];
  am?: string;
  am_status?: "draft" | "reviewed";
}

export interface Concept {
  id: string;
  term: string;
  notation?: string;
  definition: string; // our own words
  am?: string; // short Amharic explanation, math terms kept in English
  am_status?: "draft" | "reviewed";
  page: number;
  ref?: string; // "Definition 1.7"
  book_refs: string[]; // bookmap ids this concept is the home of
}

export type SectionBlock =
  | { type: "heading"; text: string; ref?: string }
  | { type: "para"; text: string; ref?: string }
  | { type: "key"; text: string; ref?: string; concept?: string } // a definition box
  | { type: "try"; lesson: string; text: string }
  | { type: "example"; ref: string; text: string; practice?: GenParams }
  | { type: "exercise"; ref: string }
  | { type: "activity"; ref: string; text: string };

export interface Section {
  id: string;
  num: string;
  title: string;
  pages: [number, number];
  blocks: SectionBlock[];
}

export type TeachVisual =
  | { type: "venn"; sets: Record<string, (string | number)[]>; labels?: Record<string, string>; shade?: string; U?: (string | number)[] }
  | { type: "grid"; rows: (string | number)[]; cols: (string | number)[]; rowName: string; colName: string }
  | { type: "venn_count"; labels: [string, string]; aOnly: number; both: number; bOnly: number; neither?: number }
  | { type: "triangle"; a: string; b: string; c: string; angle?: boolean; angleLabel?: string }
  | { type: "polygon"; n: number; diagonals?: boolean; allDiagonals?: boolean; radius?: boolean }
  | { type: "plane"; arrows: { from: [number, number]; to: [number, number]; label?: string; tone?: "blue" | "coral" | "sun" }[]; size?: number }
  | { type: "similar"; small: [string, string, string]; big: [string, string, string] };

export interface Teach {
  angle: "story" | "everyday" | "word" | "visual" | "contrast" | "book";
  text: string;
  visual?: TeachVisual;
}

export interface ConceptBlock {
  kind: "concept";
  concept: string;
  title?: string;
  mastery: number; // right answers in a row needed
  teach: Teach[];
  practice: GenParams;
  misconceptions: Misconception[];
}

export interface MixedBlock {
  kind: "mixed";
  title: string;
  count: number;
  practice: GenParams[];
  misconceptions?: Misconception[];
}

export interface Lesson {
  id: string;
  title: string;
  section: string;
  blocks: (ConceptBlock | MixedBlock)[];
}

export interface ExerciseHelp {
  ref: string; // bookmap id
  concepts: string[];
  lesson: string;
  hints: string[];
  practice: GenParams;
}

export interface Erratum { ref: string; page: number; note: string; status: "to_check" | "confirmed" }

export interface Pack {
  schema_version: 2;
  pack: { id: string; subject: string; grade: number; lang: string; book: string };
  unit: { id: string; num: number; title: string; pages: [number, number]; intro: string; outcomes: string[] };
  bookmap: BookItem[];
  glossary: Record<string, Gloss>;
  concepts: Concept[];
  sections: Section[];
  lessons: Lesson[];
  exercises: ExerciseHelp[];
  errata: Erratum[];
  to_check: string[]; // things to confirm against the printed book
}
