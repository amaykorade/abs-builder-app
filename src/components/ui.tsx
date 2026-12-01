import * as Haptics from 'expo-haptics';
import { SymbolView } from 'expo-symbols';
import { useRef, type ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text as RNText,
  View,
  type ColorValue,
  type StyleProp,
  type TextProps,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, FocusColors, FocusLabels, MaxContentWidth, Radius, Spacing } from '@/constants/theme';

const ICONS = {
  today: { ios: 'flame.fill', android: 'local_fire_department' },
  plan: { ios: 'calendar', android: 'calendar_month' },
  progress: { ios: 'chart.line.uptrend.xyaxis', android: 'trending_up' },
  profile: { ios: 'person.fill', android: 'person' },
  play: { ios: 'play.fill', android: 'play_arrow' },
  check: { ios: 'checkmark.circle.fill', android: 'check_circle' },
  close: { ios: 'xmark', android: 'close' },
  bolt: { ios: 'bolt.fill', android: 'bolt' },
  timer: { ios: 'timer', android: 'timer' },
} as const;

export type IconName = keyof typeof ICONS;

// Fire-and-forget: haptics are a nicety, so a device without them (Low Power Mode, web) must never throw.
export const haptic = {
  tap: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}),
  tick: () => Haptics.selectionAsync().catch(() => {}),
  success: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}),
  warn: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {}),
};

export function Icon({ name, size = 22, color = Colors.text }: { name: IconName; size?: number; color?: ColorValue }) {
  const n = ICONS[name];
  return <SymbolView name={{ ios: n.ios, android: n.android, web: n.android }} size={size} tintColor={color} />;
}

type Variant = 'hero' | 'title' | 'heading' | 'body' | 'label' | 'caption';

export function Text({ variant = 'body', muted, style, ...rest }: TextProps & { variant?: Variant; muted?: boolean }) {
  return <RNText style={[text[variant], muted && { color: Colors.muted }, style]} {...rest} />;
}

export function Screen({ children, scroll = true }: { children: ReactNode; scroll?: boolean }) {
  const body = <View style={styles.content}>{children}</View>;
  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      {scroll ? <ScrollView contentContainerStyle={styles.scroll}>{body}</ScrollView> : body}
    </SafeAreaView>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Button({
  title,
  onPress,
  kind = 'primary',
  icon,
  disabled,
}: {
  title: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary';
  icon?: IconName;
  disabled?: boolean;
}) {
  const primary = kind === 'primary';
  const fg = primary ? Colors.onAccent : Colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: primary ? Colors.accent : Colors.cardAlt },
        (pressed || disabled) && { opacity: disabled ? 0.4 : 0.8 },
      ]}>
      {icon && <Icon name={icon} size={18} color={fg} />}
      <Text variant="label" style={{ color: fg }}>
        {title}
      </Text>
    </Pressable>
  );
}

export function Chip({ label, selected, onPress, tone = Colors.accent }: { label: string; selected: boolean; onPress: () => void; tone?: string }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={() => {
        haptic.tick();
        onPress();
      }}
      style={[styles.chip, selected && { borderColor: tone, backgroundColor: Colors.cardAlt }]}>
      <Text variant="label" style={selected && { color: tone }}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Small rounded label, e.g. a streak or a week marker. */
export function Pill({ children, color = Colors.muted }: { children: ReactNode; color?: string }) {
  return (
    <View style={[styles.pill, { borderColor: color }]}>
      <Text variant="caption" style={{ color, fontWeight: '700' }}>{children}</Text>
    </View>
  );
}

/** Colour-coded core area: dot + name. */
export function FocusTag({ focus }: { focus: keyof typeof FocusColors }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: FocusColors[focus] }} />
      <Text variant="caption" muted>{FocusLabels[focus]}</Text>
    </View>
  );
}

export function ProgressBar({ value, color = Colors.accent }: { value: number; color?: string }) {
  const pct = `${Math.round(Math.min(1, Math.max(0, value)) * 100)}%` as const;
  return (
    <View style={styles.track}>
      <View style={[styles.fill, { width: pct, backgroundColor: color }]} />
    </View>
  );
}

export function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, gap: 2 }}>
      <Text variant="heading">{value}</Text>
      <Text variant="caption" muted>
        {label}
      </Text>
    </View>
  );
}

export function Stepper({
  value,
  onChange,
  step = 1,
  min,
  max,
  unit,
}: {
  value: number;
  onChange: (v: number) => void;
  step?: number;
  min: number;
  max: number;
  unit: string;
}) {
  const clamp = (v: number) => Math.round(Math.min(max, Math.max(min, v)) * 10) / 10;
  const set = (v: number) => {
    haptic.tick();
    onChange(clamp(v));
  };
  // Hold to repeat, speeding up: going from 75 to 95 kg shouldn't take 40 taps.
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const hold = (dir: 1 | -1) => {
    let v = value;
    let delay = 380;
    const tick = () => {
      v = clamp(v + dir * step);
      set(v);
    };
    tick();
    const repeat = () => {
      tick();
      delay = Math.max(45, delay * 0.8);
      timer.current = setTimeout(repeat, delay);
    };
    timer.current = setTimeout(repeat, delay);
  };
  const release = () => clearTimeout(timer.current);
  return (
    <View
      style={styles.stepper}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={unit}
      accessibilityValue={{ text: `${value} ${unit}` }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => set(value + (e.nativeEvent.actionName === 'increment' ? step : -step))}>
      <Pressable onPressIn={() => hold(-1)} onPressOut={release} style={styles.stepBtn}>
        <Text variant="title">−</Text>
      </Pressable>
      <Text variant="title" style={{ minWidth: 120, textAlign: 'center' }}>
        {value}
        <Text variant="body" muted>
          {' '}
          {unit}
        </Text>
      </Text>
      <Pressable onPressIn={() => hold(1)} onPressOut={release} style={styles.stepBtn}>
        <Text variant="title">+</Text>
      </Pressable>
    </View>
  );
}

const text = StyleSheet.create({
  hero: { color: Colors.text, fontSize: 64, fontWeight: '800', fontVariant: ['tabular-nums'] },
  title: { color: Colors.text, fontSize: 30, lineHeight: 36, fontWeight: '800' },
  heading: { color: Colors.text, fontSize: 20, lineHeight: 26, fontWeight: '700' },
  body: { color: Colors.text, fontSize: 16, lineHeight: 22 },
  label: { color: Colors.text, fontSize: 15, fontWeight: '600' },
  caption: { color: Colors.text, fontSize: 13, lineHeight: 18 },
});

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.bg },
  scroll: { flexGrow: 1 },
  content: {
    flex: 1,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    padding: Spacing.md,
    gap: Spacing.md,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  button: {
    minHeight: 52,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  chip: {
    minHeight: 48,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.sm,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.card,
    justifyContent: 'center',
  },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stepBtn: {
    width: 56,
    height: 56,
    borderRadius: Radius.pill,
    backgroundColor: Colors.cardAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderRadius: Radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  track: { height: 8, borderRadius: Radius.pill, backgroundColor: Colors.cardAlt, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: Radius.pill },
});
