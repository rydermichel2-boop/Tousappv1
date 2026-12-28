export interface ThemeColors {
  bg: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  textMuted: string;
  primary: string;
  primarySoft: string;
  accent: string;
  cta: string;
  success: string;
  warning: string;
  danger: string;
}

export const LIGHT_THEME: ThemeColors = {
  bg: '#F6F6FA',
  surface: '#FFFFFF',
  surfaceAlt: '#F2F1F8',
  border: '#E6E4F0',
  text: '#141320',
  textMuted: '#6B6782',
  primary: '#5B3DF5',
  primarySoft: '#F2EFFD',
  accent: '#A21CAF',
  cta: '#D91A5B',
  success: '#15803D',
  warning: '#B45309',
  danger: '#DC2626',
};

export const DARK_THEME: ThemeColors = {
  bg: '#0C0B14',
  surface: '#141320',
  surfaceAlt: '#1D1B2C',
  border: '#262338',
  text: '#F4F3FA',
  textMuted: '#9D98B5',
  primary: '#7C5DFA',
  primarySoft: '#231D40',
  accent: '#C026D3',
  cta: '#D91A5B',
  success: '#4ADE80',
  warning: '#FBBF24',
  danger: '#FB7185',
};
