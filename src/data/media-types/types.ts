import { MediaType } from '../../types';

export interface MediaTypeConfig {
  id: MediaType;
  /** PlotEditor 下拉選單顯示文字 */
  selectLabel: string;
  firstLevel: string;
  secondLevel: string;
  /** 結構欄計數，如 場、章、節點 */
  unit: string;
  /** 時長單位，如 分、頁 */
  durationUnit: string;
  /** 時間軸總長標籤 */
  timelineTotalLabel: string;
  /** 大廳卡片類型標籤 */
  typeLabel: string;
  defaultSceneTitle: string;
}

/** 不含 id / selectLabel，供結構編輯與匯出使用 */
export type MediaLevelConfig = Omit<MediaTypeConfig, 'id' | 'selectLabel'>;
