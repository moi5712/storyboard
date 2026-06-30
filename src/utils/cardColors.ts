import type { Card } from '../types';
import {
  CONTENT_PALETTE,
  IDEA_CARD_COLOR,
  DEFAULT_PLOT_CARD,
  DEFAULT_IDEA_CARD,
  DEFAULT_RELATION,
  DEFAULT_AVATAR,
  getCardPalette,
  cardColorToDisplay,
  isPresetAvatarColor,
} from '../design/colors';

export {
  CONTENT_PALETTE,
  CONTENT_PALETTE as PLOT_CARD_PALETTE,
  IDEA_CARD_COLOR,
  getCardPalette,
  getAvatarSwatches,
  cardColorToDisplay,
  isPresetAvatarColor,
  DEFAULT_PLOT_CARD as DEFAULT_PLOT_COLOR,
  DEFAULT_IDEA_CARD as DEFAULT_IDEA_COLOR,
  DEFAULT_RELATION as DEFAULT_RELATION_COLOR,
  CONTENT_PALETTE as CARD_COLOR_PALETTE,
} from '../design/colors';

export { DEFAULT_AVATAR } from '../design/colors';

const PLOT_VALUES = CONTENT_PALETTE.map((c) => c.value.toUpperCase());
const AVATAR_VALUES = CONTENT_PALETTE.map((c) => c.display.toUpperCase());
const CARD_VALUE_TO_DISPLAY = Object.fromEntries(
  CONTENT_PALETTE.map((c) => [c.value.toUpperCase(), c.display.toUpperCase()])
);

const LEGACY_PLOT_COLOR_MAP: Record<string, string> = {
  '#1E293B': '#E2E8F0',
  '#7F1D1D': '#FFE4E6',
  '#14532D': '#D1FAE5',
  '#1E3A8A': '#DBEAFE',
  '#4C1D95': '#E2E8F0',
  '#831843': '#FFE4E6',
  '#78350F': '#FEF3C7',
  '#EDE9FE': '#E2E8F0',
  '#FECDD3': '#FFE4E6',
  '#BBF7D0': '#D1FAE5',
  '#BFDBFE': '#DBEAFE',
  '#DDD6FE': '#E2E8F0',
  '#FBCFE8': '#FFE4E6',
  '#FDE68A': '#FEF3C7',
};

