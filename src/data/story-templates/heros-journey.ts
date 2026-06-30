import type { StoryTemplateDef } from './types';

/** 英雄之旅 · 坎貝爾神話結構 */
export const HEROS_JOURNEY: StoryTemplateDef = {
  id: 'heros-journey',
  name: "英雄之旅 (Hero's Journey)",
  description: '約瑟夫·坎貝爾的神話結構。適合刻畫主角的心靈轉變與史詩冒險。',
  stages: [
    { id: 'hj-ordinary', name: '平凡世界', nameEn: 'Ordinary World', description: '介紹英雄的平常生活背景與缺乏。', positionRatio: 8 },
    { id: 'hj-call', name: '冒險的召喚', nameEn: 'Call to Adventure', description: '神秘力量、任務或事件打破一成不變。', positionRatio: 16 },
    { id: 'hj-refusal', name: '拒絕召喚', nameEn: 'Refusal of the Call', description: '恐懼、責任或負擔讓英雄短暫猶豫。', positionRatio: 24 },
    { id: 'hj-mentor', name: '遇見導師', nameEn: 'Meeting the Mentor', description: '獲得神秘指引、知識、庇護或裝備。', positionRatio: 32 },
    { id: 'hj-threshold', name: '跨越第一道邊界', description: '離開舒适區，正式跨入未知世界。', positionRatio: 40 },
    { id: 'hj-tests', name: '盟友與敵人', nameEn: 'Tests, Allies, Enemies', description: '在新世界中遭遇摩擦、考驗並結識夥伴。', positionRatio: 52 },
    { id: 'hj-approach', name: '接近最深處的洞穴', description: '大戰前的沉澱，英雄接近最核心的危險點。', positionRatio: 64 },
    { id: 'hj-ordeal', name: '嚴峻考驗', nameEn: 'The Ordeal', description: '九死一生的危機，經歷核心恐懼的洗禮。', positionRatio: 72 },
    { id: 'hj-reward', name: '獲得寶劍', nameEn: 'The Reward', description: '戰勝危機後得到的戰利品、真相或神祕藥。', positionRatio: 80 },
    { id: 'hj-roadback', name: '回歸之路', nameEn: 'The Road Back', description: '帶著戰利品踏上返程，背後威脅拉響警報。', positionRatio: 88 },
    { id: 'hj-resurrection', name: '復活與蛻變', nameEn: 'Resurrection', description: '最終生死對決，舊的缺點徹底死亡重獲新生。', positionRatio: 94 },
    { id: 'hj-elixir', name: '帶著萬能藥回歸', description: '回到平凡世界，用獲得的智慧啟發群體。', positionRatio: 98 },
  ],
};
