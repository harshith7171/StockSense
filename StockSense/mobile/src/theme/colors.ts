import { ThemeMode } from '../shared/types';

export interface ThemePalette {
  bg: string;
  card: string;
  cardAlt: string;
  border: string;
  text: string;
  textMuted: string;
  primary: string;
  primaryText: string;
  accent: string;
  navy: string;
  success: string;
  successBg: string;
  warning: string;
  warningBg: string;
  danger: string;
  dangerBg: string;
  indigo: string;
  indigoBg: string;
}

export const LIGHT_THEME: ThemePalette = {
  bg: '#f8fafc',
  card: '#ffffff',
  cardAlt: '#f1f5f9',
  border: '#e2e8f0',
  text: '#0f172a',
  textMuted: '#64748b',
  primary: '#0f172a',
  primaryText: '#ffffff',
  accent: '#2563eb',
  navy: '#0f172a',
  success: '#059669',
  successBg: '#ecfdf5',
  warning: '#d97706',
  warningBg: '#fffbeb',
  danger: '#e11d48',
  dangerBg: '#fff1f2',
  indigo: '#4f46e5',
  indigoBg: '#eef2ff',
};

export const DARK_THEME: ThemePalette = {
  bg: '#080e1c',
  card: '#0f172a',
  cardAlt: '#162547',
  border: '#1e293b',
  text: '#f8fafc',
  textMuted: '#94a3b8',
  primary: '#2563eb',
  primaryText: '#ffffff',
  accent: '#3b82f6',
  navy: '#0f172a',
  success: '#34d399',
  successBg: '#064e3b',
  warning: '#fbbf24',
  warningBg: '#451a03',
  danger: '#fb7185',
  dangerBg: '#4c0519',
  indigo: '#818cf8',
  indigoBg: '#1e1b4b',
};

export function getPalette(mode: ThemeMode): ThemePalette {
  return mode === 'dark' ? DARK_THEME : LIGHT_THEME;
}
