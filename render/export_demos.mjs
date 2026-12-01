// Prints every clip to render as JSON for render/render_demo.py: each exercise's demo (glowing its target
// focus) plus `<id>-wrong` for the common-mistake clips (glowing red where the bad form strains).
import { EXERCISE_BY_ID } from '../src/lib/exercises.ts';
import { DEMOS, WRONG } from '../src/lib/figure.ts';

const clips = Object.fromEntries(Object.entries(DEMOS).map(([id, d]) => [id, { ...d, focus: EXERCISE_BY_ID[id].focus }]));
for (const [id, w] of Object.entries(WRONG)) clips[`${id}-wrong`] = { ...w.demo, bad: true, strain: w.strain ?? null };
console.log(JSON.stringify(clips));
