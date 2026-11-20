export type Focus = 'upper' | 'lower' | 'obliques' | 'stability';
export type Level = 1 | 2 | 3;

export type Exercise = {
  id: string;
  name: string;
  focus: Focus;
  level: Level;
  /** reps = counted reps, time = hold/work seconds */
  kind: 'reps' | 'time';
  /** Week-1 target: reps, or seconds */
  base: number;
  /** true when reps are per side */
  perSide?: boolean;
  cues: string[];
  mistakes: string[];
};

// shortcut: no video/animation per exercise yet, add a `media` field when the content is shot.
export const EXERCISES: Exercise[] = [
  // Upper abs / flexion
  { id: 'crunch', name: 'Crunch', focus: 'upper', level: 1, kind: 'reps', base: 15,
    cues: ['Ribs toward hips', 'Exhale on the way up', 'Chin off chest'], mistakes: ['Pulling on the neck', 'Using momentum'] },
  { id: 'reverse-crunch', name: 'Reverse Crunch', focus: 'lower', level: 1, kind: 'reps', base: 12,
    cues: ['Curl hips off the floor', 'Lower slowly'], mistakes: ['Swinging the legs', 'Arching the lower back'] },
  { id: 'dead-bug', name: 'Dead Bug', focus: 'stability', level: 1, kind: 'reps', base: 8, perSide: true,
    cues: ['Lower back glued to floor', 'Opposite arm and leg move together'], mistakes: ['Back lifting off floor', 'Rushing'] },
  { id: 'plank', name: 'Forearm Plank', focus: 'stability', level: 1, kind: 'time', base: 30,
    cues: ['Squeeze glutes', 'Straight line head to heels'], mistakes: ['Hips sagging', 'Holding breath'] },
  { id: 'side-plank', name: 'Side Plank', focus: 'obliques', level: 1, kind: 'time', base: 20, perSide: true,
    cues: ['Elbow under shoulder', 'Hips high'], mistakes: ['Hips dropping', 'Rolling forward'] },
  { id: 'heel-taps', name: 'Heel Taps', focus: 'obliques', level: 1, kind: 'reps', base: 12, perSide: true,
    cues: ['Shoulders slightly lifted', 'Reach side to side'], mistakes: ['Neck strain', 'Head dropping between reps'] },
  { id: 'bird-dog', name: 'Bird Dog', focus: 'stability', level: 1, kind: 'reps', base: 8, perSide: true,
    cues: ['Reach long, not high', 'Keep hips square'], mistakes: ['Rotating the hips', 'Arching the back'] },
  { id: 'glute-bridge-march', name: 'Bridge March', focus: 'lower', level: 1, kind: 'reps', base: 10, perSide: true,
    cues: ['Hips stay level', 'Brace the core'], mistakes: ['Hips dropping on each march'] },

  // Level 2
  { id: 'bicycle', name: 'Bicycle Crunch', focus: 'obliques', level: 2, kind: 'reps', base: 12, perSide: true,
    cues: ['Shoulder toward opposite knee', 'Slow and controlled'], mistakes: ['Elbow-flapping', 'Speeding up'] },
  { id: 'leg-raise', name: 'Lying Leg Raise', focus: 'lower', level: 2, kind: 'reps', base: 10,
    cues: ['Press lower back down', 'Lower in 3 seconds'], mistakes: ['Back arching at the bottom'] },
  { id: 'hollow-hold', name: 'Hollow Hold', focus: 'stability', level: 2, kind: 'time', base: 20,
    cues: ['Lower back pressed down', 'Arms by ears'], mistakes: ['Back lifting', 'Legs too low too soon'] },
  { id: 'russian-twist', name: 'Russian Twist', focus: 'obliques', level: 2, kind: 'reps', base: 12, perSide: true,
    cues: ['Rotate the ribcage, not just arms', 'Tall chest'], mistakes: ['Rounding the back'] },
  { id: 'mountain-climber', name: 'Mountain Climber', focus: 'lower', level: 2, kind: 'time', base: 30,
    cues: ['Shoulders over wrists', 'Drive knees to chest'], mistakes: ['Hips bouncing high'] },
  { id: 'v-crunch', name: 'V-Crunch', focus: 'upper', level: 2, kind: 'reps', base: 10,
    cues: ['Meet in the middle', 'Control the descent'], mistakes: ['Jerking up with arms'] },
  { id: 'plank-shoulder-tap', name: 'Plank Shoulder Tap', focus: 'stability', level: 2, kind: 'reps', base: 10, perSide: true,
    cues: ['Feet wide', 'No hip sway'], mistakes: ['Rocking side to side'] },

  // Level 3
  { id: 'v-up', name: 'V-Up', focus: 'upper', level: 3, kind: 'reps', base: 10,
    cues: ['Legs straight', 'Reach for toes'], mistakes: ['Bending knees', 'Crashing down'] },
  { id: 'hanging-knee-raise', name: 'Hanging Knee Raise', focus: 'lower', level: 3, kind: 'reps', base: 10,
    cues: ['Curl the pelvis up', 'No swinging'], mistakes: ['Swinging', 'Only lifting knees to hip height'] },
  { id: 'side-plank-dip', name: 'Side Plank Hip Dip', focus: 'obliques', level: 3, kind: 'reps', base: 12, perSide: true,
    cues: ['Lower hip a few inches', 'Drive back up'], mistakes: ['Hips rolling back'] },
  { id: 'ab-rollout', name: 'Ab Rollout', focus: 'stability', level: 3, kind: 'reps', base: 8,
    cues: ['Tuck pelvis', 'Only go as far as you can control'], mistakes: ['Lower back sagging'] },
  { id: 'windshield-wiper', name: 'Windshield Wiper', focus: 'obliques', level: 3, kind: 'reps', base: 8, perSide: true,
    cues: ['Shoulders stay down', 'Slow rotation'], mistakes: ['Using momentum'] },
];

export const EXERCISE_BY_ID: Record<string, Exercise> = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));
