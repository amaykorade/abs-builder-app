import { useEffect, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';

import { Colors, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { DEMOS, demoPoints, fitScale, LEN, VIEW, type Point } from '@/lib/figure';

/** Animated side-view body model demonstrating an exercise, with the core highlighted. */
export function BodyFigure({ exerciseId, label }: { exerciseId: string; label: string }) {
  const demo = DEMOS[exerciseId];
  // Sized from the screen (not onLayout) so it draws on the first frame, with no flash between sets.
  const width = Math.min(useWindowDimensions().width, MaxContentWidth) - Spacing.md * 2;
  const [ms, setMs] = useState(0);

  useEffect(() => {
    const start = Date.now();
    let raf = requestAnimationFrame(function tick() {
      setMs(Date.now() - start);
      raf = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(raf);
  }, [exerciseId]);

  if (!demo) return null;
  const s = width / VIEW.w;
  const z = fitScale(demo);
  const p = demoPoints(demo, ms);
  const bone = (a: Point, b: Point, thick: number, color: string) => (
    <Bone a={a} b={b} thick={thick * z * s} s={s} color={color} />
  );
  const near = Colors.text;
  const far = Colors.muted;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Animated demonstration: ${label}`}
      style={{ width, aspectRatio: VIEW.w / VIEW.h, backgroundColor: Colors.card, borderRadius: Radius.md, overflow: 'hidden' }}>
      <>
          {demo.hang ? (
            <Line y={(VIEW.bar - 1.5) * s} thick={2.5 * s} />
          ) : (
            <Line y={VIEW.floor * s} thick={1} />
          )}
          {/* far side first so the near side draws over it */}
          <View style={{ opacity: 0.45, position: 'absolute', inset: 0 }}>
            {bone(p.hip, p.knee2, 6, far)}
            {bone(p.knee2, p.foot2, 5, far)}
            {bone(p.shoulder, p.elbow2, 4.5, far)}
            {bone(p.elbow2, p.hand2, 4, far)}
          </View>
          {bone(p.hip, p.shoulder, 8, Colors.accent)}
          {bone(p.shoulder, p.head, 3.5, near)}
          <Dot at={p.head} r={LEN.head * z * s} color={near} s={s} />
          {bone(p.hip, p.knee, 6, near)}
          {bone(p.knee, p.foot, 5, near)}
          {bone(p.shoulder, p.elbow, 4.5, near)}
          {bone(p.elbow, p.hand, 4, near)}
      </>
    </View>
  );
}

function Bone({ a, b, thick, s, color }: { a: Point; b: Point; thick: number; s: number; color: string }) {
  const dx = (b[0] - a[0]) * s;
  const dy = (b[1] - a[1]) * s;
  const len = Math.hypot(dx, dy) + thick; // + thick so the rounded caps cover the joints
  return (
    <View
      style={{
        position: 'absolute',
        width: len,
        height: thick,
        left: ((a[0] + b[0]) / 2) * s - len / 2,
        top: ((a[1] + b[1]) / 2) * s - thick / 2,
        borderRadius: thick / 2,
        backgroundColor: color,
        transform: [{ rotate: `${Math.atan2(dy, dx)}rad` }],
      }}
    />
  );
}

function Dot({ at, r, s, color }: { at: Point; r: number; s: number; color: string }) {
  return (
    <View
      style={{
        position: 'absolute', width: r * 2, height: r * 2, borderRadius: r,
        left: at[0] * s - r, top: at[1] * s - r, backgroundColor: color,
      }}
    />
  );
}

function Line({ y, thick }: { y: number; thick: number }) {
  return <View style={{ position: 'absolute', left: 0, right: 0, top: y, height: thick, backgroundColor: Colors.border }} />;
}
