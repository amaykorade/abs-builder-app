import { useVideoPlayer, VideoView } from 'expo-video';
import { useWindowDimensions, View } from 'react-native';

import { BodyFigure } from '@/components/body-figure';
import { Icon } from '@/components/ui';
import { Colors, MaxContentWidth, Radius, Spacing } from '@/constants/theme';

/** Realistic 3D demo clips rendered by render/render_all.sh (1000×600, looping). Metro needs static requires. */
const CLIPS: Record<string, number> = {
  crunch: require('../../assets/demos/crunch.mp4'),
  'reverse-crunch': require('../../assets/demos/reverse-crunch.mp4'),
  'dead-bug': require('../../assets/demos/dead-bug.mp4'),
  plank: require('../../assets/demos/plank.mp4'),
  'side-plank': require('../../assets/demos/side-plank.mp4'),
  'heel-taps': require('../../assets/demos/heel-taps.mp4'),
  'bird-dog': require('../../assets/demos/bird-dog.mp4'),
  'glute-bridge-march': require('../../assets/demos/glute-bridge-march.mp4'),
  bicycle: require('../../assets/demos/bicycle.mp4'),
  'leg-raise': require('../../assets/demos/leg-raise.mp4'),
  'hollow-hold': require('../../assets/demos/hollow-hold.mp4'),
  'russian-twist': require('../../assets/demos/russian-twist.mp4'),
  'mountain-climber': require('../../assets/demos/mountain-climber.mp4'),
  'v-crunch': require('../../assets/demos/v-crunch.mp4'),
  'plank-shoulder-tap': require('../../assets/demos/plank-shoulder-tap.mp4'),
  'v-up': require('../../assets/demos/v-up.mp4'),
  'hanging-knee-raise': require('../../assets/demos/hanging-knee-raise.mp4'),
  'side-plank-dip': require('../../assets/demos/side-plank-dip.mp4'),
  'ab-rollout': require('../../assets/demos/ab-rollout.mp4'),
  'windshield-wiper': require('../../assets/demos/windshield-wiper.mp4'),
};

/** Common-mistake clips (see WRONG in src/lib/figure.ts), shown with a ✗. */
const WRONG_CLIPS: Record<string, number> = {
  crunch: require('../../assets/demos/crunch-wrong.mp4'),
  'reverse-crunch': require('../../assets/demos/reverse-crunch-wrong.mp4'),
  'dead-bug': require('../../assets/demos/dead-bug-wrong.mp4'),
  plank: require('../../assets/demos/plank-wrong.mp4'),
  'side-plank': require('../../assets/demos/side-plank-wrong.mp4'),
  'heel-taps': require('../../assets/demos/heel-taps-wrong.mp4'),
  'bird-dog': require('../../assets/demos/bird-dog-wrong.mp4'),
  'glute-bridge-march': require('../../assets/demos/glute-bridge-march-wrong.mp4'),
  'leg-raise': require('../../assets/demos/leg-raise-wrong.mp4'),
  'hollow-hold': require('../../assets/demos/hollow-hold-wrong.mp4'),
  'russian-twist': require('../../assets/demos/russian-twist-wrong.mp4'),
  'mountain-climber': require('../../assets/demos/mountain-climber-wrong.mp4'),
  'v-up': require('../../assets/demos/v-up-wrong.mp4'),
  'hanging-knee-raise': require('../../assets/demos/hanging-knee-raise-wrong.mp4'),
  'ab-rollout': require('../../assets/demos/ab-rollout-wrong.mp4'),
};

export const hasWrongClip = (exerciseId: string) => exerciseId in WRONG_CLIPS;

/** Shows the 3D clip for an exercise (✓), or its common mistake (✗); the stick figure until a clip is rendered. */
export function ExerciseDemo({ exerciseId, label, wrong = false }: { exerciseId: string; label: string; wrong?: boolean }) {
  const clip = (wrong ? WRONG_CLIPS : CLIPS)[exerciseId];
  if (!clip) return <BodyFigure exerciseId={exerciseId} label={label} />;
  return <DemoVideo key={`${exerciseId}-${wrong}`} source={clip} label={label} wrong={wrong} />;
}

function DemoVideo({ source, label, wrong }: { source: number; label: string; wrong: boolean }) {
  const width = Math.min(useWindowDimensions().width, MaxContentWidth) - Spacing.md * 2;
  const player = useVideoPlayer(source, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${wrong ? 'Wrong form' : 'Correct form'} demonstration video: ${label}`}
      style={{ width, aspectRatio: 1000 / 600, borderRadius: Radius.md, overflow: 'hidden', backgroundColor: Colors.card }}>
      <VideoView player={player} nativeControls={false} contentFit="cover" style={{ flex: 1 }} />
      <View
        style={{
          position: 'absolute', top: Spacing.sm, right: Spacing.sm, width: 36, height: 36, borderRadius: Radius.pill,
          alignItems: 'center', justifyContent: 'center', backgroundColor: wrong ? Colors.danger : Colors.accent,
        }}>
        <Icon name={wrong ? 'close' : 'check'} size={20} color={wrong ? Colors.text : Colors.onAccent} />
      </View>
    </View>
  );
}
