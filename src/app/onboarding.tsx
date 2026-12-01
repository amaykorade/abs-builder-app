import { useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { ExerciseDemo } from '@/components/exercise-demo';
import { Button, Card, Chip, Icon, ProgressBar, Screen, Stat, Stepper, Text } from '@/components/ui';
import { Colors, Spacing } from '@/constants/theme';
import { absBodyFat, dailyTargets, weeksToAbs, type Profile } from '@/lib/plan';
import { prefersImperial, units } from '@/lib/units';
import { useAppStore } from '@/store/app-store';

const BODY_FAT = {
  male: [10, 15, 20, 25, 30],
  female: [18, 22, 27, 32, 37],
} as const;
const BF_LABEL = ['Very lean', 'Athletic', 'Average', 'Soft', 'Higher'];

export default function Onboarding() {
  const setProfile = useAppStore((s) => s.setProfile);
  const [step, setStep] = useState(0);
  const [p, setP] = useState<Profile>({
    sex: 'male', age: 25, heightCm: 175, weightKg: 75, bodyFat: 20, level: 1, daysPerWeek: 3, imperial: prefersImperial(),
  });
  const update = (patch: Partial<Profile>) => setP((prev) => ({ ...prev, ...patch }));
  const u = units(p.imperial);
  const unitChips = (
    <View style={{ flexDirection: 'row', gap: Spacing.sm }}>
      {([false, true] as const).map((imperial) => (
        <View key={String(imperial)} style={{ flex: 1 }}>
          <Chip label={imperial ? 'lb · ft' : 'kg · cm'} selected={!!p.imperial === imperial} onPress={() => update({ imperial })} />
        </View>
      ))}
    </View>
  );

  const steps: { title: string; subtitle?: string; body: ReactNode }[] = [
    {
      title: 'Build abs that actually show',
      subtitle: 'Everyone has abs. You see them when you train your core and lose the fat on top. This plan does both.',
      body: (
        <>
          <ExerciseDemo exerciseId="crunch" label="Crunch" />
          {[
            'Watch every move in 3D before you do it',
            '10–15 minute workouts that get harder each week',
            'Every set tracked, so you see real progress',
          ].map((t) => (
            <View key={t} style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
              <Icon name="check" size={18} color={Colors.accent} />
              <Text>{t}</Text>
            </View>
          ))}
        </>
      ),
    },
    {
      title: 'Your sex',
      subtitle: 'Used for calorie and body-fat targets.',
      body: (['male', 'female'] as const).map((s) => (
        <Chip key={s} label={s === 'male' ? 'Male' : 'Female'} selected={p.sex === s}
          onPress={() => update({ sex: s, bodyFat: BODY_FAT[s][2] })} />
      )),
    },
    { title: 'Your age', body: <Stepper value={p.age} min={16} max={80} unit="yrs" onChange={(age) => update({ age })} /> },
    {
      title: 'Your height',
      body: (
        <>
          {unitChips}
          <Stepper value={u.toLength(p.heightCm)} min={u.toLength(130)} max={u.toLength(220)} unit={u.length}
            onChange={(v) => update({ heightCm: u.fromLength(v) })} />
          {p.imperial && <Text muted style={{ textAlign: 'center' }}>{u.height(p.heightCm)}</Text>}
        </>
      ),
    },
    {
      title: 'Your weight',
      body: (
        <>
          {unitChips}
          <Stepper value={p.imperial ? Math.round(u.toWeight(p.weightKg)) : u.toWeight(p.weightKg)} step={p.imperial ? 1 : 0.5} min={u.toWeight(35)} max={u.toWeight(200)} unit={u.weight}
            onChange={(v) => update({ weightKg: u.fromWeight(v) })} />
        </>
      ),
    },
    {
      title: 'Where are you now?',
      subtitle: 'Your best guess is fine. You will track real progress with weekly check-ins.',
      body: BODY_FAT[p.sex].map((bf, i) => (
        <Chip key={bf} label={`${BF_LABEL[i]} · ~${bf}%`} selected={p.bodyFat === bf} onPress={() => update({ bodyFat: bf })} />
      )),
    },
    {
      title: 'Training experience',
      body: ([1, 2, 3] as const).map((level) => (
        <Chip key={level} label={['Beginner', 'Some experience', 'Advanced'][level - 1]} selected={p.level === level}
          onPress={() => update({ level })} />
      )),
    },
    {
      title: 'Days per week',
      subtitle: 'Workouts take 10–15 minutes.',
      body: ([3, 4] as const).map((d) => (
        <Chip key={d} label={`${d} days`} selected={p.daysPerWeek === d} onPress={() => update({ daysPerWeek: d })} />
      )),
    },
    { title: 'Your plan is ready', body: <PlanSummary p={p} /> },
  ];

  const last = step === steps.length - 1;
  // The lb stepper shows whole pounds; save that, not the unrounded kg it came from.
  const saved = p.imperial ? { ...p, weightKg: u.fromWeight(Math.round(u.toWeight(p.weightKg))) } : p;
  const current = steps[step];

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.md }}>
        {step > 0 && (
          <Text variant="label" muted onPress={() => setStep(step - 1)} accessibilityRole="button">
            Back
          </Text>
        )}
        <View style={{ flex: 1 }}>
          <ProgressBar value={(step + 1) / steps.length} />
        </View>
      </View>

      <View style={{ flex: 1, gap: Spacing.lg, paddingTop: Spacing.xl }}>
        <View style={{ gap: Spacing.sm }}>
          <Text variant="title">{current.title}</Text>
          {current.subtitle && <Text muted>{current.subtitle}</Text>}
        </View>
        <View style={{ gap: Spacing.sm }}>{current.body}</View>
      </View>

      <Button title={last ? 'Start my plan' : step === 0 ? 'Get started' : 'Continue'}
        onPress={() => (last ? setProfile(saved) : setStep(step + 1))} />
    </Screen>
  );
}

function PlanSummary({ p }: { p: Profile }) {
  const t = dailyTargets(p);
  const weeks = weeksToAbs(p);
  return (
    <>
      <Card style={{ borderColor: Colors.accent }}>
        <Text variant="hero" style={{ color: Colors.accent }}>{weeks === 0 ? 'Now' : `~${weeks} wks`}</Text>
        <Text muted>
          {weeks === 0
            ? 'You are already lean enough. Training will make your abs pop.'
            : `Estimated time to reach ~${absBodyFat(p.sex)}% body fat, where abs usually show.`}
        </Text>
      </Card>
      <Card>
        <Text variant="label">Daily targets</Text>
        <View style={{ flexDirection: 'row' }}>
          <Stat label="calories" value={`${t.calories}`} />
          <Stat label="protein" value={`${t.proteinG}g`} />
          <Stat label="steps" value={`${t.steps / 1000}k`} />
        </View>
      </Card>
      <Card>
        <Text variant="label">8-week core program</Text>
        <Text muted>{p.daysPerWeek} guided workouts a week, getting harder every week.</Text>
      </Card>
      <Text variant="caption" muted>
        Estimates only, not medical advice. Check with a doctor before starting a new diet or exercise program.
      </Text>
    </>
  );
}