function hexLuminance(hex: string): number {
  const raw = hex.replace('#', '');
  if (raw.length !== 6) return 1;
  const r = parseInt(raw.slice(0, 2), 16) / 255;
  const g = parseInt(raw.slice(2, 4), 16) / 255;
  const b = parseInt(raw.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function snapToPalette(hex: string, palette: readonly { value: string }[]): string {
  const upper = hex.toUpperCase();
  const allowed = palette.map((c) => c.value.toUpperCase());
  if (allowed.includes(upper)) return upper;

  const target = hexLuminance(hex);
  let best: string = palette[0].value;
  let bestDiff = Infinity;
  for (const { value } of palette) {
    const diff = Math.abs(hexLuminance(value) - target);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = value;
    }
  }
  return best.toUpperCase();
}

export function getStageDotColor(_stageColor?: string): string {
  return '#94a3b8';
}

export function migrateCardColor(color: string | undefined, type: 'plot' | 'idea' = 'plot'): string {
  if (type === 'idea') return DEFAULT_IDEA_CARD.toUpperCase();

  const defaultColor = DEFAULT_PLOT_CARD;

  if (!color) return defaultColor.toUpperCase();

  const upper = color.toUpperCase();

  if (LEGACY_PLOT_COLOR_MAP[upper]) return LEGACY_PLOT_COLOR_MAP[upper];
  if (PLOT_VALUES.includes(upper)) return upper;
  if (color.startsWith('#') && hexLuminance(color) < 0.35) {
    return snapToPalette(defaultColor, CONTENT_PALETTE);
  }
  return snapToPalette(color, CONTENT_PALETTE);
}

export function isDarkCardColor(color: string): boolean {
  if (!color.startsWith('#')) return false;
  return hexLuminance(color) < 0.45;
}

const VERY_LIGHT_BACKGROUND_LUMINANCE = 0.85;

/** 極亮底色（色票、頭像等）；不影響 cardUiClasses */
export function isVeryLightBackground(color: string): boolean {
  if (!color.startsWith('#')) return false;
  return hexLuminance(color) >= VERY_LIGHT_BACKGROUND_LUMINANCE;
}

/** 有色底上的文字（如頭像首字） */
export function coloredSurfaceForegroundClass(color: string): string {
  return isVeryLightBackground(color) ? 'text-black/70' : 'text-white';
}

/** 色票／頭像上的 icon 對比色 */
export function contrastIconClass(color: string): string {
  return isVeryLightBackground(color) ? 'text-black/70' : 'text-white/90';
}

function parseHexRgb(hex: string): [number, number, number] | null {
  const raw = hex.replace('#', '');
  if (raw.length !== 6) return null;
  const n = parseInt(raw, 16);
  if (Number.isNaN(n)) return null;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function cardTintColor(cardColor: string, alpha: number): string {
  const dark = isDarkCardColor(cardColor);
  if (dark) return `rgba(255,255,255,${alpha})`;
  const rgb = parseHexRgb(cardColorToDisplay(cardColor));
  if (!rgb) return `rgba(15,23,42,${(alpha * 0.35).toFixed(3)})`;
  return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha})`;
}

export function cardUiOverlays(cardColor: string) {
  const dark = isDarkCardColor(cardColor);
  const displayHex = cardColorToDisplay(cardColor);
  const rgb = parseHexRgb(displayHex);
  // 不透明版 chip：模擬 rgba(顯示色, alpha) 疊加在**卡片底色**上的實際顯色
  // 這樣才能與仍使用透明疊加的其他 chip 在視覺上對齊
  const bgRgb = parseHexRgb(cardColor) ?? rgb;
  const solidChip = (() => {
    if (!rgb || !bgRgb) return displayHex;
    if (dark) {
      // 深色卡：白色 0.24 疊在卡片底色上
      const a = 0.24;
      return `rgb(${Math.round(255*a+bgRgb[0]*(1-a))},${Math.round(255*a+bgRgb[1]*(1-a))},${Math.round(255*a+bgRgb[2]*(1-a))})`;
    }
    // 淺色卡：顯示色 0.22 疊在卡片底色上
    const a = 0.22;
    return `rgb(${Math.round(rgb[0]*a+bgRgb[0]*(1-a))},${Math.round(rgb[1]*a+bgRgb[1]*(1-a))},${Math.round(rgb[2]*a+bgRgb[2]*(1-a))})`;
  })();
  return {
    header: cardTintColor(cardColor, dark ? 0.14 : 0.16),
    chip: cardTintColor(cardColor, dark ? 0.24 : 0.22),
    solidChip,
    iconHover: cardTintColor(cardColor, dark ? 0.2 : 0.18),
    track: cardTintColor(cardColor, dark ? 0.18 : 0.12),
  };
}

export function cardUiClasses(cardColor: string) {
  const dark = isDarkCardColor(cardColor);
  return {
    title: dark ? 'text-white' : 'text-foreground',
    titleHover: dark ? 'group-hover:text-white' : 'group-hover:text-foreground',
    body: dark ? 'text-white/80' : 'text-foreground/75',
    chip: dark ? 'text-white/90' : 'text-foreground/70',
    divider: dark ? 'border-white/20' : 'border-black/10',
    headerBg: dark ? 'bg-black/10' : 'bg-black/[0.03]',
    control: dark
      ? 'bg-white/10 border-white/20 text-white/90 focus:border-white/40'
      : 'bg-black/5 border-black/10 text-foreground/80 focus:border-accent/40',
    iconBtn: dark
      ? 'text-white/55 hover:text-white'
      : 'text-foreground/40 hover:text-foreground',
    iconBtnDanger: dark
      ? 'text-white/55 hover:text-red-300'
      : 'text-foreground/40 hover:text-danger',
    meta: dark ? 'text-white/55' : 'text-foreground/50',
    actionLink: dark
      ? 'text-white/75 hover:bg-white/15 hover:text-white'
      : 'text-foreground/65 hover:bg-black/5 hover:text-foreground',
    overflowBadge: dark ? 'text-white/80' : 'text-foreground/65',
    cardBorder: dark ? 'border-white/15 hover:border-white/25' : 'border-black/10 hover:border-black/20',
    durationTrack: dark ? 'bg-black/15' : 'bg-black/5',
  };
}

export function migrateCards(cards: Card[]): Card[] {
  return cards.map((card) => {
    const migrated = migrateCardColor(card.color, card.type);
    const normalized = card.color.toUpperCase();
    return migrated === normalized ? card : { ...card, color: migrated };
  });
}

export function migrateAvatarColor(color: string | undefined): string {
  if (!color) return DEFAULT_AVATAR;

  const upper = color.toUpperCase();

  if (CARD_VALUE_TO_DISPLAY[upper]) return CARD_VALUE_TO_DISPLAY[upper];
  if (AVATAR_VALUES.includes(upper)) return upper;

  // 自訂色：不在 preset 內則保留
  if (color.startsWith('#') && !isPresetAvatarColor(color)) {
    return upper;
  }

  const legacyGrays = ['#64748B', '#475569', '#94A3B8', '#334155', '#7C3AED', '#8B5CF6'];
  if (legacyGrays.includes(upper)) {
    return snapToPalette(color, CONTENT_PALETTE.map((c) => ({ value: c.display })));
  }

  if (color.startsWith('#') && hexLuminance(color) > 0.7) {
    return snapToPalette(color, CONTENT_PALETTE.map((c) => ({ value: c.display })));
  }

  return snapToPalette(color, CONTENT_PALETTE.map((c) => ({ value: c.display })));
}

export function migrateAvatarColorToDisplay(value: string): string {
  return migrateAvatarColor(value);
}
