import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { Button, Card, Icon, ProgressBar, Screen, Stat, Text } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { EXERCISE_BY_ID } from '@/lib/exercises';
import { buildWorkout, dailyTargets, dayKey, sessionInfo, totalSessions, weeksToAbs, workoutMinutes } from '@/lib/plan';
import { useAppStore, useStats, type Habit } from '@/store/app-store';

export default function Today() {
  const profile = useAppStore((s) => s.profile)!;
  const done = useAppStore((s) => s.completed);
  const habits = useAppStore((s) => s.habits)[dayKey()] ?? {};
  const toggleHabit = useAppStore((s) => s.toggleHabit);
  const lastWeight = useAppStore((s) => s.checkIns.at(-1)?.weightKg);
  const stats = useStats();

  const next = done.length;
  const finished = next >= totalSessions(profile.daysPerWeek);
  const trainedToday = done.at(-1)?.date === dayKey();
  const { week, day } = sessionInfo(next, profile.daysPerWeek);
  const steps = buildWorkout(profile.level, next, profile.daysPerWeek);
  const t = dailyTargets(profile);
  const weeks = weeksToAbs(profile, lastWeight);

  const HABITS: { key: Habit; label: string }[] = [
    { key: 'calories', label: `Stayed under ${t.calories} kcal` },
    { key: 'protein', label: `Hit ${t.proteinG}g protein` },
    { key: 'steps', label: `Walked ${t.steps.toLocaleString()} steps` },
  ];

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text variant="title">Today</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.xs }}>
          <Icon name="today" color={Colors.fire} size={20} />
          <Text variant="heading">{stats.streak}</Text>
        </View>
      </View>

      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text variant="label">Level {stats.level}</Text>
          <Text variant="caption" muted>{stats.xp} XP</Text>
        </View>
        <ProgressBar value={stats.into} />
      </Card>

      {finished ? (
        <Card style={{ borderColor: Colors.accent }}>
          <Text variant="heading">Program complete 🎉</Text>
          <Text muted>You finished all 8 weeks. Keep your daily habits going.</Text>
        </Card>
      ) : (
        <Card style={{ borderColor: trainedToday ? Colors.border : Colors.accent }}>
          <Text variant="caption" muted>
            WEEK {week} · WORKOUT {day} · ~{workoutMinutes(steps)} MIN
          </Text>
          <Text variant="heading">{trainedToday ? 'Done for today. Next up:' : 'Your workout'}</Text>
          {steps.map((s) => {
            const e = EXERCISE_BY_ID[s.exerciseId];
            return (
              <View key={s.exerciseId} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text>{e.name}</Text>
                <Text muted>
                  {s.sets} × {s.target}
                  {e.kind === 'time' ? 's' : ''}
                  {e.perSide ? '/side' : ''}
                </Text>
              </View>
            );
          })}
          <View style={{ height: Spacing.sm }} />
          <Button title={trainedToday ? 'Train again anyway' : 'Start workout'} icon="play"
            kind={trainedToday ? 'secondary' : 'primary'} onPress={() => router.push('/workout')} />
        </Card>
      )}

      <Card>
        <Text variant="heading">Reveal them</Text>
        <Text variant="caption" muted>Fat loss is what makes abs visible. Tick these off daily.</Text>
        {HABITS.map((h) => {
          const on = !!habits[h.key];
          return (
            <Pressable key={h.key} accessibilityRole="checkbox" accessibilityState={{ checked: on }}
              onPress={() => toggleHabit(h.key)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingVertical: Spacing.sm }}>
              <View style={{
                width: 28, height: 28, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center',
                borderWidth: 2, borderColor: on ? Colors.accent : Colors.border, backgroundColor: on ? Colors.accent : 'transparent',
              }}>
                {on && <Icon name="check" size={18} color={Colors.onAccent} />}
              </View>
              <Text style={on && { color: Colors.muted, textDecorationLine: 'line-through' }}>{h.label}</Text>
            </Pressable>
          );
        })}
      </Card>

      <Card>
        <View style={{ flexDirection: 'row' }}>
          <Stat label="weeks to visible abs" value={weeks === 0 ? 'Now' : `~${weeks}`} />
          <Stat label="workouts done" value={`${done.length}`} />
        </View>
      </Card>
    </Screen>
  );
}
