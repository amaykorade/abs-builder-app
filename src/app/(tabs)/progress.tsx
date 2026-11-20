import { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Screen, Stat, Stepper, Text } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { dayKey, weeksToAbs } from '@/lib/plan';
import { useAppStore } from '@/store/app-store';

// shortcut: no progress photos yet, add expo-image-picker + before/after slider next.
export default function Progress() {
  const profile = useAppStore((s) => s.profile)!;
  const checkIns = useAppStore((s) => s.checkIns);
  const completed = useAppStore((s) => s.completed);
  const addCheckIn = useAppStore((s) => s.addCheckIn);

  const last = checkIns.at(-1);
  const [weightKg, setWeight] = useState(last?.weightKg ?? profile.weightKg);
  const [waistCm, setWaist] = useState(last?.waistCm ?? 85);
  const checkedInToday = last?.date === dayKey();

  const start = checkIns[0]?.weightKg ?? profile.weightKg;
  const current = last?.weightKg ?? start;
  const change = Math.round((current - start) * 10) / 10;
  const minutes = Math.round(completed.reduce((t, c) => t + c.durationSec, 0) / 60);

  const recent = checkIns.slice(-12);
  const lo = Math.min(...recent.map((c) => c.weightKg)) - 1;
  const hi = Math.max(...recent.map((c) => c.weightKg)) + 1;

  return (
    <Screen>
      <Text variant="title">Progress</Text>

      <Card>
        <View style={{ flexDirection: 'row' }}>
          <Stat label="current kg" value={`${current}`} />
          <Stat label="change" value={`${change > 0 ? '+' : ''}${change} kg`} />
          <Stat label="weeks to abs" value={`~${weeksToAbs(profile, current)}`} />
        </View>
      </Card>

      <Card>
        <Text variant="label">Weight trend</Text>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.xs, height: 120 }}
          accessibilityLabel={`Weight check-ins: ${recent.map((c) => c.weightKg).join(', ')} kg`}>
          {recent.map((c, i) => (
            <View key={c.date} style={{
              flex: 1, maxWidth: 32, borderRadius: Radius.sm,
              height: `${Math.max(8, ((c.weightKg - lo) / (hi - lo)) * 100)}%`,
              backgroundColor: i === recent.length - 1 ? Colors.accent : Colors.cardAlt,
            }} />
          ))}
        </View>
        <Text variant="caption" muted>Weigh in once a week, same time of day, for a clean trend.</Text>
      </Card>

      <Card>
        <Text variant="heading">Weekly check-in</Text>
        <Text variant="caption" muted>Weight</Text>
        <Stepper value={weightKg} step={0.1} min={35} max={200} unit="kg" onChange={setWeight} />
        <Text variant="caption" muted>Waist (at belly button)</Text>
        <Stepper value={waistCm} step={0.5} min={40} max={180} unit="cm" onChange={setWaist} />
        <Button title={checkedInToday ? 'Update today’s check-in' : 'Save check-in'} onPress={() => addCheckIn({ weightKg, waistCm })} />
      </Card>

      <Card>
        <View style={{ flexDirection: 'row' }}>
          <Stat label="workouts" value={`${completed.length}`} />
          <Stat label="minutes trained" value={`${minutes}`} />
          <Stat label="check-ins" value={`${checkIns.length}`} />
        </View>
      </Card>
    </Screen>
  );
}
