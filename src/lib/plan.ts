import { EXERCISE_BY_ID, EXERCISES, type Focus, type Level } from './exercises.ts';

export type Sex = 'male' | 'female';

export type Profile = {
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  /** Self-estimated body fat % from onboarding */
  bodyFat: number;
  level: Level;
  daysPerWeek: 3 | 4;
  /** show lb / ft-in; values are still stored in kg / cm */
  imperial?: boolean;
};

export type Step = {
  exerciseId: string;
  sets: number;
  /** reps, or seconds for timed exercises */
  target: number;
  restSec: number;
};

export const TOTAL_WEEKS = 8;
const FOCI: Focus[] = ['upper', 'lower', 'obliques', 'stability'];

export const totalSessions = (daysPerWeek: number) => TOTAL_WEEKS * daysPerWeek;

/** 0-based session index → 1-based week/day */
export function sessionInfo(index: number, daysPerWeek: number) {
  return { week: Math.floor(index / daysPerWeek) + 1, day: (index % daysPerWeek) + 1 };
}

const rotate = <T>(list: T[], k: number) => (list.length ? list.map((_, i) => list[(i + k) % list.length]) : list);

/** Deterministic workout for a session: 2 moves on the session's focus, 2 from other areas, harder every week. */
export function buildWorkout(level: Level, index: number, daysPerWeek: number): Step[] {
  const { week } = sessionInfo(index, daysPerWeek);
  const focus = FOCI[index % FOCI.length];
  // Hardest allowed moves first, so higher levels get harder variations.
  const pool = EXERCISES.filter((e) => e.level <= level).sort((a, b) => b.level - a.level);
  const main = rotate(pool.filter((e) => e.focus === focus), week).slice(0, 2);
  const others = FOCI.filter((f) => f !== focus)
    .map((f, i) => rotate(pool.filter((e) => e.focus === f), week + i)[0])
    .filter(Boolean)
    .slice(0, 4 - main.length);

  const sets = Math.min(4, (level === 1 ? 2 : 3) + (week >= 5 ? 1 : 0));
  const growth = 1 + 0.1 * (week - 1);
  return [...main, ...others].map((e) => ({
    exerciseId: e.id,
    sets,
    target: e.kind === 'time' ? Math.round((e.base * growth) / 5) * 5 : Math.round(e.base * growth),
    restSec: Math.max(20, 40 - 2 * (week - 1)),
  }));
}

export type Phase =
  | { type: 'demo'; seconds: number; exerciseId: string }
  | { type: 'work'; exerciseId: string; set: number; sets: number; target: number; timed: boolean }
  | { type: 'rest'; seconds: number; nextExerciseId: string };

export const GET_READY_SEC = 10;

/**
 * Flatten a workout into the player's phases. Every exercise opens with a watch-the-form demo
 * (the get-ready countdown, or the rest after the previous exercise), then work/rest between its sets.
 */
export function workoutPhases(steps: Step[]): Phase[] {
  const phases: Phase[] = [];
  steps.forEach((s, i) => {
    phases.push({ type: 'demo', seconds: i === 0 ? GET_READY_SEC : steps[i - 1].restSec, exerciseId: s.exerciseId });
    const timed = EXERCISE_BY_ID[s.exerciseId].kind === 'time';
    for (let set = 1; set <= s.sets; set++) {
      phases.push({ type: 'work', exerciseId: s.exerciseId, set, sets: s.sets, target: s.target, timed });
      if (set < s.sets) phases.push({ type: 'rest', seconds: s.restSec, nextExerciseId: s.exerciseId });
    }
  });
  return phases;
}

/** Rough duration, assuming ~3s per rep and doubling per-side moves. */
export function workoutMinutes(steps: Step[]) {
  const sec = steps.reduce((t, s) => {
    const e = EXERCISE_BY_ID[s.exerciseId];
    const work = (e.kind === 'time' ? s.target : s.target * 3) * (e.perSide ? 2 : 1);
    return t + s.sets * (work + s.restSec);
  }, 0);
  return Math.round(sec / 60);
}

/** Body fat % where abs typically become visible */
export const absBodyFat = (sex: Sex) => (sex === 'male' ? 12 : 19);

/** Daily targets for a moderate fat-loss phase (Mifflin-St Jeor, light activity). */
export function dailyTargets(p: Profile) {
  const bmr = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === 'male' ? 5 : -161);
  const lean = p.bodyFat <= absBodyFat(p.sex);
  const deficit = lean ? 0 : 450;
  const floor = p.sex === 'male' ? 1500 : 1200;
  return {
    calories: Math.max(floor, Math.round((bmr * 1.4 - deficit) / 50) * 50),
    proteinG: Math.round(p.weightKg * 1.8),
    steps: 8000,
  };
}

/** Rough weeks until visible abs, assuming lean mass is kept and ~0.5 kg/week fat loss. */
export function weeksToAbs(p: Profile, currentWeightKg = p.weightKg) {
  const leanMass = p.weightKg * (1 - p.bodyFat / 100);
  const goalWeight = leanMass / (1 - absBodyFat(p.sex) / 100);
  return Math.max(0, Math.ceil((currentWeightKg - goalWeight) / 0.5));
}

/** Local-date key, e.g. 2026-11-20 */
export function dayKey(d = new Date()) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Consecutive active days ending today (or yesterday, so the streak survives until tonight). */
export function streak(activeDays: Iterable<string>, today = new Date()) {
  const days = new Set(activeDays);
  const d = new Date(today);
  if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1);
  let count = 0;
  while (days.has(dayKey(d))) {
    count++;
    d.setDate(d.getDate() - 1);
  }
  return count;
}

export const XP = { workout: 100, habit: 10 } as const;
export const levelFromXp = (xp: number) => ({ level: Math.floor(xp / 500) + 1, into: (xp % 500) / 500 });
