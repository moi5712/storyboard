/** 劇情卡之間的敘事連結標籤（與故事板 Relationship 無關） */
export type PlotLinkTagId =
  | 'foreshadow'
  | 'payoff'
  | 'parallel'
  | 'contrast'
  | 'callback'
  | 'cause'
  | 'echo';

export interface PlotLinkTagOption {
  id: PlotLinkTagId;
  label: string;
  /** Tailwind badge 色 */
  badgeClass: string;
}

export const PLOT_LINK_TAGS: PlotLinkTagOption[] = [
  { id: 'foreshadow', label: '伏筆', badgeClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300' },
  { id: 'payoff', label: '回收', badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' },
  { id: 'parallel', label: '平行', badgeClass: 'bg-sky-500/15 text-sky-700 dark:text-sky-300' },
  { id: 'contrast', label: '對照', badgeClass: 'bg-violet-500/15 text-violet-700 dark:text-violet-300' },
  { id: 'callback', label: '呼應', badgeClass: 'bg-rose-500/15 text-rose-700 dark:text-rose-300' },
  { id: 'cause', label: '因果', badgeClass: 'bg-orange-500/15 text-orange-700 dark:text-orange-300' },
  { id: 'echo', label: '映照', badgeClass: 'bg-teal-500/15 text-teal-700 dark:text-teal-300' },
];

export function getPlotLinkTagLabel(id: string): string {
  return PLOT_LINK_TAGS.find((t) => t.id === id)?.label ?? id;
}

export function getPlotLinkTagBadgeClass(id: string): string {
  return PLOT_LINK_TAGS.find((t) => t.id === id)?.badgeClass ?? 'bg-surface-hover text-foreground-secondary';
}
