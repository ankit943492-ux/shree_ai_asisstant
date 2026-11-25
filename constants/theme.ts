export type ThemeMode = 'dark' | 'light';

export interface ThemeColors {
  bg: string;
  bgSecondary: string;
  surface: string;
  surfaceAlt: string;
  surfaceRaised: string;
  border: string;
  borderStrong: string;
  primary: string;
  primaryDeep: string;
  primarySoft: string;
  primaryGlow: string;
  onPrimary: string;
  text: string;
  textMuted: string;
  textDim: string;
  success: string;
  successSoft: string;
  warning: string;
  danger: string;
  dangerSoft: string;
  bubbleUser: string;
  bubbleUserText: string;
  bubbleAi: string;
  overlay: string;
  tabBar: string;
  inputBg: string;
  codeBg: string;
  codeText: string;
}

const shared = {
  primary: '#FF8C00',
  primaryDeep: '#FF5722',
  success: '#34D399',
  danger: '#FF5A6A',
};

export const darkColors: ThemeColors = {
  ...shared,
  bg: '#050507',
  bgSecondary: '#0A0A0E',
  surface: '#111116',
  surfaceAlt: '#17171E',
  surfaceRaised: '#1E1E27',
  border: 'rgba(255,255,255,0.08)',
  borderStrong: 'rgba(255,255,255,0.16)',
  primarySoft: 'rgba(255,140,0,0.14)',
  primaryGlow: 'rgba(255,140,0,0.38)',
  onPrimary: '#1B0E00',
  text: '#F7F5F2',
  textMuted: '#A5A2AE',
  textDim: '#6F6D7A',
  successSoft: 'rgba(52,211,153,0.14)',
  warning: '#FFC24B',
  dangerSoft: 'rgba(255,90,106,0.14)',
  bubbleUser: '#3A1E02',
  bubbleUserText: '#FFEBD6',
  bubbleAi: '#131318',
  overlay: 'rgba(0,0,0,0.7)',
  tabBar: '#0C0C11',
  inputBg: '#15151C',
  codeBg: '#0A0A0D',
  codeText: '#E9E6DF',
};

export const lightColors: ThemeColors = {
  ...shared,
  bg: '#FFF9F2',
  bgSecondary: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceAlt: '#FFF3E4',
  surfaceRaised: '#FFE9D1',
  border: 'rgba(38,20,0,0.09)',
  borderStrong: 'rgba(38,20,0,0.18)',
  primarySoft: 'rgba(255,140,0,0.13)',
  primaryGlow: 'rgba(255,140,0,0.3)',
  onPrimary: '#FFFFFF',
  text: '#1C1308',
  textMuted: '#756453',
  textDim: '#A08D7A',
  successSoft: 'rgba(16,185,129,0.12)',
  warning: '#B7791F',
  dangerSoft: 'rgba(255,90,106,0.12)',
  bubbleUser: '#FF8C00',
  bubbleUserText: '#FFFFFF',
  bubbleAi: '#FFFFFF',
  overlay: 'rgba(20,10,0,0.55)',
  tabBar: '#FFFFFF',
  inputBg: '#FFF1DF',
  codeBg: '#1C1308',
  codeText: '#FFEBD6',
};

export const radii = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 22,
  xl: 30,
  pill: 999,
};

export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 28,
  xxl: 40,
};

export const typography = {
  hero: 32,
  h1: 26,
  h2: 21,
  h3: 17,
  body: 15,
  small: 13,
  tiny: 11,
};
