/**
 * 編劇結構模板註冊表
 *
 * 新增模板：
 * 1. 在 story-templates/ 新增 xxx.ts，匯出 StoryTemplateDef
 * 2. 在下方 STORY_TEMPLATE_DEFS 陣列加入該定義
 * 3. 卡片 stageId 需對應模板內 stages[].id
 */

import type { TheoryTemplate } from '../../types';
import { defineStoryTemplate, getTemplateById, getStageById } from './registry';
import { THREE_ACT } from './three-act';
import { HEROS_JOURNEY } from './heros-journey';
import { SAVE_THE_CAT } from './save-the-cat';
import { FOUR_STEPS } from './four-steps';

/** 在此註冊所有內建模板（順序 = 下拉選單順序） */
export const STORY_TEMPLATE_DEFS = [
  THREE_ACT,
  HEROS_JOURNEY,
  SAVE_THE_CAT,
  FOUR_STEPS,
] as const;

export const BUILT_IN_TEMPLATES: TheoryTemplate[] = STORY_TEMPLATE_DEFS.map(defineStoryTemplate);

export const DEFAULT_TEMPLATE_ID = THREE_ACT.id;

export { defineStoryTemplate, getTemplateById, getStageById };
export { remapCardsOnTemplateChange, applyStageToCard, resolveStageForTemplate } from './templateSwitch';
export { STAGE_TO_BEAT, BEAT_TO_STAGE, beatForStage } from './beats';
export type { CanonicalBeat } from './beats';
export type { StoryTemplateDef, StoryStageDef } from './types';

// 個別模板定義（方便直接引用或複製修改）
export { THREE_ACT, HEROS_JOURNEY, SAVE_THE_CAT, FOUR_STEPS };
