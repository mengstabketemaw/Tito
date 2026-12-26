// Everything the student does is kept on their own device (localStorage), so the app
// works offline. Sync between devices comes later (SPEC milestone M5).

import { useSyncExternalStore } from "react";

export interface Highlight {
  id: string;
  para: string; // `${sectionId}:${blockIndex}`
  start: number;
  end: number;
  text: string;
  color: "sun" | "sky";
  note?: string;
  at: number;
}

export interface State {
  v: 1;
  done: Record<string, boolean>; // `${lessonId}:${blockIndex}` -> mastered
  xp: number;
  streak: { day: string; count: number };
  highlights: Highlight[];
  words: string[]; // saved glossary words
  answered: number;
}

const KEY = "tito:v1";
const fresh = (): State => ({ v: 1, done: {}, xp: 0, streak: { day: "", count: 0 }, highlights: [], words: [], answered: 0 });

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...fresh(), ...JSON.parse(raw) };
  } catch { /* storage blocked: work without saving */ }
  return fresh();
}

let state = load();
const subs = new Set<() => void>();

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ignore */ }
}

export function update(fn: (s: State) => State) {
  state = fn(state);
  save();
  subs.forEach((f) => f());
}

export function useStore(): State {
  return useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => state);
}

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};
const yesterday = () => {
  const d = new Date(Date.now() - 864e5);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};

/** A day counts toward the streak once the student masters something that day. */
export function markDone(key: string) {
  update((s) => {
    const t = today();
    const streak = s.streak.day === t ? s.streak : { day: t, count: s.streak.day === yesterday() ? s.streak.count + 1 : 1 };
    return { ...s, done: { ...s.done, [key]: true }, streak, xp: s.xp + 20 };
  });
}

export function addXp(n: number) {
  update((s) => ({ ...s, xp: s.xp + n, answered: s.answered + 1 }));
}

export function currentStreak(s: State): number {
  return s.streak.day === today() || s.streak.day === yesterday() ? s.streak.count : 0;
}

export const uid = () => Math.random().toString(36).slice(2, 10);
