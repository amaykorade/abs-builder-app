import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { ExerciseDemo, hasWrongClip } from '@/components/exercise-demo';
import { Card, Chip, FocusTag, Icon, Screen, Text } from '@/components/ui';
import { Colors, Spacing } from '@/constants/theme';
import { EXERCISE_BY_ID } from '@/lib/exercises';
import { WRONG } from '@/lib/figure';

export default function ExerciseDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const e = EXERCISE_BY_ID[id];
  const [wrong, setWrong] = useState(false);

  return (
    <Screen>
      <Pressable accessibilityLabel="Close" onPress={() => router.back()} style={{ alignSelf: 'flex-end', padding: Spacing.sm }}>
        <Icon name="close" />
      </Pressable>
      {!e ? (
        <Text>Exercise not found.</Text>
      ) : (
        <>
          <ExerciseDemo exerciseId={e.id} label={e.name} wrong={wrong} />
          {hasWrongClip(e.id) && (
            <View style={{ flexDirection: 'row', gap: Spacing.sm }}>
              <Chip label="✓ Right form" selected={!wrong} onPress={() => setWrong(false)} />
              <Chip label="✗ Common mistake" selected={wrong} tone={Colors.danger} onPress={() => setWrong(true)} />
            </View>
          )}
          {wrong && <Text style={{ color: Colors.danger }}>✗ {WRONG[e.id].mistake}</Text>}
          <Text variant="title">{e.name}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, flexWrap: 'wrap' }}>
            <FocusTag focus={e.focus} />
            <Text variant="caption" muted>
              {`· ${['Beginner', 'Intermediate', 'Advanced'][e.level - 1]} · ${e.kind === 'time' ? 'Timed hold' : 'Reps'}${e.perSide ? ' · each side' : ''}`}
            </Text>
          </View>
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
