import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { dayKey, levelFromXp, streak, XP, type Profile } from '@/lib/plan';
import type { SetLog } from '@/lib/stats';

export type Habit = 'calories' | 'protein' | 'steps';
export type CheckIn = { date: string; weightKg: number; waistCm?: number };
export type CompletedSession = { index: number; date: string; durationSec: number };

type State = {
  profile: Profile | null;
  completed: CompletedSession[];
  /** every finished set, for the exercise history and dashboard */
  sets: SetLog[];
  checkIns: CheckIn[];
  habits: Record<string, Partial<Record<Habit, boolean>>>;
  setProfile: (p: Profile) => void;
  completeSession: (durationSec: number) => void;
  logSet: (log: Omit<SetLog, 'date'>) => void;
  toggleHabit: (h: Habit) => void;
  addCheckIn: (c: Omit<CheckIn, 'date'>) => void;
  reset: () => void;
};

// Older saves have no `sets`; persist's shallow merge fills it from here.
const empty = { profile: null, completed: [], sets: [], checkIns: [], habits: {} };

// shortcut: device-local storage only; move to Supabase when accounts/sync land.
export const useAppStore = create<State>()(
  persist(
    (set) => ({
      ...empty,
      setProfile: (profile) =>
        set((s) => ({ profile, checkIns: s.checkIns.length ? s.checkIns : [{ date: dayKey(), weightKg: profile.weightKg }] })),
      completeSession: (durationSec) =>
        set((s) => ({ completed: [...s.completed, { index: s.completed.length, date: dayKey(), durationSec }] })),
      logSet: (log) => set((s) => ({ sets: [...s.sets, { ...log, date: dayKey() }] })),
      toggleHabit: (h) =>
        set((s) => {
          const today = dayKey();
          return { habits: { ...s.habits, [today]: { ...s.habits[today], [h]: !s.habits[today]?.[h] } } };
        }),
      addCheckIn: (c) =>
        set((s) => ({ checkIns: [...s.checkIns.filter((x) => x.date !== dayKey()), { ...c, date: dayKey() }] })),
      reset: () => set(empty),
    }),
    { name: 'abs-builder', version: 1, storage: createJSONStorage(() => AsyncStorage) },
  ),
);

export function useHydrated() {
  const [hydrated, setHydrated] = useState(useAppStore.persist.hasHydrated());
  useEffect(() => useAppStore.persist.onFinishHydration(() => setHydrated(true)), []);
  return hydrated;
}

/** XP, level and streak derived from saved activity. */
export function useStats() {
  const completed = useAppStore((s) => s.completed);
  const habits = useAppStore((s) => s.habits);
  const habitCount = Object.values(habits).reduce((n, d) => n + Object.values(d).filter(Boolean).length, 0);
  const xp = completed.length * XP.workout + habitCount * XP.habit;
  const active = [...completed.map((c) => c.date), ...Object.keys(habits).filter((d) => Object.values(habits[d]).some(Boolean))];
  return { xp, ...levelFromXp(xp), streak: streak(active) };
}
