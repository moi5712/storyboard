/**
 * 跨模板的語意節點（canonical beats）
 * 多個模板階段可映射到同一 beat；切換模板時 beat → 目標模板預設階段
 */
export type CanonicalBeat =
  | 'opening'
  | 'setup'
  | 'inciting'
  | 'debate'
  | 'break1'
  | 'rising'
  | 'midpoint'
  | 'crisis'
  | 'dark'
  | 'break2'
  | 'climax'
  | 'closing';

/** 各模板階段 id → 語意節點 */
export const STAGE_TO_BEAT: Record<string, CanonicalBeat> = {
  // 三幕劇
  '3act-setup': 'setup',
  '3act-inciting': 'inciting',
  '3act-plotpoint1': 'break1',
  '3act-confrontation': 'rising',
  '3act-midpoint': 'midpoint',
  '3act-darknight': 'dark',
  '3act-plotpoint2': 'break2',
  '3act-resolution': 'climax',

  // 英雄之旅
  'hj-ordinary': 'setup',
  'hj-call': 'inciting',
  'hj-refusal': 'debate',
  'hj-mentor': 'setup',
  'hj-threshold': 'break1',
  'hj-tests': 'rising',
  'hj-approach': 'midpoint',
  'hj-ordeal': 'dark',
  'hj-reward': 'break2',
  'hj-roadback': 'crisis',
  'hj-resurrection': 'climax',
  'hj-elixir': 'closing',

  // 救貓咪
  'stc-opening': 'opening',
  'stc-theme': 'setup',
  'stc-baseline': 'setup',
  'stc-catalyst': 'inciting',
  'stc-debate': 'debate',
  'stc-break': 'break1',
  'stc-bstory': 'rising',
  'stc-fun': 'rising',
  'stc-midpoint': 'midpoint',
  'stc-badguys': 'crisis',
  'stc-lost': 'dark',
  'stc-darknight': 'dark',
  'stc-break3': 'break2',
  'stc-finale': 'climax',
  'stc-closing': 'closing',

  // 起承轉合
  '4s-qi': 'setup',
  '4s-cheng': 'rising',
  '4s-zhuan': 'dark',
  '4s-he': 'climax',
};

/** 語意節點 → 各模板預設階段 id（多 beat 可匯入同一階段） */
export const BEAT_TO_STAGE: Record<string, Partial<Record<CanonicalBeat, string>>> = {
  'three-act': {
    opening: '3act-setup',
    setup: '3act-setup',
    inciting: '3act-inciting',
    debate: '3act-inciting',
    break1: '3act-plotpoint1',
    rising: '3act-confrontation',
    midpoint: '3act-midpoint',
    crisis: '3act-darknight',
    dark: '3act-darknight',
    break2: '3act-plotpoint2',
    climax: '3act-resolution',
    closing: '3act-resolution',
  },
  'heros-journey': {
    opening: 'hj-ordinary',
    setup: 'hj-ordinary',
    inciting: 'hj-call',
    debate: 'hj-refusal',
    break1: 'hj-threshold',
    rising: 'hj-tests',
    midpoint: 'hj-approach',
    crisis: 'hj-roadback',
    dark: 'hj-ordeal',
    break2: 'hj-reward',
    climax: 'hj-resurrection',
    closing: 'hj-elixir',
  },
  'save-the-cat': {
    opening: 'stc-opening',
    setup: 'stc-baseline',
    inciting: 'stc-catalyst',
    debate: 'stc-debate',
    break1: 'stc-break',
    rising: 'stc-fun',
    midpoint: 'stc-midpoint',
    crisis: 'stc-badguys',
    dark: 'stc-darknight',
    break2: 'stc-break3',
    climax: 'stc-finale',
    closing: 'stc-closing',
  },
  'four-steps': {
    opening: '4s-qi',
    setup: '4s-qi',
    inciting: '4s-qi',
    debate: '4s-qi',
    break1: '4s-qi',
    rising: '4s-cheng',
    midpoint: '4s-cheng',
    crisis: '4s-zhuan',
    dark: '4s-zhuan',
    break2: '4s-zhuan',
    climax: '4s-he',
    closing: '4s-he',
  },
};

export function beatForStage(stageId: string | undefined): CanonicalBeat | undefined {
  if (!stageId) return undefined;
  return STAGE_TO_BEAT[stageId];
}

export function defaultStageForBeat(
  templateId: string,
  beat: CanonicalBeat,
  validStageIds: Set<string>
): string | undefined {
  const mapped = BEAT_TO_STAGE[templateId]?.[beat];
  if (mapped && validStageIds.has(mapped)) return mapped;
  return undefined;
}
