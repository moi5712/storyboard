export const UI_COLORS = {
  brand: "#5D4037",
  accentPink: "#FFD1DC",
  accentBlue: "#A5D8FF",
  accentMint: "#B2F2BB",
  accentYellow: "#FFF3BF",
  accentPurple: "#E5DBFF",
  cardBorder: "#FDF2F2",
  creamBg: "#FFFDF0",
  white: "#FFFFFF",
  mutedIcon: "#6B7280",
} as const;

export const PALETTE_COLORS = [
  { name: "粉紅", value: UI_COLORS.accentPink },
  { name: "薄荷", value: UI_COLORS.accentMint },
  { name: "淺藍", value: UI_COLORS.accentBlue },
  { name: "鵝黃", value: UI_COLORS.accentYellow },
  { name: "淡紫", value: UI_COLORS.accentPurple },
  { name: "珊瑚", value: "#FFABAB" },
  { name: "薄橘", value: "#FFD8A8" },
  { name: "淺青", value: "#B2EBF2" },
  { name: "霧灰", value: "#E8E8EB" },
  { name: "黑色", value: "#6a6a7f" },
  { name: "白色", value: UI_COLORS.white },
];

export const ICONS = [
  // 動物
  "🐶", "🐱", "🐰", "🦊", "🐻", "🐼", "🐨", "🐯",
  "🦁", "🐮", "🐷", "🐸", "🐵", "🦄", "🦉", "🐧",
  "🤖", "🐺", "🐻‍❄️", "🐭", "🦝", "🐹", "🦋",

  // 人物與角色
  "👩", "👨", "👧", "👦", "👵", "👴", "👽", "👻",
  "🦹", "🧙", "🧑‍⚕️", "🧑‍🌾", "🧑‍⚖️", "🧑‍🏫",
  "🧑‍🎓", "🧑‍💼", "🧑‍🔬", "🧑‍💻", "👮", "🕵️", "🧛",

  // 植物與自然
  "🍀", "🌵", "🌻", "🌷", "🌼", "🌹", "🌸", "🍄",

  // 符號與物件
  "⭐", "❤️", "♠️", "♥️", "♦️", "♣️", "🔥", "❄️",
  "💎", "👑", "🧿", "🍔", "☕", "🎮", "🎸", "🎨"
];

/** 關係圖畫布：底色 + 圖案（與 React Flow Background 對應） */
export type CanvasPatternType = "dots" | "grid" | "solid";

export interface CanvasBackground {
  fillColor: string;
  pattern: CanvasPatternType;
  /** 點點／格線時的前景圖案色 */
  patternColor: string;
}

export const DEFAULT_CANVAS_BACKGROUND: CanvasBackground = {
  fillColor: UI_COLORS.creamBg,
  pattern: "dots",
  patternColor: "#F8E7D8",
};

/** 畫布底色預設（偏淺、好閱讀） */
export const CANVAS_LIGHT_COLORS = [
  { name: "奶油白", color: UI_COLORS.creamBg },
  { name: "薄荷淡", color: "#EEFCF3" },
  { name: "天空淺藍", color: "#EFF8FF" },
  { name: "粉藕", color: "#FFF6F8" },
  { name: "薰衣草淡", color: "#F5F2FF" },
  { name: "暖沙米", color: "#FAF6F0" },
  { name: "淺灰", color: "#F5F5F8" },
] as const;

export const CANVAS_PATTERN_OPTIONS = [
  { name: "點點", pattern: "dots" as const },
  { name: "格線", pattern: "grid" as const },
  { name: "無圖案", pattern: "solid" as const },
] as const;
