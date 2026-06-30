/**
 * 全專案色彩標準
 *
 * UI：灰階 + accent / success / danger（3 語意色）
 * 故事板：情節/角色共用 5 色；靈感卡固定單色
 */

import { DEFAULT_THEME_COLOR } from './theme';

export const SEMANTIC = {
  accent: DEFAULT_THEME_COLOR,
  success: '#059669',
  danger: '#e11d48',
} as const;

export type CardColorSwatch = {
  readonly value: string;
  readonly display: string;
  readonly label: string;
};

/** 情節卡 + 角色 preset 共用（5 色） */
export const CONTENT_PALETTE: readonly CardColorSwatch[] = [
  { value: '#dbeafe', display: '#2563eb', label: '天藍' },
  { value: '#d1fae5', display: '#059669', label: '薄荷' },
  { value: '#ffe4e6', display: '#e11d48', label: '珊瑚' },
  { value: '#fef3c7', display: '#d97706', label: '琥珀' },
  { value: '#e2e8f0', display: '#475569', label: '石墨' },
] as const;

/** @deprecated 請用 CONTENT_PALETTE */
export const PLOT_CARD_PALETTE = CONTENT_PALETTE;

/** 靈感卡固定單色（不可選） */
export const IDEA_CARD_COLOR = '#f1f5f9';
export const IDEA_CARD_DISPLAY = '#64748b';

export const DEFAULT_PLOT_CARD = CONTENT_PALETTE[0].value;
export const DEFAULT_IDEA_CARD = IDEA_CARD_COLOR;
export const DEFAULT_RELATION = '#64748b';

export const DEFAULT_AVATAR = CONTENT_PALETTE[0].display;

export function getCardPalette(type: 'plot' | 'idea') {
  return type === 'plot' ? CONTENT_PALETTE : [];
}

export function getAvatarSwatches() {
  return CONTENT_PALETTE.map(({ display, label }) => ({
    value: display,
    label,
  }));
}

export function isPresetAvatarColor(hex: string): boolean {
  const upper = hex.toUpperCase();
  return CONTENT_PALETTE.some((s) => s.display.toUpperCase() === upper);
}

export function cardColorToDisplay(cardColor: string): string {
  const upper = cardColor.toUpperCase();
  for (const swatch of CONTENT_PALETTE) {
    if (swatch.value.toUpperCase() === upper) return swatch.display;
  }
  if (upper === IDEA_CARD_COLOR.toUpperCase()) return IDEA_CARD_DISPLAY;
  return cardColor;
}
