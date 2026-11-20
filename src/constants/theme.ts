// shortcut: dark-only palette, add a light palette if users ask for it.
export const Colors = {
  bg: '#0B0B0F',
  card: '#16161D',
  cardAlt: '#20202A',
  border: '#2A2A36',
  text: '#F5F5F7',
  muted: '#9A9AA8',
  accent: '#C6FF3D',
  onAccent: '#0B0B0F',
  fire: '#FF8A3D',
  danger: '#FF5A5F',
} as const;

export const Spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 } as const;

export const Radius = { sm: 10, md: 16, lg: 24, pill: 999 } as const;

export const MaxContentWidth = 640;
