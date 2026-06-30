/**
 * 世界觀設定分類
 *
 * 修改此檔即可調整側邊欄、手機選單、編輯表單與卡片上的分類顯示。
 * - key：資料儲存用識別碼（勿隨意更改，否則既有設定可能對不上）
 * - navLabel：側邊欄 / 手機選單的簡短名稱
 * - label：卡片與編輯表單的完整名稱
 */
export const WORLD_CATEGORIES = [
  { key: 'geography', navLabel: '地理', label: '地理與環境空間' },
  { key: 'chronology', navLabel: '歷史', label: '歷史事件與年表' },
  { key: 'magic-tech', navLabel: '科技 / 法術', label: '科技與法術體系' },
  { key: 'social', navLabel: '社會', label: '社會制度與陣營' },
  { key: 'term', navLabel: '名詞', label: '名詞解釋學字典' },
] as const;

export type WorldCategory = (typeof WORLD_CATEGORIES)[number]['key'];

export const WORLD_CATEGORY_LABELS: Record<WorldCategory, string> = Object.fromEntries(
  WORLD_CATEGORIES.map(({ key, label }) => [key, label]),
) as Record<WorldCategory, string>;

/** 側邊欄與手機分類選單（含「全部」） */
export const WORLD_CATEGORY_NAV: { key: WorldCategory | 'all'; label: string }[] = [
  { key: 'all', label: '全部' },
  ...WORLD_CATEGORIES.map(({ key, navLabel }) => ({ key, label: navLabel })),
];
