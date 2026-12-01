/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { EXERCISES } from './exercises.ts';
import { DEMOS, demoPoints, mixPose, VIEW, WRONG } from './figure.ts';

const samples = (ms: number) => Array.from({ length: 40 }, (_, i) => (i * ms) / 10);

test('every exercise has a demo', () => {
  for (const e of EXERCISES) assert.ok(DEMOS[e.id], `missing demo for ${e.id}`);
});

test('figures stay inside the viewbox and on the floor (or bar)', () => {
  for (const [id, demo] of Object.entries(DEMOS)) {
    for (const t of samples(demo.ms ?? 900)) {
      const pts = Object.values(demoPoints(demo, t));
      for (const [x, y] of pts) {
        assert.ok(x > -2 && x < VIEW.w + 2 && y > -2 && y < VIEW.h, `${id} out of view at ${t}ms: ${x.toFixed(1)},${y.toFixed(1)}`);
      }
      const ys = pts.map((p) => p[1]);
      if (!demo.hang) assert.ok(Math.abs(Math.max(...ys) - (VIEW.floor - 3)) < 1e-6, `${id} not grounded`);
    }
  }
});

test('anchor joint stays put while animating', () => {
  const d = DEMOS['mountain-climber'];
  const x0 = demoPoints(d, 0).hand[0];
  for (const t of samples(500)) assert.ok(Math.abs(demoPoints(d, t).hand[0] - x0) < 1e-6);
});

test('angles blend the short way round', () => {
  const p = mixPose({ torso: 350, arm: [0, 0], leg: [0, 0] }, { torso: 10, arm: [0, 0], leg: [0, 0] }, 0.5);
  assert.ok(Math.abs(((p.torso % 360) + 360) % 360) < 1e-9 || Math.abs(p.torso - 360) < 1e-9);
});

test('every wrong-form clip names one of its exercise mistakes', () => {
  const byId = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));
  for (const [id, w] of Object.entries(WRONG)) {
    assert.ok(byId[id], `wrong clip for unknown exercise ${id}`);
    assert.ok(byId[id].mistakes.includes(w.mistake), `${id}: "${w.mistake}" is not in its mistakes`);
  }
});
