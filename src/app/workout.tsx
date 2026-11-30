import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { ExerciseDemo } from '@/components/exercise-demo';
import { Button, Card, haptic, Icon, ProgressBar, Screen, Text } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { EXERCISE_BY_ID } from '@/lib/exercises';
import { buildWorkout, XP, workoutPhases, type Phase } from '@/lib/plan';
import { totals } from '@/lib/stats';
import { useAppStore, useStats } from '@/store/app-store';

export default function Workout() {
  const profile = useAppStore((s) => s.profile)!;
  const completeSession = useAppStore((s) => s.completeSession);
  const logSet = useAppStore((s) => s.logSet);
  // Freeze the session at mount so finishing it doesn't swap in the next one.
  const [session] = useState(() => useAppStore.getState().completed.length);
  const [phases] = useState(() => workoutPhases(buildWorkout(profile.level, session, profile.daysPerWeek)));
  const [startedAt] = useState(Date.now);
  const [idx, setIdx] = useState(0);
  const [finished, setFinished] = useState(false);
  const [quitArmed, setQuitArmed] = useState(false);
  const exercises = phases.filter((p) => p.type === 'demo').length;
  const exerciseNo = phases.slice(0, idx + 1).filter((p) => p.type === 'demo').length;
  const after = phases[idx + 1];

  // One tap on ✕ arms quitting; a second tap within 3s leaves. Stops accidental exits mid-set.
  const quit = () => {
    if (quitArmed) return router.back();
    haptic.warn();
    setQuitArmed(true);
    setTimeout(() => setQuitArmed(false), 3000);
  };

  /** `done` is what the user actually did in a work phase: reps, or seconds held. */
  const next = (done?: number) => {
    const p = phases[idx];
    if (p.type === 'work' && done !== undefined) {
      logSet({ workout: startedAt, exerciseId: p.exerciseId, set: p.set, target: p.target, done, timed: p.timed });
      haptic.success();
    }
    if (idx < phases.length - 1) return setIdx(idx + 1);
    completeSession(Math.round((Date.now() - startedAt) / 1000));
    setFinished(true);
  };

  if (finished) return <Celebration workout={startedAt} />;

  return (
    <Screen scroll={false}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.md }}>
        <Pressable accessibilityLabel={quitArmed ? 'Tap again to quit workout' : 'Quit workout'} onPress={quit} hitSlop={8}
          style={{ padding: Spacing.xs }}>
          <Icon name="close" color={quitArmed ? Colors.danger : Colors.text} />
        </Pressable>
        <View style={{ flex: 1 }}>
          {quitArmed ? (
            <Text variant="caption" style={{ color: Colors.danger }}>Tap ✕ again to end the workout</Text>
          ) : (
            <ProgressBar value={idx / phases.length} />
          )}
        </View>
        <Text variant="caption" muted style={{ fontVariant: ['tabular-nums'] }}>{exerciseNo}/{exercises}</Text>
      </View>
      <PhaseView key={idx} phase={phases[idx]} first={idx === 0} onDone={next}
        upNext={after?.type === 'work' ? `SET ${after.set} OF ${after.sets}` : undefined} />
    </Screen>
  );
}

