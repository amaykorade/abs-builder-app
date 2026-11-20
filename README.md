# Abs Builder

Guided core training plus fat-loss habits. Visible abs need both.

Expo SDK 58 · Expo Router · TypeScript · Zustand (persisted with AsyncStorage)

## Run

```bash
npm install
npm start          # press i / a / w for iOS, Android, web
npm test           # plan engine unit tests (node:test, no extra deps)
npm run typecheck
npm run lint
```

## Structure

```
src/
  app/                 routes (Expo Router)
    _layout.tsx        root stack, gates onboarding vs app
    onboarding.tsx     8-step quiz → personal plan
    (tabs)/            Today · Plan · Progress · Profile
    workout.tsx        guided workout player (timers, rest, XP)
    exercise/[id].tsx  exercise detail
  components/ui.tsx    design-system primitives (Text, Card, Button, Chip, Stepper, ...)
  constants/theme.ts   colors, spacing, radius
  lib/                 pure logic, no React (unit-tested)
    exercises.ts       exercise library
    plan.ts            program generator, targets, streaks, XP
  store/app-store.ts   app state + persistence
```

## Not built yet (MVP roadmap)

- Exercise demo videos (`media` field on exercises)
- Progress photos + before/after slider (expo-image-picker)
- Accounts + cloud sync (Supabase), replace local store persistence
- Paywall (RevenueCat), push reminders (expo-notifications), analytics
- Imperial units, light theme
