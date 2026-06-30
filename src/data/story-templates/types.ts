import type { TheoryTemplate, TemplateStage } from '../../types';

/** 撰寫模板時使用的階段定義（color 可省略，預設灰階） */
export interface StoryStageDef {
  id: string;
  /** 中文名稱 */
  name: string;
  /** 英文名稱（選填，與 name 分開保存） */
  nameEn?: string;
  description: string;
  /** 時間軸上的建議位置 0–100 */
  positionRatio: number;
  color?: string;
}

/** 撰寫模板時使用的完整定義 */
export interface StoryTemplateDef {
  id: string;
  /** 下拉選單顯示名稱 */
  name: string;
  description: string;
  stages: StoryStageDef[];
}

export type { TheoryTemplate, TemplateStage };