function PhaseView({ phase, first, onDone, upNext }: { phase: Phase; first: boolean; onDone: (done?: number) => void; upNext?: string }) {
  const e = EXERCISE_BY_ID[phase.type === 'rest' ? phase.nextExerciseId : phase.exerciseId];
  const work = phase.type === 'work' ? phase : null;
  const seconds = phase.type === 'work' ? (phase.timed ? phase.target * (e.perSide ? 2 : 1) : null) : phase.seconds;
  const [left, setLeft] = useState(seconds);
  const [reps, setReps] = useState(work?.target ?? 0);
  const [paused, setPaused] = useState(false);

  // Holds log the seconds actually held; rep sets log the (adjustable) rep count.
  const finish = () => onDone(work ? (work.timed ? (seconds ?? 0) - (left ?? 0) : reps) : undefined);

  useEffect(() => {
    if (seconds === null || paused) return;
    const t = setInterval(() => setLeft((l) => (l ?? 1) - 1), 1000);
    return () => clearInterval(t);
  }, [seconds, paused]);

  useEffect(() => {
    if (left !== null && left <= 0) onDone(work?.timed ? (seconds ?? 0) : undefined);
  }, [left, onDone, work, seconds]);

  // Felt, not seen: users mid-plank aren't looking at the screen.
  const switchAt = work?.timed && e.perSide && seconds !== null ? Math.ceil(seconds / 2) : null;
  useEffect(() => {
    if (left === null || left === seconds) return;
    if (left === switchAt) haptic.warn();
    else if (left > 0 && left <= 3) haptic.tap();
  }, [left, seconds, switchAt]);

  const caption =
    phase.type === 'demo' ? (first ? 'GET READY · WATCH THE FORM' : 'UP NEXT · WATCH THE FORM')
    : phase.type === 'rest' ? `REST · NEXT: ${upNext ?? 'NEXT SET'}`
    : `SET ${phase.set} OF ${phase.sets}`;
  const sub = phase.type === 'demo' ? 'starting in' : phase.type === 'rest' ? 'rest'
    : left !== null ? (switchAt === null ? 'hold' : left > switchAt ? 'hold · side 1' : 'hold · side 2 — switched!')
    : e.perSide ? 'reps each side' : 'reps';
  // Countdowns light up for the last 3 seconds so users know to get into position.
  const color = phase.type === 'work' || (left !== null && left <= 3) ? Colors.accent : Colors.muted;
  const button = phase.type === 'demo' ? 'Start now' : phase.type === 'rest' ? 'Skip rest' : seconds === null ? 'Done' : 'Finish set';

  return (
    <View style={{ flex: 1, gap: Spacing.md }}>
      <View style={{ alignItems: 'center', gap: Spacing.xs, paddingTop: Spacing.md }}>
        <Text variant="caption" muted>{caption}</Text>
        <Text variant="title" style={{ textAlign: 'center' }}>{e.name}</Text>
        {e.perSide && work?.timed && <Text muted>Switch sides halfway</Text>}
      </View>

      {/* The body model leads: watch the movement, then match it. */}
      <ExerciseDemo exerciseId={e.id} label={e.name} />

      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        {left === null ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.lg }}>
            <RepButton label="−" a11y="One rep fewer" onPress={() => { haptic.tick(); setReps(Math.max(0, reps - 1)); }} />
            <Text variant="hero" style={{ color, minWidth: 96, textAlign: 'center' }} accessibilityLiveRegion="polite">{reps}</Text>
            <RepButton label="+" a11y="One rep more" onPress={() => { haptic.tick(); setReps(reps + 1); }} />
          </View>
        ) : (
          <Text variant="hero" style={{ color }} accessibilityLiveRegion="polite">{`${left}s`}</Text>
        )}
        <Text muted>{sub}</Text>
        {left === null && <Text variant="caption" muted>Adjust if you did fewer or more, then tap Done</Text>}
      </View>

      <Card>
        <Text variant="label" style={{ color: Colors.accent }}>
          {phase.type === 'demo' ? 'Watch for' : phase.type === 'rest' ? 'Breathe. For the next set:' : 'Core is working'}
        </Text>
        {e.cues.map((c) => <Text key={c} variant="caption">• {c}</Text>)}
        {phase.type === 'demo' && <Text variant="caption" style={{ color: Colors.danger }}>✗ Avoid: {e.mistakes[0]}</Text>}
      </Card>

      <View style={{ flexDirection: 'row', gap: Spacing.sm }}>
        {seconds !== null && (
          <View style={{ flex: 1 }}>
            <Button kind="secondary" title={paused ? 'Resume' : 'Pause'} onPress={() => setPaused(!paused)} />
          </View>
        )}
        <View style={{ flex: 2 }}>
          <Button title={button} icon="check" onPress={finish} />
        </View>
      </View>
    </View>
  );
}

function RepButton({ label, a11y, onPress }: { label: string; a11y: string; onPress: () => void }) {
  return (
    <Pressable accessibilityLabel={a11y} onPress={onPress} hitSlop={8}
      style={{ width: 52, height: 52, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.cardAlt }}>
      <Text variant="title">{label}</Text>
    </Pressable>
  );
}

function Celebration({ workout }: { workout: number }) {
  const { streak, level } = useStats();
  const logs = useAppStore((s) => s.sets).filter((l) => l.workout === workout);
  const t = totals(logs);
  useEffect(() => {
    haptic.success();
  }, []);
  return (
    <Screen scroll={false}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.md }}>
        <Icon name="check" size={96} color={Colors.accent} />
        <Text variant="title">Workout complete</Text>
        <Text variant="heading" style={{ color: Colors.accent }}>+{XP.workout} XP</Text>
        <Text muted>
          {t.sets} sets · {t.reps} reps{t.seconds ? ` · ${t.seconds}s held` : ''}
        </Text>
        <Text muted>🔥 {streak}-day streak · Level {level}</Text>
      </View>
      <Button title="See your progress" onPress={() => router.replace('/(tabs)/progress')} />
      <Button kind="secondary" title="Done" onPress={() => router.back()} />
    </Screen>
  );
}
