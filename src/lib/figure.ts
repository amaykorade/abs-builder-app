/**
 * Side-view stick-figure model. Poses are absolute joint angles in degrees
 * (0 = right, 90 = up, 180 = left, 270 = down); the figure is solved with
 * forward kinematics, grounded on the floor, and animated by blending poses.
 */

type Pair = [number, number];

export type Pose = {
  /** hip → shoulder */
  torso: number;
  /** shoulder → head, defaults to torso */
  head?: number;
  /** lower-back angle for the 3D renderer's spine curl (render/render_demo.py), defaults to torso */
  pelvis?: number;
  /** near arm: upper, forearm */
  arm: Pair;
  /** near leg: thigh, shin */
  leg: Pair;
  /** far side limbs, default to the near side */
  arm2?: Pair;
  leg2?: Pair;
  /** 3D renderer: ms to reach this key from the previous one (default: the demo's `ms`) */
  ms?: number;
  /** 3D renderer: ms to hold this key before moving on */
  hold?: number;
  /** 3D renderer: the body swings through this key without stopping (e.g. the middle of a side-to-side move) */
  pass?: boolean;
  /** 3D renderer: muscle glow at this key, 0–1 (default 0 for the first key, 1 for the rest) */
  glow?: number;
  /** 3D renderer only: extra rotation of a rig bone (and everything below it) about a world axis or its own length, for twists and side bends */
  rot?: Record<string, ['x' | 'y' | 'z' | 'self', number]>;
};

export type Joint = 'hip' | 'shoulder' | 'hand' | 'hand2' | 'foot' | 'foot2' | 'knee';

export type Demo = {
  frames: Pose[];
  /** joint that stays put while the rest moves, defaults to hip */
  anchor?: Joint;
  /** hanging from a bar instead of standing on the floor */
  hang?: boolean;
  /** ms per transition between frames */
  ms?: number;
  /** 3D renderer only: pose in the body's front plane (side planks) instead of the side plane */
  plane?: 'front';
  /** 3D renderer: limbs whose hands/feet stay planted where they touch down in the first key (IK) */
  pins?: ('hands' | 'feet')[];
  /** 3D renderer: chest rises and falls; on by default, `false` to turn off */
  breathe?: boolean;
  /** 3D renderer only: camera [azimuth, elevation] in degrees, swung from the side (or front) view toward the feet, and optional zoom (>1 = closer) */
  cam?: [number, number] | [number, number, number];
};

export type Point = [number, number];
export type Points = Record<'hip' | 'shoulder' | 'head' | 'elbow' | 'hand' | 'knee' | 'foot' | 'elbow2' | 'hand2' | 'knee2' | 'foot2', Point>;

/** Viewbox is 100 × 60 units. */
export const VIEW = { w: 100, h: 60, floor: 54, bar: 6 } as const;
export const LEN = { torso: 30, neck: 9, head: 5.5, upper: 14, fore: 13, thigh: 18, shin: 17 } as const;

const rad = (d: number) => (d * Math.PI) / 180;
const step = ([x, y]: Point, deg: number, len: number): Point => [x + len * Math.cos(rad(deg)), y - len * Math.sin(rad(deg))];

/** Joint positions relative to the hip at the origin. */
export function solve(p: Pose): Points {
  const hip: Point = [0, 0];
  const shoulder = step(hip, p.torso, LEN.torso);
  const [a, a2, l, l2] = [p.arm, p.arm2 ?? p.arm, p.leg, p.leg2 ?? p.leg];
  const elbow = step(shoulder, a[0], LEN.upper);
  const elbow2 = step(shoulder, a2[0], LEN.upper);
  const knee = step(hip, l[0], LEN.thigh);
  const knee2 = step(hip, l2[0], LEN.thigh);
  return {
    hip, shoulder, elbow, elbow2, knee, knee2,
    head: step(shoulder, p.head ?? p.torso, LEN.neck),
    hand: step(elbow, a[1], LEN.fore),
    hand2: step(elbow2, a2[1], LEN.fore),
    foot: step(knee, l[1], LEN.shin),
    foot2: step(knee2, l2[1], LEN.shin),
  };
}

