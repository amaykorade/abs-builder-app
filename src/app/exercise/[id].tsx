import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, View } from 'react-native';

import { Card, Icon, Screen, Text } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { EXERCISE_BY_ID } from '@/lib/exercises';

export default function ExerciseDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const e = EXERCISE_BY_ID[id];

  return (
    <Screen>
      <Pressable accessibilityLabel="Close" onPress={() => router.back()} style={{ alignSelf: 'flex-end', padding: Spacing.sm }}>
        <Icon name="close" />
      </Pressable>
      {!e ? (
        <Text>Exercise not found.</Text>
      ) : (
        <>
          <View style={{
            aspectRatio: 16 / 10, borderRadius: Radius.md, backgroundColor: Colors.card,
            alignItems: 'center', justifyContent: 'center',
          }}>
            <Text variant="caption" muted>Demo video coming soon</Text>
          </View>
          <Text variant="title">{e.name}</Text>
          <Text muted style={{ textTransform: 'capitalize' }}>
            {e.focus} · Level {e.level} · {e.kind === 'time' ? 'Timed hold' : 'Reps'}
            {e.perSide ? ' · each side' : ''}
          </Text>
          <Card>
            <Text variant="label">How to do it</Text>
            {e.cues.map((c) => <Text key={c}>• {c}</Text>)}
          </Card>
          <Card>
            <Text variant="label" style={{ color: Colors.danger }}>Avoid</Text>
            {e.mistakes.map((m) => <Text key={m}>• {m}</Text>)}
          </Card>
        </>
      )}
    </Screen>
  );
}
