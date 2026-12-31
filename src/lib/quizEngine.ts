import type { QuizQuestion } from '../types/pv';

export const EXAM_QUESTION_COUNT = 25;
export const EXAM_DURATION_SECONDS = 20 * 60; // 20 minutes

export interface PreparedExamQuestion {
  id: string;
  category: QuizQuestion['category'];
  question: string;
  options: string[];
  correctIndex: number; // index inside the shuffled options array
  explanation: string;
}

/** Simple deterministic PRNG (Mulberry32) seeded from student UID + attempt timestamp */
export function hashSeed(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng<T>(arr: T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Generates a unique balanced 25-question exam (5 per syllabus category)
 * with shuffled question order AND shuffled answer options per student & attempt.
 */
export function buildShuffledExam(
  bank: QuizQuestion[],
  seedString: string,
  count: number = EXAM_QUESTION_COUNT
): PreparedExamQuestion[] {
  const rng = mulberry32(hashSeed(seedString));
  const categories: QuizQuestion['category'][] = [
    'Fundamentals',
    'ICH & GVP',
    'PvPI / CDSCO',
    'Coding & Assessment',
    'Quality & Ops',
  ];

  const perCat = Math.floor(count / categories.length);
  const picked: QuizQuestion[] = [];
  const usedIds = new Set<string>();

  for (const cat of categories) {
    const pool = shuffleWithRng(
      bank.filter((q) => q.category === cat),
      rng
    );
    const slice = pool.slice(0, perCat);
    for (const q of slice) {
      picked.push(q);
      usedIds.add(q.id);
    }
  }

  // Top up any remaining slots randomly from unused pool
  if (picked.length < count) {
    const rest = shuffleWithRng(
      bank.filter((q) => !usedIds.has(q.id)),
      rng
    );
    picked.push(...rest.slice(0, count - picked.length));
  }

  const ordered = shuffleWithRng(picked, rng);

  return ordered.map((q) => {
    const indexedOpts = q.options.map((text, idx) => ({ text, isCorrect: idx === q.correctIndex }));
    const shuffledOpts = shuffleWithRng(indexedOpts, rng);
    return {
      id: q.id,
      category: q.category,
      question: q.question,
      options: shuffledOpts.map((o) => o.text),
      correctIndex: shuffledOpts.findIndex((o) => o.isCorrect),
      explanation: q.explanation,
    };
  });
}

export function computeRemainingSeconds(
  startedAtMs: number,
  durationSeconds: number = EXAM_DURATION_SECONDS,
  nowMs: number = Date.now()
): number {
  const elapsed = Math.max(0, Math.floor((nowMs - startedAtMs) / 1000));
  return Math.max(0, durationSeconds - elapsed);
}

export function computeElapsedSeconds(
  startedAtMs: number,
  durationSeconds: number = EXAM_DURATION_SECONDS,
  nowMs: number = Date.now()
): number {
  const elapsed = Math.max(1, Math.floor((nowMs - startedAtMs) / 1000));
  return Math.min(durationSeconds, elapsed);
}

export function formatTimer(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