/** Shortest-way angle blend, so 350° → 10° turns 20°, not 340°. */
const mixAngle = (a: number, b: number, t: number) => a + ((((b - a) % 360) + 540) % 360 - 180) * t;
const mixPair = (a: Pair, b: Pair, t: number): Pair => [mixAngle(a[0], b[0], t), mixAngle(a[1], b[1], t)];

export function mixPose(a: Pose, b: Pose, t: number): Pose {
  return {
    torso: mixAngle(a.torso, b.torso, t),
    head: mixAngle(a.head ?? a.torso, b.head ?? b.torso, t),
    arm: mixPair(a.arm, b.arm, t),
    leg: mixPair(a.leg, b.leg, t),
    arm2: mixPair(a.arm2 ?? a.arm, b.arm2 ?? b.arm, t),
    leg2: mixPair(a.leg2 ?? a.leg, b.leg2 ?? b.leg, t),
  };
}

const transform = (pts: Points, dx: number, dy: number, z = 1) =>
  Object.fromEntries(Object.entries(pts).map(([k, [x, y]]) => [k, [x * z + dx, y * z + dy]])) as Points;
const shift = (pts: Points, dx: number, dy: number) => transform(pts, dx, dy);

/** Pose at time `ms`, scaled to fit, grounded (or hung), anchor joint fixed, whole movement centred. */
export function demoPoints(demo: Demo, ms: number): Points {
  const n = demo.frames.length;
  const dur = demo.ms ?? 900;
  const pos = (ms / dur) % n;
  const i = Math.floor(pos);
  const ease = (1 - Math.cos(Math.PI * (pos - i))) / 2;
  const pose = n === 1 ? demo.frames[0] : mixPose(demo.frames[i], demo.frames[(i + 1) % n], ease);

  const place = (pts: Points) => {
    const ys = Object.values(pts).map((p) => p[1]);
    const dy = demo.hang ? VIEW.bar - Math.min(pts.hand[1], pts.hand2[1]) : VIEW.floor - 3 - Math.max(...ys);
    return shift(pts, 0, dy);
  };

  const anchor = demo.anchor ?? 'hip';
  const z = fitScale(demo);
  const { minX, maxX } = extents(demo);
  const anchorX = VIEW.w / 2 - ((minX + maxX) / 2) * z;
  const pts = transform(solve(pose), 0, 0, z);
  return place(shift(pts, anchorX - pts[anchor][0], 0));
}

/** Unscaled extent of the whole movement: x relative to the anchor joint, tallest single keyframe. */
function extents(demo: Demo) {
  const anchor = demo.anchor ?? 'hip';
  let minX = Infinity, maxX = -Infinity, height = 0;
  for (const f of demo.frames) {
    const p = solve(f);
    const pts = Object.values(p);
    for (const [x] of pts) {
      minX = Math.min(minX, x - p[anchor][0]);
      maxX = Math.max(maxX, x - p[anchor][0]);
    }
    const ys = pts.map(([, y]) => y);
    height = Math.max(height, Math.max(...ys) - Math.min(...ys));
  }
  return { minX, maxX, height };
}

/** Scale so the movement fills the frame, leaving room for the head and limb thickness. */
export function fitScale(demo: Demo) {
  const { minX, maxX, height } = extents(demo);
  const room = demo.hang ? VIEW.h - VIEW.bar - 6 : VIEW.floor - 3 - 10;
  return Math.min(1.5, (VIEW.w * 0.86) / (maxX - minX), room / height);
}

