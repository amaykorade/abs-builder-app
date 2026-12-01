import assert from 'node:assert/strict';
import { test } from 'node:test';

import { units } from './units.ts';

test('imperial round-trips and formats height', () => {
  const u = units(true);
  assert.equal(u.toWeight(75), 165.3);
  assert.ok(Math.abs(u.fromWeight(u.toWeight(75)) - 75) < 0.05);
  assert.equal(u.height(175), '5′9″');
  assert.equal(units(false).height(175), '175 cm');
});

test('inches snap to halves', () => {
  assert.equal(units(true).toLength(175), 69);
  assert.equal(units(true).toLength(85), 33.5);
});
