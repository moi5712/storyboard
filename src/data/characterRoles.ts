/**
 * 角色劇本定位
 *
 * 修改此檔即可調整編輯表單、篩選選單與卡片上的定位顯示。
 * - key：資料儲存用識別碼（勿隨意更改，否則既有角色可能對不上）
 * - label：顯示名稱
 */
export const CHARACTER_ROLES = [
  { key: 'protagonist', label: '主角' },
  { key: 'supporting', label: '配角' },
  { key: 'antagonist', label: '反派' },
  { key: 'minor', label: '路人' },
] as const;

export type CharacterRole = (typeof CHARACTER_ROLES)[number]['key'];

export const CHARACTER_ROLE_LABELS: Record<CharacterRole, string> = Object.fromEntries(
  CHARACTER_ROLES.map(({ key, label }) => [key, label]),
) as Record<CharacterRole, string>;

/** 編輯表單下拉選單 */
export const CHARACTER_ROLE_OPTIONS: { value: CharacterRole; label: string }[] =
  CHARACTER_ROLES.map(({ key, label }) => ({ value: key, label }));

/** 篩選選單（含「全部」） */
export const CHARACTER_ROLE_FILTER_OPTIONS: { value: CharacterRole | 'all'; label: string }[] = [
  { value: 'all', label: '全部' },
  ...CHARACTER_ROLE_OPTIONS,
];