// Reusable base poses.
type Rot = NonNullable<Pose['rot']>;
const supine: Pose = { torso: 180, arm: [345, 0], leg: [55, 285] };
/** 3D: palms flat on the floor (fingers toward the head) and, when kneeling, insteps flat behind. */
const palms: Rot = { 'wrist.R': ['x', -90], 'wrist.L': ['x', -90] };
const insteps: Rot = { 'foot.R': ['x', 90], 'foot.L': ['x', 90] };
const highPlank: Pose = { torso: 14, head: 10, arm: [270, 270], arm2: [270, 270], leg: [194, 194], leg2: [194, 194], rot: { ...palms } };
const forearmPlank: Pose = { torso: 6, head: 4, arm: [270, 0], leg: [186, 186] };
/** Front view: on the right forearm (rotated to point at the camera), body in one line, top arm up. */
const sidePlank: Pose = { torso: 165, head: 165, arm: [270, 270], arm2: [90, 90], leg: [345, 345], rot: { 'lowerarm01.R': ['x', -90] } };
/** Arms out in a T on the floor, both legs swung sideways together. */
const wipe = (deg: number): Rot => ({
  'upperarm01.R': ['z', -90], 'upperarm01.L': ['z', 90], 'upperleg01.R': ['y', deg], 'upperleg01.L': ['y', deg],
});
/** Russian-twist seat: leaning back on the sit bones, feet hovering, hands together in front of the chest. */
const vSit: Pose = { torso: 125, head: 115, arm: [330, 60], leg: [40, 355] };
const slump: Pose = { torso: 110, pelvis: 150, head: 85, arm: [330, 60], leg: [40, 355] };
/** Kneeling on hands and knees: palms flat, insteps flat. */
const tabletop: Pose = { torso: 8, head: 3, arm: [270, 270], arm2: [270, 270], leg: [270, 180], leg2: [270, 180], rot: { ...palms, ...insteps } };
/** Hips lifted in a bridge, feet planted, arms flat beside the body. */
const bridge: Pose = { torso: 205, head: 200, arm: [318, 0], leg: [15, 280], leg2: [15, 280] };
/** Heel taps: side-bend the upper back, arms angled out past the legs. */
const tap = (deg: number): Rot => ({
  spine04: ['z', deg * 0.25], spine03: ['z', deg * 0.35], spine02: ['z', deg * 0.4], 'upperarm01.R': ['z', -18], 'upperarm01.L': ['z', 18],
});
const twist = (deg: number): Rot => ({ spine03: ['self', deg / 2], spine01: ['self', deg / 2] });

