import type { MediaType } from '../types';

export type BodyBlockType =
  | 'dialogue'
  | 'scene-heading'
  | 'transition'
  | 'paragraph'
  | 'stage-direction'
  | 'stage-cue'
  | 'game-choice';

export type StageCueKind = 'sound' | 'light' | 'fx';

export interface GameChoiceOption {
  id: string;
  label: string;
}

export interface BodyBlockBase {
  id: string;
  type: BodyBlockType;
}

export type BodyBlock =
  | (BodyBlockBase & { type: 'paragraph'; text: string })
  | (BodyBlockBase & {
      type: 'scene-heading';
      intExt: string;
      location: string;
      time: string;
    })
  | (BodyBlockBase & {
      type: 'dialogue';
      characterId?: string;
      characterName: string;
      /** 角色名後方括號標註，如 V.O.、O.S.（標準劇本格式） */
      characterSuffix?: string;
      parenthetical?: string;
      line: string;
    })
  | (BodyBlockBase & { type: 'transition'; text: string })
  | (BodyBlockBase & { type: 'stage-direction'; text: string })
  | (BodyBlockBase & { type: 'stage-cue'; cueKind: StageCueKind; text: string })
  | (BodyBlockBase & {
      type: 'game-choice';
      prompt: string;
      options: GameChoiceOption[];
    });

export interface CardBody {
  version: 1;
  blocks: BodyBlock[];
}

/** 場景標頭：內/外景 */
export const SCENE_INT_EXT_OPTIONS = ['INT.', 'EXT.', 'INT./EXT.'] as const;

/** 常見轉場（Fountain 標準） */
export const TRANSITION_OPTIONS = [
  'CUT TO:',
  'CUT TO BLACK:',
  'SMASH CUT TO:',
  'MATCH CUT TO:',
  'DISSOLVE TO:',
  'FADE IN:',
  'FADE OUT:',
  'FADE TO:',
  'FADE TO BLACK:',
  'TIME CUT:',
] as const;

/** 常見時間（Fountain 標準） */
export const SCENE_TIME_OPTIONS = [
  'DAY',
  'NIGHT',
  'DAWN',
  'DUSK',
  'CONTINUOUS',
  'LATER',
  'SAME',
] as const;

/** 對白通用角色預設（無關聯角色卡時使用） */
export const CHARACTER_ONE_OFF_PRESETS = ['男人', '女人', '群眾'] as const;

/** 對白角色名後方括號標註（標準劇本英文縮寫） */
export const CHARACTER_SUFFIX_PRESETS = [
  'V.O.',
  'O.S.',
  'O.C.',
  "CONT'D",
  'PRE-LAP',
  'FILTER',
  'SUBTITLE',
  'INTERCOM',
  'RADIO',
  'SINGING',
  'WHISPER',
] as const;

export const STAGE_CUE_KIND_OPTIONS: { value: StageCueKind; label: string }[] = [
  { value: 'sound', label: '音效' },
  { value: 'light', label: '燈光' },
  { value: 'fx', label: '特效' },
];

export interface BodyBlockCommand {
  type: BodyBlockType;
  label: string;
  slash: string;
  hint: string;
}

const PARAGRAPH_COMMAND: BodyBlockCommand = {
  type: 'paragraph',
  label: '段落',
  slash: '段落',
  hint: '敘事 / 場景描述',
};

const SCENE_HEADING_COMMAND: BodyBlockCommand = {
  type: 'scene-heading',
  label: '場景',
  slash: '場景',
  hint: 'INT. 地點 — 時間',
};

const DIALOGUE_COMMAND: BodyBlockCommand = {
  type: 'dialogue',
  label: '對白',
  slash: '對白',
  hint: '對白',
};

const TRANSITION_COMMAND: BodyBlockCommand = {
  type: 'transition',
  label: '轉場',
  slash: '轉場',
  hint: 'CUT TO:',
};

const STAGE_DIRECTION_COMMAND: BodyBlockCommand = {
  type: 'stage-direction',
  label: '舞台',
  slash: '舞台',
  hint: '舞台指示',
};

const STAGE_CUE_COMMAND: BodyBlockCommand = {
  type: 'stage-cue',
  label: '音效',
  slash: '音效',
  hint: '音效 / 燈光',
};

const GAME_CHOICE_COMMAND: BodyBlockCommand = {
  type: 'game-choice',
  label: '選項',
  slash: '選項',
  hint: '玩家分支選項',
};

const SCREENPLAY_COMMANDS: BodyBlockCommand[] = [
  SCENE_HEADING_COMMAND,
  PARAGRAPH_COMMAND,
  DIALOGUE_COMMAND,
  TRANSITION_COMMAND,
];

const STAGE_COMMANDS: BodyBlockCommand[] = [
  SCENE_HEADING_COMMAND,
  STAGE_DIRECTION_COMMAND,
  DIALOGUE_COMMAND,
  STAGE_CUE_COMMAND,
  TRANSITION_COMMAND,
];

const GAME_COMMANDS: BodyBlockCommand[] = [
  PARAGRAPH_COMMAND,
  DIALOGUE_COMMAND,
  GAME_CHOICE_COMMAND,
];

const PROSE_COMMANDS: BodyBlockCommand[] = [PARAGRAPH_COMMAND, DIALOGUE_COMMAND];

/** 依媒體類型回傳 slash 選單可用區塊 */
export function getBodyBlockCommands(mediaType: MediaType): BodyBlockCommand[] {
  switch (mediaType) {
    case 'novel':
      return PROSE_COMMANDS;
    case 'stage':
      return STAGE_COMMANDS;
    case 'game':
      return GAME_COMMANDS;
    case 'movie':
    case 'tv':
    default:
      return SCREENPLAY_COMMANDS;
  }
}

/** 新建場景時的預設區塊類型 */
export function getDefaultBodyBlockType(mediaType: MediaType): BodyBlockType {
  switch (mediaType) {
    case 'novel':
      return 'paragraph';
    case 'stage':
      return 'stage-direction';
    case 'game':
      return 'paragraph';
    default:
      return 'paragraph';
  }
}

export function getStageCueKindLabel(kind: StageCueKind): string {
  return STAGE_CUE_KIND_OPTIONS.find((o) => o.value === kind)?.label ?? kind;
}
