export const Colors = {
  background: '#0B1220',
  backgroundElevated: '#121A2B',
  surface: '#1A2438',
  surfaceMuted: '#243049',
  border: '#2E3C57',
  textPrimary: '#F5F7FB',
  textSecondary: '#A9B4C7',
  textMuted: '#7A869C',
  accent: '#E11D2E',
  accentSoft: '#FF4D5E',
  accentBlue: '#1B6BFF',
  accentGold: '#F5C518',
  success: '#22C55E',
  warning: '#F59E0B',
  danger: '#EF4444',
  white: '#FFFFFF',
  black: '#000000',
  overlay: 'rgba(0,0,0,0.55)',
  cardGlow: 'rgba(225, 29, 46, 0.18)',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  xxxl: 36,
} as const;

export const Radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  pill: 999,
} as const;

export const Typography = {
  brand: {
    fontSize: 26,
    fontWeight: '800' as const,
    letterSpacing: 0.4,
  },
  title: {
    fontSize: 22,
    fontWeight: '700' as const,
  },
  subtitle: {
    fontSize: 16,
    fontWeight: '600' as const,
  },
  body: {
    fontSize: 14,
    fontWeight: '400' as const,
  },
  caption: {
    fontSize: 12,
    fontWeight: '500' as const,
  },
  button: {
    fontSize: 14,
    fontWeight: '700' as const,
  },
};

export const Shadows = {
  card: {
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 8},
    shadowOpacity: 0.28,
    shadowRadius: 16,
    elevation: 8,
  },
};