// shortcut: side-view only, so rotation moves (twists, wipers) are approximated; replace with filmed demos later.
export const DEMOS: Record<string, Demo> = {
  // Arms held above the knees the whole rep so the 3D hands never pass through the thighs.
  crunch: {
    pins: ['feet'],
    frames: [
      { ...supine, arm: [36, 36], ms: 700, hold: 350, glow: 0.15 }, // lying, braced
      { ...supine, torso: 150, pelvis: 180, head: 128, arm: [30, 30], ms: 900, hold: 450 }, // curl up, ribs to hips, chin off chest
      { ...supine, torso: 170, pelvis: 180, head: 160, arm: [34, 34], ms: 1000, glow: 0.45 }, // slow lower
    ],
  },
  'reverse-crunch': {
    anchor: 'shoulder', pins: ['hands'],
    frames: [
      { ...supine, leg: [90, 0], ms: 1100, hold: 250, glow: 0.3 }, // knees over hips, shins level
      { ...supine, torso: 196, leg: [125, 35], ms: 800, hold: 300 }, // curl the hips off the floor
    ],
  },
  'dead-bug': {
    pins: [],
    frames: [
      { ...supine, arm: [90, 90], leg: [90, 0], ms: 900, hold: 200, glow: 0.4 }, // arms up, knees over hips
      { ...supine, arm: [176, 176], leg: [90, 0], arm2: [90, 90], leg2: [8, 4], ms: 1300, hold: 250 }, // right arm + left leg reach long
      { ...supine, arm: [90, 90], leg: [90, 0], ms: 900, hold: 200, glow: 0.4 },
      { ...supine, arm: [90, 90], leg: [8, 4], arm2: [176, 176], leg2: [90, 0], ms: 1300, hold: 250 }, // left arm + right leg
    ],
  },
  plank: {
    anchor: 'foot', pins: ['hands'], breathe: true,
    frames: [{ ...forearmPlank, ms: 1300, hold: 1600, glow: 0.7 }, { ...forearmPlank, torso: 6.6, leg: [186.6, 186.6], ms: 1300, hold: 1600 }],
  },
  'side-plank': {
    plane: 'front', anchor: 'foot', breathe: true,
    frames: [{ ...sidePlank, ms: 1300, hold: 1600, glow: 0.7 }, { ...sidePlank, torso: 166, head: 166, leg: [346, 346], ms: 1300, hold: 1600 }],
  },
  'heel-taps': {
    cam: [70, 32, 1.3], // from the feet end, so the side-to-side reach reads clearly
    frames: [
      { ...supine, torso: 162, head: 150, arm: [345, 345], rot: tap(0), ms: 700, glow: 0.6, pass: true },
      { ...supine, torso: 162, head: 150, arm: [345, 345], rot: tap(32), ms: 700, hold: 120 }, // side-bend, fingers to the right heel
      { ...supine, torso: 162, head: 150, arm: [345, 345], rot: tap(0), ms: 700, glow: 0.6, pass: true },
      { ...supine, torso: 162, head: 150, arm: [345, 345], rot: tap(-32), ms: 700, hold: 120 },
    ],
  },
  'bird-dog': {
    frames: [
      { ...tabletop, ms: 900, hold: 250, glow: 0.4 },
      { ...tabletop, arm: [5, 5], leg2: [185, 185], rot: { 'wrist.L': palms['wrist.L'], 'foot.R': insteps['foot.R'] }, ms: 1100, hold: 450 }, // right arm + left leg long
      { ...tabletop, ms: 900, hold: 250, glow: 0.4 },
      { ...tabletop, arm2: [5, 5], leg: [185, 185], rot: { 'wrist.R': palms['wrist.R'], 'foot.L': insteps['foot.L'] }, ms: 1100, hold: 450 }, // left arm + right leg
    ],
  },
  'glute-bridge-march': {
    anchor: 'shoulder', pins: ['hands'],
    frames: [
      { ...bridge, ms: 650, hold: 250, glow: 0.6 },
      { ...bridge, leg: [75, 0], ms: 600, hold: 300 }, // right knee up, hips stay level
      { ...bridge, ms: 650, hold: 250, glow: 0.6 },
      { ...bridge, leg2: [75, 0], ms: 600, hold: 300 },
    ],
  },
  bicycle: {
    cam: [25, 22],
    frames: [
      { torso: 155, head: 145, arm: [130, 300], leg: [110, 15], leg2: [15, 15], rot: twist(-40), ms: 620, hold: 40 }, // left elbow to right knee
      { torso: 155, head: 145, arm: [130, 300], leg: [15, 15], leg2: [110, 15], rot: twist(40), ms: 620, hold: 40 },
    ],
  },
  'leg-raise': {
    pins: ['hands'],
    frames: [
      { ...supine, leg: [8, 8], ms: 2000, hold: 350, glow: 0.35 }, // heels hover just off the floor
      { ...supine, leg: [88, 88], ms: 1300, hold: 300 }, // legs up, lower back flat
    ],
  },
  'hollow-hold': {
    breathe: true,
    frames: [
      { torso: 165, head: 160, arm: [165, 165], leg: [18, 18], ms: 1300, hold: 1600, glow: 0.7 },
      { torso: 164.5, head: 159.5, arm: [165.5, 165.5], leg: [18.5, 18.5], ms: 1300, hold: 1600 },
    ],
  },
  'russian-twist': {
    cam: [35, 25],
    frames: [
      { ...vSit, rot: twist(0), ms: 380, glow: 0.5, pass: true },
      { ...vSit, rot: twist(45), ms: 420, hold: 160 }, // rotate from the ribs, hands follow
      { ...vSit, rot: twist(0), ms: 380, glow: 0.5, pass: true },
      { ...vSit, rot: twist(-45), ms: 420, hold: 160 },
    ],
  },
  'mountain-climber': {
    anchor: 'hand', pins: ['hands'],
    frames: [
      { ...highPlank, ms: 260, glow: 0.6, pass: true },
      { ...highPlank, leg: [320, 175], leg2: highPlank.leg, ms: 300, hold: 60 }, // drive the right knee in
      { ...highPlank, ms: 260, glow: 0.6, pass: true },
      { ...highPlank, leg2: [320, 175], ms: 300, hold: 60 },
    ],
  },
  'v-crunch': {
    frames: [
      { torso: 172, arm: [172, 172], leg: [10, 10], ms: 1000, hold: 250, glow: 0.3 }, // long and hovering
      { torso: 130, head: 120, arm: [40, 40], leg: [55, 55], ms: 800, hold: 350 }, // meet in the middle
    ],
  },
  'plank-shoulder-tap': {
    anchor: 'foot',
    frames: [
      { ...highPlank, ms: 450, hold: 200, glow: 0.6 },
      { ...highPlank, arm: [215, 60], rot: { 'wrist.L': palms['wrist.L'] }, ms: 450, hold: 250 }, // right hand to left shoulder
      { ...highPlank, ms: 450, hold: 200, glow: 0.6 },
      { ...highPlank, arm2: [215, 60], rot: { 'wrist.R': palms['wrist.R'] }, ms: 450, hold: 250 },
    ],
  },
  'v-up': {
    frames: [
      { torso: 180, arm: [180, 180], leg: [2, 2], ms: 1100, hold: 300, glow: 0.3 },
      { torso: 125, head: 115, arm: [50, 50], leg: [58, 58], ms: 800, hold: 300 }, // hands reach for the toes
    ],
  },
  'hanging-knee-raise': {
    hang: true, anchor: 'hand', cam: [40, 8],
    frames: [
      { torso: 90, head: 60, arm: [90, 90], leg: [270, 270], ms: 1300, hold: 300, glow: 0.3 },
      { torso: 100, head: 72, arm: [90, 90], leg: [40, 285], ms: 1000, hold: 400 }, // knees above the hips, pelvis curls
    ],
  },
  'side-plank-dip': {
    plane: 'front', anchor: 'foot', pins: [],
    frames: [
      { ...sidePlank, ms: 900, hold: 300, glow: 0.6 },
      { ...sidePlank, torso: 146, pelvis: 150, head: 152, leg: [355, 355], ms: 900, hold: 200 }, // hips lower toward the floor
    ],
  },
  'ab-rollout': {
    anchor: 'knee',
    frames: [
      { torso: 22, head: 14, arm: [275, 275], leg: [262, 170], rot: { ...insteps }, ms: 1400, hold: 300, glow: 0.3 },
      { torso: 8, head: 6, arm: [348, 348], leg: [205, 170], rot: { ...insteps }, ms: 1600, hold: 300 }, // roll out long, ribs down
    ],
  },
  'windshield-wiper': {
    cam: [60, 30],
    frames: [
      { ...supine, leg: [90, 90], rot: wipe(0), ms: 900, glow: 0.5, pass: true },
      { ...supine, leg: [90, 90], rot: wipe(55), ms: 900, hold: 250 }, // legs together sweep right
      { ...supine, leg: [90, 90], rot: wipe(0), ms: 900, glow: 0.5, pass: true },
      { ...supine, leg: [90, 90], rot: wipe(-55), ms: 900, hold: 250 },
    ],
  },
};

