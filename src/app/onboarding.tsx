import { useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { ExerciseDemo } from '@/components/exercise-demo';
import { Button, Card, Chip, Icon, ProgressBar, Screen, Stat, Stepper, Text } from '@/components/ui';
import { Colors, Spacing } from '@/constants/theme';
import { absBodyFat, dailyTargets, weeksToAbs, type Profile } from '@/lib/plan';
import { useAppStore } from '@/store/app-store';

// shortcut: metric units only, add a kg/lb + cm/ft toggle before launch in the US.
const BODY_FAT = {
  male: [10, 15, 20, 25, 30],
  female: [18, 22, 27, 32, 37],
} as const;
const BF_LABEL = ['Very lean', 'Athletic', 'Average', 'Soft', 'Higher'];

export default function Onboarding() {
  const setProfile = useAppStore((s) => s.setProfile);
  const [step, setStep] = useState(0);
  const [p, setP] = useState<Profile>({
    sex: 'male', age: 25, heightCm: 175, weightKg: 75, bodyFat: 20, level: 1, daysPerWeek: 3,
  });
  const update = (patch: Partial<Profile>) => setP((prev) => ({ ...prev, ...patch }));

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
    { title: 'Your height', body: <Stepper value={p.heightCm} min={130} max={220} unit="cm" onChange={(heightCm) => update({ heightCm })} /> },
    { title: 'Your weight', body: <Stepper value={p.weightKg} step={0.5} min={35} max={200} unit="kg" onChange={(weightKg) => update({ weightKg })} /> },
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
        onPress={() => (last ? setProfile(p) : setStep(step + 1))} />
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
