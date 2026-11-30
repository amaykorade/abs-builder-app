import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { Button, Card, FocusTag, haptic, Icon, Pill, ProgressBar, Screen, Text } from '@/components/ui';
import { Colors, FocusLabels, Radius, Spacing } from '@/constants/theme';
import { EXERCISE_BY_ID } from '@/lib/exercises';
import { buildWorkout, dailyTargets, dayKey, sessionInfo, totalSessions, weeksToAbs, workoutMinutes } from '@/lib/plan';
import { useAppStore, useStats, type Habit } from '@/store/app-store';

const greeting = (h: number) => (h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening');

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
  const doneThisWeek = next % profile.daysPerWeek;
  // Name the workout by what it trains, e.g. "Lower abs & Core".
  const foci = [...new Set(steps.map((s) => EXERCISE_BY_ID[s.exerciseId].focus))];
  const workoutName = foci.slice(0, 2).map((f) => FocusLabels[f]).join(' & ');
  const now = new Date();

  const HABITS: { key: Habit; label: string }[] = [
    { key: 'calories', label: `Stayed under ${t.calories} kcal` },
    { key: 'protein', label: `Hit ${t.proteinG}g protein` },
    { key: 'steps', label: `Walked ${t.steps.toLocaleString()} steps` },
  ];
  const habitsDone = HABITS.filter((h) => habits[h.key]).length;

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <View style={{ gap: 2, flex: 1 }}>
          <Text variant="caption" muted>
            {now.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' }).toUpperCase()}
          </Text>
          <Text variant="title">{trainedToday ? 'Nice work today' : greeting(now.getHours())}</Text>
        </View>
        <Pill color={stats.streak ? Colors.fire : Colors.muted}>
          {stats.streak ? `🔥 ${stats.streak} day${stats.streak === 1 ? '' : 's'}` : 'Start a streak'}
        </Pill>
      </View>

      <View style={{ gap: Spacing.xs }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text variant="caption" muted>LEVEL {stats.level}</Text>
          <Text variant="caption" muted>{stats.xp % 500} / 500 XP</Text>
        </View>
        <ProgressBar value={stats.into} />
      </View>

      {finished ? (
        <Card style={{ borderColor: Colors.accent }}>
          <Text variant="heading">Program complete 🎉</Text>
          <Text muted>You finished all 8 weeks. Keep your daily habits going.</Text>
        </Card>
      ) : (
        <Card style={{ borderColor: trainedToday ? Colors.border : Colors.accent, gap: Spacing.md }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text variant="caption" muted>WEEK {week} · WORKOUT {day}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Icon name="timer" size={14} color={Colors.muted} />
              <Text variant="caption" muted>~{workoutMinutes(steps)} min</Text>
            </View>
          </View>
          <View style={{ gap: 2 }}>
            <Text variant="caption" style={{ color: trainedToday ? Colors.muted : Colors.accent, fontWeight: '700' }}>
              {trainedToday ? 'DONE FOR TODAY · NEXT UP' : "TODAY'S WORKOUT"}
            </Text>
            <Text variant="title" style={{ fontSize: 26, lineHeight: 32 }}>{workoutName}</Text>
          </View>

          <View>
            {steps.map((s, i) => {
              const e = EXERCISE_BY_ID[s.exerciseId];
              return (
                <Pressable key={s.exerciseId} accessibilityRole="button" accessibilityLabel={`${e.name} form guide`}
                  onPress={() => router.push(`/exercise/${e.id}`)}
                  style={({ pressed }) => ({
                    flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingVertical: Spacing.sm,
                    borderTopWidth: i ? 1 : 0, borderColor: Colors.border, opacity: pressed ? 0.6 : 1,
                  })}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text variant="label">{e.name}</Text>
                    <FocusTag focus={e.focus} />
                  </View>
                  <Text muted style={{ fontVariant: ['tabular-nums'] }}>
                    {s.sets} × {s.target}{e.kind === 'time' ? 's' : ''}{e.perSide ? '/side' : ''}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Button title={trainedToday ? 'Train again anyway' : 'Start workout'} icon="play"
            kind={trainedToday ? 'secondary' : 'primary'} onPress={() => router.push('/workout')} />
        </Card>
      )}

      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text variant="label">This week</Text>
          <Text variant="caption" muted>{doneThisWeek} of {profile.daysPerWeek} workouts</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: Spacing.xs }}>
          {Array.from({ length: profile.daysPerWeek }, (_, i) => (
            <View key={i} style={{ flex: 1, height: 8, borderRadius: Radius.pill, backgroundColor: i < doneThisWeek ? Colors.accent : Colors.cardAlt }} />
          ))}
        </View>
        <Text variant="caption" muted>
          {weeks === 0 ? 'You’re at visible-abs body fat. Keep it up.' : `On track for visible abs in about ${weeks} weeks.`}
        </Text>
      </Card>

      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text variant="heading">Reveal them</Text>
          <Text variant="caption" style={{ color: habitsDone === HABITS.length ? Colors.accent : Colors.muted }}>
            {habitsDone}/{HABITS.length}
          </Text>
        </View>
        <Text variant="caption" muted>Fat loss is what makes abs visible. Tick these off daily.</Text>
        {HABITS.map((h) => {
          const on = !!habits[h.key];
          return (
            <Pressable key={h.key} accessibilityRole="checkbox" accessibilityState={{ checked: on }}
              onPress={() => {
                haptic.tick();
                toggleHabit(h.key);
              }}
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
    </Screen>
  );
}