export type Wrong = {
  /** one of the exercise's `mistakes`, shown under the ✗ clip */
  mistake: string;
  /** 3D renderer: where the bad form loads the body, glowing red */
  strain?: 'neck' | 'lowback';
  demo: Demo;
};

/** The most visible mistake per exercise, rendered as a ✗ clip. Tempo mistakes (momentum, rushing) can't be seen in a loop, so they're left out. */
export const WRONG: Record<string, Wrong> = {
  crunch: {
    mistake: 'Pulling on the neck', strain: 'neck',
    demo: {
      pins: ['feet'],
      frames: [
        { ...supine, arm: [155, 325], ms: 600, hold: 250, glow: 0.1 },
        { ...supine, torso: 150, pelvis: 180, head: 82, arm: [112, 290], ms: 650, hold: 300 }, // yanked up by the head, chin jammed down
        { ...supine, torso: 172, pelvis: 180, head: 150, arm: [150, 320], ms: 600, glow: 0.3 },
      ],
    },
  },
  'reverse-crunch': {
    mistake: 'Arching the lower back', strain: 'lowback',
    demo: {
      anchor: 'shoulder', pins: ['hands'],
      frames: [
        { ...supine, leg: [90, 0], ms: 500, hold: 150, glow: 0.1 },
        { ...supine, torso: 194, pelvis: 158, leg: [14, 2], ms: 500, hold: 300 }, // legs swing down, back pops up
      ],
    },
  },
  'dead-bug': {
    mistake: 'Back lifting off floor', strain: 'lowback',
    demo: {
      pins: [],
      frames: [
        { ...supine, arm: [90, 90], leg: [90, 0], ms: 800, hold: 200, glow: 0.1 },
        { ...supine, torso: 194, pelvis: 158, arm: [176, 176], leg: [90, 0], arm2: [90, 90], leg2: [4, 0], ms: 900, hold: 500 },
      ],
    },
  },
  plank: {
    mistake: 'Hips sagging', strain: 'lowback',
    demo: {
      anchor: 'foot', pins: ['hands'],
      frames: [
        { ...forearmPlank, ms: 1000, hold: 700, glow: 0 },
        { ...forearmPlank, torso: 42, pelvis: 356, head: 22, leg: [178, 178], ms: 1500, hold: 900 }, // hips slowly sink, back arches
      ],
    },
  },
  'side-plank': {
    mistake: 'Hips dropping', strain: 'lowback',
    demo: {
      plane: 'front', anchor: 'foot', pins: [],
      frames: [
        { ...sidePlank, ms: 1000, hold: 700, glow: 0 },
        { ...sidePlank, torso: 146, pelvis: 150, head: 152, leg: [355, 355], ms: 1500, hold: 900 }, // hips sag toward the floor
      ],
    },
  },
  'heel-taps': {
    mistake: 'Neck strain', strain: 'neck',
    demo: {
      cam: [70, 32, 1.3], // from the feet end, so the side-to-side reach reads clearly
      frames: [
        { ...supine, torso: 162, head: 115, arm: [345, 345], rot: tap(0), ms: 700, pass: true }, // chin cranked to the chest
        { ...supine, torso: 162, head: 115, arm: [345, 345], rot: tap(32), ms: 700, hold: 120 },
        { ...supine, torso: 162, head: 115, arm: [345, 345], rot: tap(0), ms: 700, pass: true },
        { ...supine, torso: 162, head: 115, arm: [345, 345], rot: tap(-32), ms: 700, hold: 120 },
      ],
    },
  },
  'bird-dog': {
    mistake: 'Arching the back', strain: 'lowback',
    demo: {
      frames: [
        { ...tabletop, ms: 800, hold: 250, glow: 0.1 },
        { ...tabletop, pelvis: 20, head: 20, arm: [25, 25], leg2: [208, 208], rot: { 'wrist.L': palms['wrist.L'], 'foot.R': insteps['foot.R'] }, ms: 900, hold: 500 }, // leg kicked too high
      ],
    },
  },
  'glute-bridge-march': {
    mistake: 'Hips dropping on each march', strain: 'lowback',
    demo: {
      anchor: 'shoulder', pins: ['hands'],
      frames: [
        { ...bridge, ms: 600, hold: 250, glow: 0.1 },
        { ...bridge, torso: 190, head: 192, leg: [70, 355], leg2: [28, 285], ms: 600, hold: 400 },
      ],
    },
  },
  'leg-raise': {
    mistake: 'Back arching at the bottom', strain: 'lowback',
    demo: {
      pins: ['hands'],
      frames: [
        { ...supine, torso: 194, pelvis: 158, leg: [3, 3], ms: 700, hold: 300 }, // legs dropped fast, lower back pops off the floor
        { ...supine, leg: [85, 85], ms: 1200, hold: 200, glow: 0.1 },
      ],
    },
  },
  'hollow-hold': {
    mistake: 'Back lifting', strain: 'lowback',
    demo: {
      frames: [
        { torso: 165, head: 160, arm: [165, 165], leg: [18, 18], ms: 1000, hold: 700, glow: 0 },
        { torso: 178, pelvis: 148, head: 165, arm: [165, 165], leg: [5, 5], ms: 1400, hold: 900 }, // legs drop, lower back lifts
      ],
    },
  },
  'russian-twist': {
    mistake: 'Rounding the back', strain: 'lowback',
    demo: {
      cam: [35, 25],
      frames: [
        { ...slump, rot: twist(25), ms: 500, hold: 120 }, // slumped, rounded back, only the arms swing
        { ...slump, rot: twist(-25), ms: 500, hold: 120 },
      ],
    },
  },
  'mountain-climber': {
    mistake: 'Hips bouncing high', strain: 'lowback',
    demo: {
      anchor: 'hand', pins: ['hands'],
      frames: [
        { ...highPlank, ms: 260, glow: 0.3 },
        { ...highPlank, torso: 0, head: 355, leg: [320, 175], leg2: [214, 214], ms: 300, hold: 60 },
        { ...highPlank, ms: 260, glow: 0.3 },
        { ...highPlank, torso: 0, head: 355, leg: [214, 214], leg2: [320, 175], ms: 300, hold: 60 },
      ],
    },
  },
  'v-up': {
    mistake: 'Bending knees',
    demo: {
      frames: [
        { torso: 180, arm: [180, 180], leg: [2, 2], ms: 1000, hold: 300, glow: 0.2 },
        { torso: 125, head: 115, arm: [50, 50], leg: [95, 30], ms: 800, hold: 300 }, // knees tuck instead of legs staying long
      ],
    },
  },
  'hanging-knee-raise': {
    mistake: 'Only lifting knees to hip height',
    demo: {
      hang: true, anchor: 'hand', cam: [40, 8],
      frames: [
        { torso: 90, head: 60, arm: [90, 90], leg: [270, 270], ms: 1100, hold: 300, glow: 0.2 },
        { torso: 98, head: 65, arm: [90, 90], leg: [10, 270], ms: 900, hold: 300 },
      ],
    },
  },
  'ab-rollout': {
    mistake: 'Lower back sagging', strain: 'lowback',
    demo: {
      anchor: 'knee', pins: [],
      frames: [
        { torso: 22, head: 14, arm: [275, 275], leg: [262, 170], rot: { ...insteps }, ms: 1200, hold: 300, glow: 0.1 },
        { torso: 10, pelvis: 340, head: 8, arm: [348, 348], leg: [205, 170], rot: { ...insteps }, ms: 1600, hold: 500 }, // hips sink at full reach
      ],
    },
  },
};
