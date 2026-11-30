import { Link, router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { Card, FocusTag, Icon, ProgressBar, Screen, Text } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { EXERCISES } from '@/lib/exercises';
import { TOTAL_WEEKS, totalSessions } from '@/lib/plan';
import { useAppStore } from '@/store/app-store';

export default function Plan() {
  const { daysPerWeek } = useAppStore((s) => s.profile)!;
  const done = useAppStore((s) => s.completed.length);

  return (
    <Screen>
      <Text variant="title">Your plan</Text>
      <Card>
        <Text variant="label">
          {done} of {totalSessions(daysPerWeek)} workouts
        </Text>
        <ProgressBar value={done / totalSessions(daysPerWeek)} />
      </Card>

      {Array.from({ length: TOTAL_WEEKS }, (_, w) => (
        <View key={w} style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
          <Text variant="caption" muted style={{ width: 56 }}>Week {w + 1}</Text>
          {Array.from({ length: daysPerWeek }, (_, d) => {
            const i = w * daysPerWeek + d;
            const state = i < done ? 'done' : i === done ? 'next' : 'locked';
            return (
              <Pressable key={d} disabled={state !== 'next'} onPress={() => router.push('/workout')}
                accessibilityLabel={`Week ${w + 1} workout ${d + 1}, ${state}`}
                style={{
                  flex: 1, height: 44, borderRadius: Radius.sm, alignItems: 'center', justifyContent: 'center',
                  backgroundColor: state === 'done' ? Colors.accent : Colors.card,
                  borderWidth: 1.5, borderColor: state === 'next' ? Colors.accent : Colors.border,
                }}>
                {state === 'done' ? <Icon name="check" size={18} color={Colors.onAccent} />
                  : state === 'next' ? <Icon name="play" size={16} color={Colors.accent} />
                  : <Text variant="caption" muted>{d + 1}</Text>}
              </Pressable>
            );
          })}
        </View>
      ))}

      <Text variant="heading" style={{ marginTop: Spacing.md }}>Exercise library</Text>
      <Card style={{ gap: 0, paddingVertical: Spacing.xs }}>
        {EXERCISES.map((e, i) => (
          <Link key={e.id} href={{ pathname: '/exercise/[id]', params: { id: e.id } }} asChild>
            <Pressable style={{
              flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: Spacing.md,
              borderTopWidth: i ? 1 : 0, borderColor: Colors.border,
            }}>
              <View style={{ gap: 2 }}>
                <Text variant="label">{e.name}</Text>
                <FocusTag focus={e.focus} />
              </View>
              <Text variant="caption" muted>{['Beginner', 'Intermediate', 'Advanced'][e.level - 1]}</Text>
            </Pressable>
          </Link>
        ))}
      </Card>
    </Screen>
  );
}
