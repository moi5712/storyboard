import type { StoryTemplateDef } from './types';

/** 經典三幕劇 · 25% : 50% : 25% */
export const THREE_ACT: StoryTemplateDef = {
  id: 'three-act',
  name: '經典三幕劇 (Three-Act Structure)',
  description:
    '最經典的故事結構。將故事分為鋪陳 (Setup)、對抗 (Confrontation) 與解決 (Resolution)，常見比例為 25% : 50% : 25%。',
  stages: [
    {
      id: '3act-setup',
      name: '第一幕：開端 / 鋪陳',
      nameEn: 'Setup',
      description: '建立世界觀、介紹主角，引入生活現狀設定。',
      positionRatio: 10,
    },
    {
      id: '3act-inciting',
      name: '觸發事件',
      nameEn: 'Inciting Incident',
      description: '打破主角日常生活平衡的事件。',
      positionRatio: 20,
    },
    {
      id: '3act-plotpoint1',
      name: '第一幕情節點',
      nameEn: 'Plot Point 1',
      description: '主角被迫踏上旅程，無法回頭。',
      positionRatio: 28,
    },
    {
      id: '3act-confrontation',
      name: '第二幕：對抗 / 發展',
      nameEn: 'Confrontation',
      description: '主角面對重重障礙與衝突，難度逐漸升級。',
      positionRatio: 40,
    },
    {
      id: '3act-midpoint',
      name: '故事中點',
      nameEn: 'Midpoint',
      description: '情節發生重大轉折，主角主動性提升或遭遇假性勝利/假性失敗。',
      positionRatio: 50,
    },
    {
      id: '3act-darknight',
      name: '靈魂暗夜',
      nameEn: 'Dark Night of the Soul',
      description: '希望破滅，主角陷入歷史最低點，認清核心缺點。',
      positionRatio: 70,
    },
    {
      id: '3act-plotpoint2',
      name: '第二幕情節點',
      nameEn: 'Plot Point 2',
      description: '得到關鍵啟示，主角重振旗鼓發起最後反擊。',
      positionRatio: 78,
    },
    {
      id: '3act-resolution',
      name: '第三幕：解決 / 高潮',
      nameEn: 'Resolution',
      description: '決戰與收尾，問題得到解答，主角獲得成長。',
      positionRatio: 90,
    },
  ],
};
