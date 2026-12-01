import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Button, Card, Screen, Stat, Stepper, Text } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { EXERCISE_BY_ID } from '@/lib/exercises';
import { dayKey, weeksToAbs } from '@/lib/plan';
import { exerciseStats, recentDays, totals } from '@/lib/stats';
import { units } from '@/lib/units';
import { useAppStore } from '@/store/app-store';

// shortcut: no progress photos yet, add expo-image-picker + before/after slider next.
export default function Progress() {
  const profile = useAppStore((s) => s.profile)!;
  const checkIns = useAppStore((s) => s.checkIns);
  const completed = useAppStore((s) => s.completed);
  const sets = useAppStore((s) => s.sets);
  const addCheckIn = useAppStore((s) => s.addCheckIn);
  const u = units(profile.imperial);

  const last = checkIns.at(-1);
  const [weightKg, setWeight] = useState(last?.weightKg ?? profile.weightKg);
  const [waistCm, setWaist] = useState(last?.waistCm ?? 85);
  const checkedInToday = last?.date === dayKey();

  const start = checkIns[0]?.weightKg ?? profile.weightKg;
  const current = last?.weightKg ?? start;
  const change = Math.round((u.toWeight(current) - u.toWeight(start)) * 10) / 10;
  const minutes = Math.round(completed.reduce((t, c) => t + c.durationSec, 0) / 60);

  const trained = totals(sets);
  const week = recentDays(sets);
  const weekMax = Math.max(1, ...week.map((d) => d.sets));
  const history = exerciseStats(sets);

  const recent = checkIns.slice(-12);
  const lo = Math.min(...recent.map((c) => c.weightKg)) - 1;
  const hi = Math.max(...recent.map((c) => c.weightKg)) + 1;

  return (
    <Screen>
      <Text variant="title">Progress</Text>
      {sets.length === 0 ? (
        <Card style={{ borderColor: Colors.accent }}>
          <Text variant="heading">Your training shows up here</Text>
          <Text muted>Every set you finish is tracked: reps, hold time, your best sets and how your week is going.</Text>
          <Button title="Start today’s workout" icon="play" onPress={() => router.push('/workout')} />
        </Card>
      ) : (
        <>
          <Card>
            <Text variant="heading">Training</Text>
            <View style={{ flexDirection: 'row' }}>
              <Stat label="workouts" value={`${completed.length}`} />
              <Stat label="minutes" value={`${minutes}`} />
              <Stat label="sets" value={`${trained.sets}`} />
            </View>
            <View style={{ flexDirection: 'row' }}>
              <Stat label="total reps" value={`${trained.reps}`} />
              <Stat label="time in holds" value={duration(trained.seconds)} />
              <Stat label="check-ins" value={`${checkIns.length}`} />
            </View>
          </Card>

          <Card>
            <Text variant="label">Sets this week</Text>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'flex-end',
                gap: Spacing.sm,
                height: 100,
              }}
              accessibilityLabel={`Sets in the last 7 days: ${week.map((d) => d.sets).join(', ')}`}
            >
              {week.map((d, i) => (
                <View
                  key={d.date}
                  style={{
                    flex: 1,
                    alignItems: 'center',
                    gap: Spacing.xs,
                    height: '100%',
                    justifyContent: 'flex-end',
                  }}
                >
                  {d.sets > 0 && (
                    <Text variant="caption" muted>
                      {d.sets}
                    </Text>
                  )}
                  <View
                    style={{
                      width: '100%',
                      borderRadius: Radius.sm,
                      height: `${Math.max(4, (d.sets / weekMax) * 70)}%`,
                      backgroundColor: d.sets ? (i === week.length - 1 ? Colors.accent : Colors.cardAlt) : Colors.border,
                    }}
                  />
                  <Text variant="caption" muted>
                    {'SMTWTFS'[d.day]}
                  </Text>
                </View>
              ))}
            </View>
          </Card>

          <Card>
            <Text variant="heading">Exercise history</Text>
            {history.length === 0 && <Text muted>Finish a workout and every set you do shows up here.</Text>}
            {history.map((h) => {
              const e = EXERCISE_BY_ID[h.exerciseId];
              return (
                <Pressable
                  key={h.exerciseId}
                  accessibilityRole="button"
                  accessibilityLabel={`${e.name} details`}
                  onPress={() => router.push(`/exercise/${h.exerciseId}`)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingVertical: Spacing.sm,
                    borderTopWidth: 1,
                    borderTopColor: Colors.border,
                  }}
                >
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text variant="label">{e.name}</Text>
                    <Text variant="caption" muted>
                      {`${h.sets} set${h.sets > 1 ? 's' : ''} · ${e.kind === 'time' ? `${duration(h.seconds)} held` : `${h.reps} reps`} · ${h.workouts} workout${h.workouts > 1 ? 's' : ''}`}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text variant="label" style={{ color: Colors.accent }}>
                      {e.kind === 'time' ? `${h.best}s` : `${h.best}`}
                    </Text>
                    <Text variant="caption" muted>
                      best set
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </Card>
        </>
      )}
      <Card>
        <View style={{ flexDirection: 'row' }}>
          <Stat label={`current ${u.weight}`} value={`${u.toWeight(current)}`} />
          <Stat label="change" value={`${change > 0 ? '+' : ''}${change} ${u.weight}`} />
          <Stat label="weeks to abs" value={`~${weeksToAbs(profile, current)}`} />
        </View>
      </Card>

      <Card>
        <Text variant="label">Weight trend</Text>
        {recent.length < 2 ? (
          <Text muted>Your trend starts after your second weekly check-in.</Text>
        ) : (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'flex-end',
              gap: Spacing.xs,
              height: 120,
            }}
            accessibilityLabel={`Weight check-ins: ${recent.map((c) => u.toWeight(c.weightKg)).join(', ')} ${u.weight}`}
          >
            {recent.map((c, i) => (
              <View
                key={c.date}
                style={{
                  flex: 1,
                  maxWidth: 32,
                  borderRadius: Radius.sm,
                  height: `${Math.max(8, ((c.weightKg - lo) / (hi - lo)) * 100)}%`,
                  backgroundColor: i === recent.length - 1 ? Colors.accent : Colors.cardAlt,
                }}
              />
            ))}
          </View>
        )}
        <Text variant="caption" muted>
          Weigh in once a week, same time of day, for a clean trend.
        </Text>
      </Card>

      <Card>
        <Text variant="heading">Weekly check-in</Text>
        <Text variant="caption" muted>
          Weight
        </Text>
        <Stepper value={u.toWeight(weightKg)} step={u.weight === 'lb' ? 0.2 : 0.1} min={u.toWeight(35)} max={u.toWeight(200)} unit={u.weight}
          onChange={(v) => setWeight(u.fromWeight(v))} />
        <Text variant="caption" muted>
          Waist (at belly button)
        </Text>
        <Stepper value={u.toLength(waistCm)} step={0.5} min={u.toLength(40)} max={u.toLength(180)} unit={u.length}
          onChange={(v) => setWaist(u.fromLength(v))} />
        <Button title={checkedInToday ? 'Update today’s check-in' : 'Save check-in'} onPress={() => addCheckIn({ weightKg, waistCm })} />
      </Card>
    </Screen>
  );
}

const duration = (sec: number) => (sec < 60 ? `${sec}s` : `${Math.floor(sec / 60)}m ${sec % 60}s`);
