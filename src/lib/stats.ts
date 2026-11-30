import { dayKey } from './plan.ts';

/**
 * One finished set: what the user actually did (reps, or seconds held for timed moves).
 * `workout` is the attempt's start time, unique even when a quit workout is retried at the same plan session.
 */
export type SetLog = { date: string; workout: number; exerciseId: string; set: number; target: number; done: number; timed: boolean };

export type ExerciseStat = {
  exerciseId: string;
  sets: number;
  reps: number;
  seconds: number;
  /** best single set: reps, or seconds held */
  best: number;
  /** distinct workouts this exercise was trained in */
  workouts: number;
  lastDate: string;
};

export function totals(logs: SetLog[]) {
  return logs.reduce(
    (t, l) => ({ sets: t.sets + 1, reps: t.reps + (l.timed ? 0 : l.done), seconds: t.seconds + (l.timed ? l.done : 0) }),
    { sets: 0, reps: 0, seconds: 0 },
  );
}

/** Per-exercise history, most recently trained first. */
export function exerciseStats(logs: SetLog[]): ExerciseStat[] {
  const stats = new Map<string, ExerciseStat>();
  const workouts = new Map<string, Set<number>>();
  for (const l of logs) {
    const s = stats.get(l.exerciseId) ?? { exerciseId: l.exerciseId, sets: 0, reps: 0, seconds: 0, best: 0, workouts: 0, lastDate: l.date };
    const seen = workouts.get(l.exerciseId) ?? new Set<number>();
    seen.add(l.workout);
    workouts.set(l.exerciseId, seen);
    stats.set(l.exerciseId, {
      ...s,
      sets: s.sets + 1,
      reps: s.reps + (l.timed ? 0 : l.done),
      seconds: s.seconds + (l.timed ? l.done : 0),
      best: Math.max(s.best, l.done),
      workouts: seen.size,
      lastDate: l.date > s.lastDate ? l.date : s.lastDate,
    });
  }
  return [...stats.values()].sort((a, b) => b.lastDate.localeCompare(a.lastDate) || b.sets - a.sets);
}

/** Sets finished on each of the last `days` days, oldest first, ending today. */
export function recentDays(logs: SetLog[], days = 7, today = new Date()) {
  const counts = new Map<string, number>();
  for (const l of logs) counts.set(l.date, (counts.get(l.date) ?? 0) + 1);
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(today);
    d.setDate(d.getDate() - (days - 1 - i));
    return { date: dayKey(d), day: d.getDay(), sets: counts.get(dayKey(d)) ?? 0 };
  });
}
