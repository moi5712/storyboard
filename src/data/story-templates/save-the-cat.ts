import type { StoryTemplateDef } from './types';

/** 救貓咪 · 十五關鍵針 */
export const SAVE_THE_CAT: StoryTemplateDef = {
  id: 'save-the-cat',
  name: '救貓咪十五關鍵針 (Save the Cat!)',
  description: '好萊塢最受歡迎的商業編劇黃金法寶，節奏感極佳。',
  stages: [
    { id: 'stc-opening', name: '開場畫面', nameEn: 'Opening Image', description: '奠定故事視覺、基調與初始心境。', positionRatio: 2 },
    { id: 'stc-theme', name: '主題言明', nameEn: 'Theme Stated', description: '某人有意無意中向主角揭示故事核心哲理。', positionRatio: 5 },
    { id: 'stc-baseline', name: '現狀鋪陳', nameEn: 'Set-up', description: '交代主角生活現狀，展現必須改正的內在缺點。', positionRatio: 10 },
    { id: 'stc-catalyst', name: '催化劑', nameEn: 'Catalyst', description: '重大變故。主角原有的生活圈徹底崩塌。', positionRatio: 12 },
    { id: 'stc-debate', name: '辯論階段', nameEn: 'Debate', description: '主角陷入困惑：「我該冒險前進，還是縮在原地？」', positionRatio: 18 },
    { id: 'stc-break', name: '跨入第二幕', nameEn: 'Break into Two', description: '主角下定決心跨入充滿驚喜的新世界。', positionRatio: 25 },
    { id: 'stc-bstory', name: 'B 故事線', nameEn: 'B Story', description: '通常引入夥伴/戀人，探討真正的內在主題。', positionRatio: 30 },
    { id: 'stc-fun', name: '玩樂與遊戲', nameEn: 'Fun and Games', description: '預告大餐！呈現題材賣點，充滿喜劇或冒險高能。', positionRatio: 42 },
    { id: 'stc-midpoint', name: '中點', nameEn: 'Midpoint', description: '故事核心翻轉。假性勝利（危機未解）或假性失敗。', positionRatio: 50 },
    { id: 'stc-badguys', name: '反派進逼', nameEn: 'Bad Guys Close In', description: '障礙加倍，外在反對勢力與內在疑慮左右夾擊。', positionRatio: 62 },
    { id: 'stc-lost', name: '失去一切', nameEn: 'All is Lost', description: '死神的氣息。主角面臨最大崩盤，毫無退路。', positionRatio: 75 },
    { id: 'stc-darknight', name: '靈魂暗夜', nameEn: 'Dark Night', description: '崩潰絕望。主角反思自我缺點，打破重組。', positionRatio: 80 },
    { id: 'stc-break3', name: '跨入第三幕', nameEn: 'Break into Three', description: '將 A 與 B 線索融合，頓悟解決困境的精妙解法。', positionRatio: 85 },
    { id: 'stc-finale', name: '大結局', nameEn: 'Finale', description: '用自體覺醒的心靈重振旗鼓，徹底摧毀阻礙。', positionRatio: 95 },
    { id: 'stc-closing', name: '終場畫面', nameEn: 'Closing Image', description: '與開場呼應，展現主角由內而外的驚天蛻變。', positionRatio: 99 },
  ],
};
