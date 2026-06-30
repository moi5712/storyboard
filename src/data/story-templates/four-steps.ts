import type { StoryTemplateDef } from './types';

/** 起承轉合 · 東方傳統敘事 */
export const FOUR_STEPS: StoryTemplateDef = {
  id: 'four-steps',
  name: '起承轉合 (Traditional Asian Arc)',
  description: '東方傳統的非線性或階段敘事，以情感與因果鋪陳見長。',
  stages: [
    { id: '4s-qi', name: '起', nameEn: 'Introduction', description: '交代人物、環境與故事發端，設定初始核心目標。', positionRatio: 20 },
    { id: '4s-cheng', name: '承', nameEn: 'Elaboration', description: '正面開展情節，細節延展，蓄勢待發，多層矛盾浮現。', positionRatio: 45 },
    { id: '4s-zhuan', name: '轉', nameEn: 'Transition', description: '情勢急轉，爆發核心非線性轉變，引入意想不到的事件或情感高峰。', positionRatio: 75 },
    { id: '4s-he', name: '合', nameEn: 'Summary / Conclusion', description: '情節收斂，解答所有未解，餘味無窮或塵埃落定。', positionRatio: 95 },
  ],
};
