export const colors = {
  bg: '#090D0B',
  bgDeep: '#060907',
  surface: '#121815',
  surfaceHigh: '#19211D',
  surfaceHighest: '#212B26',
  inputBg: '#0E1411',
  border: '#202A24',
  borderLight: '#2C3831',
  lime: '#D4F56A',
  limeBright: '#E1FF7A',
  limeSoft: 'rgba(212, 245, 106, 0.12)',
  limeBorder: 'rgba(212, 245, 106, 0.32)',
  coral: '#FF8A5B',
  coralSoft: 'rgba(255, 138, 91, 0.13)',
  coralBorder: 'rgba(255, 138, 91, 0.32)',
  amber: '#FFD166',
  blue: '#6BB8FF',
  violet: '#B69CFF',
  teal: '#4FD1C5',
  pink: '#FF8FBF',
  text: '#F4F7F1',
  textSecondary: '#A7B2AA',
  textMuted: '#6E7B73',
  onAccent: '#0D1307',
  onCoral: '#1B0C05',
  danger: '#FF6B6B',
  dangerSoft: 'rgba(255, 107, 107, 0.12)',
  dangerBorder: 'rgba(255, 107, 107, 0.30)',
  overlay: 'rgba(2, 5, 3, 0.72)',
  white: '#FFFFFF',
  black: '#000000',
} as const;

export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  displayMedium: 'SpaceGrotesk_500Medium',
  displaySemi: 'SpaceGrotesk_600SemiBold',
  display: 'SpaceGrotesk_700Bold',
} as const;

export const radius = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 22,
  xxl: 28,
  pill: 999,
} as const;

export const layout = {
  maxWidth: 560,
  screenPadding: 20,
  tabBarSpace: 116,
} as const;

/** Converte #RRGGBB em rgba(r,g,b,a). */
export function alpha(hex: string, opacity: number): string {
  const normalized = hex.replace('#', '');
  if (normalized.length !== 6) return hex;
  const r = parseInt(normalized.slice(0, 2), 16);
  const g = parseInt(normalized.slice(2, 4), 16);
  const b = parseInt(normalized.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}

export const shadows = {
  floating: {
    shadowColor: '#000000',
    shadowOpacity: 0.45,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 16,
  },
  soft: {
    shadowColor: '#000000',
    shadowOpacity: 0.28,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
} as const;
