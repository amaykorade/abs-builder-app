import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { Button, Card, Icon, ProgressBar, Screen, Text } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { EXERCISE_BY_ID } from '@/lib/exercises';
import { buildWorkout, XP, workoutPhases, type Phase } from '@/lib/plan';
import { useAppStore, useStats } from '@/store/app-store';

export default function Workout() {
  const profile = useAppStore((s) => s.profile)!;
  const completeSession = useAppStore((s) => s.completeSession);
  // Freeze the session at mount so finishing it doesn't swap in the next one.
  const [session] = useState(() => useAppStore.getState().completed.length);
  const [phases] = useState(() => workoutPhases(buildWorkout(profile.level, session, profile.daysPerWeek)));
  const [startedAt] = useState(Date.now);
  const [idx, setIdx] = useState(0);
  const [finished, setFinished] = useState(false);

  const next = () => {
    if (idx < phases.length - 1) return setIdx(idx + 1);
    completeSession(Math.round((Date.now() - startedAt) / 1000));
    setFinished(true);
  };

  if (finished) return <Celebration />;

  return (
    <Screen scroll={false}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.md }}>
        <Pressable accessibilityLabel="Quit workout" onPress={() => router.back()} style={{ padding: Spacing.xs }}>
          <Icon name="close" />
        </Pressable>
        <View style={{ flex: 1 }}>
          <ProgressBar value={idx / phases.length} />
        </View>
      </View>
      <PhaseView key={idx} phase={phases[idx]} onDone={next} />
    </Screen>
  );
}

function PhaseView({ phase, onDone }: { phase: Phase; onDone: () => void }) {
  const isRest = phase.type === 'rest';
  const e = EXERCISE_BY_ID[isRest ? phase.nextExerciseId : phase.exerciseId];
  const seconds = isRest ? phase.seconds : phase.timed ? phase.target * (e.perSide ? 2 : 1) : null;
  const [left, setLeft] = useState(seconds);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (seconds === null || paused) return;
    const t = setInterval(() => setLeft((l) => (l ?? 1) - 1), 1000);
    return () => clearInterval(t);
  }, [seconds, paused]);

  useEffect(() => {
    if (left !== null && left <= 0) onDone();
  }, [left, onDone]);

  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.set(withRepeat(withTiming(1.06, { duration: 900 }), -1, true));
  }, [pulse]);
  const ring = useAnimatedStyle(() => ({ transform: [{ scale: pulse.get() }] }));

  const big = left !== null ? `${left}` : `×${phase.type === 'work' ? phase.target : ''}`;
  const color = isRest ? Colors.muted : Colors.accent;

  return (
    <View style={{ flex: 1, gap: Spacing.lg }}>
      <View style={{ alignItems: 'center', gap: Spacing.xs, paddingTop: Spacing.lg }}>
        <Text variant="caption" muted>
          {isRest ? 'REST · UP NEXT' : `SET ${phase.set} OF ${phase.sets}`}
        </Text>
        <Text variant="title" style={{ textAlign: 'center' }}>{e.name}</Text>
        {e.perSide && <Text muted>{phase.type === 'work' && phase.timed ? 'Switch sides halfway' : 'Each side'}</Text>}
      </View>

      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View style={[{
          width: 220, height: 220, borderRadius: Radius.pill, borderWidth: 6, borderColor: color,
          alignItems: 'center', justifyContent: 'center',
        }, ring]}>
          <Text variant="hero" style={{ color }} accessibilityLiveRegion="polite">{big}</Text>
          {left !== null && <Text muted>seconds</Text>}
        </Animated.View>
      </View>

      {!isRest && (
        <Card>
          {e.cues.map((c) => <Text key={c} variant="caption">• {c}</Text>)}
        </Card>
      )}

      <View style={{ flexDirection: 'row', gap: Spacing.sm }}>
        {seconds !== null && (
          <View style={{ flex: 1 }}>
            <Button kind="secondary" title={paused ? 'Resume' : 'Pause'} onPress={() => setPaused(!paused)} />
          </View>
        )}
        <View style={{ flex: 2 }}>
          <Button title={isRest ? 'Skip rest' : seconds === null ? 'Done' : 'Finish set'} icon="check" onPress={onDone} />
        </View>
      </View>
    </View>
  );
}

function Celebration() {
  const { streak, level } = useStats();
  return (
    <Screen scroll={false}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.md }}>
        <Icon name="check" size={96} color={Colors.accent} />
        <Text variant="title">Workout complete</Text>
        <Text variant="heading" style={{ color: Colors.accent }}>+{XP.workout} XP</Text>
        <Text muted>🔥 {streak}-day streak · Level {level}</Text>
      </View>
      <Button title="Done" onPress={() => router.back()} />
    </Screen>
  );
}
