/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { exerciseStats, recentDays, totals, type SetLog } from './stats.ts';

const log = (over: Partial<SetLog>): SetLog => ({ date: '2026-11-20', workout: 100, exerciseId: 'crunch', set: 1, target: 15, done: 15, timed: false, ...over });

const logs: SetLog[] = [
  log({}),
  log({ set: 2, done: 12 }),
  log({ exerciseId: 'plank', target: 30, done: 25, timed: true }),
  log({ date: '2026-11-22', workout: 200, done: 18 }),
];

test('totals split reps from seconds held', () => {
  assert.deepEqual(totals(logs), { sets: 4, reps: 45, seconds: 25 });
});

test('exerciseStats: per-exercise totals, best set, workouts, most recent first', () => {
  const [crunch, plank] = exerciseStats(logs);
  assert.deepEqual(crunch, { exerciseId: 'crunch', sets: 3, reps: 45, seconds: 0, best: 18, workouts: 2, lastDate: '2026-11-22' });
  assert.deepEqual(plank, { exerciseId: 'plank', sets: 1, reps: 0, seconds: 25, best: 25, workouts: 1, lastDate: '2026-11-20' });
});

test('recentDays counts sets per day, ending today', () => {
  const days = recentDays(logs, 3, new Date(2026, 10, 22));
  assert.deepEqual(days.map((d) => [d.date, d.sets]), [['2026-11-20', 3], ['2026-11-21', 0], ['2026-11-22', 1]]);
});
