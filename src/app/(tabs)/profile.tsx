import { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Chip, Screen, Stat, Text } from '@/components/ui';
import { Colors, Spacing } from '@/constants/theme';
import { dailyTargets } from '@/lib/plan';
import { units } from '@/lib/units';
import { useAppStore } from '@/store/app-store';

export default function Profile() {
  const profile = useAppStore((s) => s.profile)!;
  const reset = useAppStore((s) => s.reset);
  const setProfile = useAppStore((s) => s.setProfile);
  const [confirming, setConfirming] = useState(false);
  const t = dailyTargets(profile);
  const u = units(profile.imperial);

  const rows: [string, string][] = [
    ['Sex', profile.sex === 'male' ? 'Male' : 'Female'],
    ['Age', `${profile.age}`],
    ['Height', u.height(profile.heightCm)],
    ['Starting weight', `${u.toWeight(profile.weightKg)} ${u.weight}`],
    ['Starting body fat', `~${profile.bodyFat}%`],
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
        <Text variant="label">Experience</Text>
        <Text variant="caption" muted>Changes which moves you get from your next workout on.</Text>
        <View style={{ flexDirection: 'row', gap: Spacing.sm, flexWrap: 'wrap' }}>
          {([1, 2, 3] as const).map((level) => (
            <Chip key={level} label={['Beginner', 'Intermediate', 'Advanced'][level - 1]} selected={profile.level === level}
              onPress={() => setProfile({ ...profile, level })} />
          ))}
        </View>
        <Text variant="label" style={{ marginTop: Spacing.sm }}>Workouts per week</Text>
        <View style={{ flexDirection: 'row', gap: Spacing.sm }}>
          {([3, 4] as const).map((d) => (
            <Chip key={d} label={`${d} days`} selected={profile.daysPerWeek === d} onPress={() => setProfile({ ...profile, daysPerWeek: d })} />
          ))}
        </View>
        <Text variant="label" style={{ marginTop: Spacing.sm }}>Units</Text>
        <View style={{ flexDirection: 'row', gap: Spacing.sm }}>
          {([false, true] as const).map((imperial) => (
            <Chip key={String(imperial)} label={imperial ? 'lb · ft' : 'kg · cm'} selected={!!profile.imperial === imperial}
              onPress={() => setProfile({ ...profile, imperial })} />
          ))}
        </View>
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
