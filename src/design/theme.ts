import type { CSSProperties } from 'react';

export const DEFAULT_THEME_COLOR = '#0d9488';

function parseHex(hex: string): [number, number, number] | null {
  const raw = hex.replace('#', '');
  if (raw.length !== 6) return null;
  const n = parseInt(raw, 16);
  if (Number.isNaN(n)) return null;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function pickOnSolidColor(themeColor: string): '#ffffff' | '#0f172a' {
  const rgb = parseHex(themeColor);
  if (!rgb) return '#ffffff';
  const lum =
    (rgb[0] / 255) * 0.2126 + (rgb[1] / 255) * 0.7152 + (rgb[2] / 255) * 0.0722;
  return lum >= 0.85 ? '#0f172a' : '#ffffff';
}

export function buildThemeVars(themeColor: string): CSSProperties {
  const color = themeColor.startsWith('#') ? themeColor : DEFAULT_THEME_COLOR;
  return {
    ['--color-accent' as string]: color,
    ['--color-accent-hover' as string]: `color-mix(in srgb, ${color} 85%, black)`,
    ['--color-accent-soft' as string]: `color-mix(in srgb, ${color} 12%, white)`,
    ['--color-accent-foreground' as string]: `color-mix(in srgb, ${color} 55%, black)`,
    ['--color-accent-on-solid' as string]: pickOnSolidColor(color),
  };
}

export function resolveThemeColor(project?: { themeColor?: string }): string {
  return project?.themeColor?.startsWith('#') ? project.themeColor : DEFAULT_THEME_COLOR;
}
