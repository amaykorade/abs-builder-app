// Everything is stored metric; these convert only for display and input.
const LB_PER_KG = 2.20462;
const round1 = (v: number) => Math.round(v * 10) / 10;

export type Units = ReturnType<typeof units>;

export const units = (imperial?: boolean) =>
  imperial
    ? {
        weight: 'lb', length: 'in',
        toWeight: (kg: number) => round1(kg * LB_PER_KG), fromWeight: (lb: number) => lb / LB_PER_KG,
        // inches snap to ½ so the stepper shows tidy values
        toLength: (cm: number) => Math.round((cm / 2.54) * 2) / 2, fromLength: (inch: number) => inch * 2.54,
        height: (cm: number) => { const i = Math.round(cm / 2.54); return `${Math.floor(i / 12)}′${i % 12}″`; },
      }
    : {
        weight: 'kg', length: 'cm',
        toWeight: round1, fromWeight: (kg: number) => kg,
        toLength: round1, fromLength: (cm: number) => cm,
        height: (cm: number) => `${Math.round(cm)} cm`,
      };

/** US, Liberia and Myanmar default to pounds and inches. */
export const prefersImperial = () => {
  try {
    return /-(US|LR|MM)\b/.test(Intl.DateTimeFormat().resolvedOptions().locale);
  } catch {
    return false;
  }
};
