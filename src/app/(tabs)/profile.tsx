import { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Screen, Stat, Text } from '@/components/ui';
import { Colors, Spacing } from '@/constants/theme';
import { dailyTargets } from '@/lib/plan';
import { useAppStore } from '@/store/app-store';

export default function Profile() {
  const profile = useAppStore((s) => s.profile)!;
  const reset = useAppStore((s) => s.reset);
  const [confirming, setConfirming] = useState(false);
  const t = dailyTargets(profile);

  const rows: [string, string][] = [
    ['Sex', profile.sex === 'male' ? 'Male' : 'Female'],
    ['Age', `${profile.age}`],
    ['Height', `${profile.heightCm} cm`],
    ['Starting weight', `${profile.weightKg} kg`],
    ['Starting body fat', `~${profile.bodyFat}%`],
    ['Level', ['Beginner', 'Intermediate', 'Advanced'][profile.level - 1]],
    ['Workouts / week', `${profile.daysPerWeek}`],
  ];

  return (
    <Screen>
      <Text variant="title">Profile</Text>
      <Card>
        {rows.map(([k, v]) => (
          <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: Spacing.xs }}>
            <Text muted>{k}</Text>
            <Text>{v}</Text>
          </View>
        ))}
      </Card>
      <Card>
        <Text variant="label">Daily targets</Text>
        <View style={{ flexDirection: 'row' }}>
          <Stat label="calories" value={`${t.calories}`} />
          <Stat label="protein" value={`${t.proteinG}g`} />
          <Stat label="steps" value={`${t.steps / 1000}k`} />
        </View>
      </Card>
      {/* Two taps instead of Alert: Alert.alert is a no-op on web. */}
      <Button kind="secondary" title={confirming ? 'Tap again: erase all progress' : 'Restart from scratch'}
        onPress={() => (confirming ? reset() : setConfirming(true))} />
      {confirming && (
        <Text variant="caption" style={{ color: Colors.danger, textAlign: 'center' }}>
          This deletes your plan, workouts and check-ins on this device.
        </Text>
      )}
    </Screen>
  );
}
