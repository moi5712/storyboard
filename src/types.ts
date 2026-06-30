export type MediaType = 'movie' | 'tv' | 'novel' | 'stage' | 'game';

export interface TemplateStage {
  id: string;
  /** 中文名稱（選單、欄位標題） */
  name: string;
  /** 英文名稱（資料保存，選單不顯示） */
  nameEn?: string;
  description: string;
  color: string; // Tailwind color class or hex, e.g., 'rose', 'sky'
  positionRatio: number; // Suggested percentage in the timeline, e.g., 25 for 25%
}

export interface TheoryTemplate {
  id: string;
  name: string;
  description: string;
  stages: TemplateStage[];
}

export type CardType = 'idea' | 'plot';

import type { CardBody } from './data/bodyBlocks';
export type { CardBody, BodyBlock, BodyBlockType, GameChoiceOption, StageCueKind } from './data/bodyBlocks';

/** 情節引導欄位，幫助作者結構化拆解一個場景 */
export interface PlotGuide {
  cause?: string;    // 起因
  process?: string;  // 經過
  result?: string;   // 結果
  impact?: string;   // 影響
  climax?: string;   // 高潮
}

/** 劇情卡之間的敘事連結（非故事板 Relationship） */
export interface PlotCardLink {
  id: string;
  targetCardId: string;
  tags: string[];
  note?: string;
}

export interface Card {
  id: string;
  title: string;
  content: string; // 大綱 / 規劃摘要
  /** 結構化正文（plot 卡） */
  body?: CardBody;
  /** 劇情創作引導（plot 卡） */
  plotGuide?: PlotGuide;
  type: CardType;
  color: string; // BG theme of the card
  label?: string; // Optional subtitle/category
  
  // Whiteboard positions
  x: number;
  y: number;
  width?: number;
  height?: number;

  // Plot details
  stageId?: string; // Links to is TemplateStage ID (e.g. Act 1, Catalyst)
  /** 各編劇模板下記住的 stageId，切換模板時可還原 */
  stageAssignments?: Record<string, string>;
  characterTags: string[]; // Linked character IDs
  worldTags: string[]; // Linked WorldTerm IDs

  // Hierarchical position (for Plot Editor)
  parentId?: string | null; // For sub-items, e.g., Scene inside an Act/Episode
  order: number; // Sorting weight in hierarchical list
  durationMinutes?: number; // Estimated duration for cinematic timeline

  /** 衝突等級 1–5（plot 卡） */
  conflictLevel?: number;
  /** 重要等級 1–5（plot 卡） */
  importanceLevel?: number;
  /** 連結至其他情節卡（legacy；多劇本時以 overlay 為準） */
  plotLinks?: PlotCardLink[];
}

export interface Relationship {
  id: string;
  fromId: string;
  toId: string;
  label?: string;
  color?: string;
}

export type CharacterType = 'oc' | 'theory';

import type { CharacterRole } from './data/characterRoles';
import type { WorldCategory } from './data/worldCategories';

export type { CharacterRole, WorldCategory };

export interface CharacterRelation {
  id: string;
  targetId: string;
  relation: string;
  reverseRelation: string;
  description?: string;
}

/** 編劇核心 / 細節設定的可自訂欄位 */
export interface CharacterProfileField {
  id: string;
  label: string;
  value: string;
}

export interface Character {
  id: string;
  name: string;
  aliases?: string[];
  avatarColor: string;
  /** 角色頭像（base64 data URL） */
  avatarImage?: string;
  type: CharacterType;
  role?: CharacterRole | string;
  tags: string[];
  description: string;
  dialogueStyle?: string;
  relations?: CharacterRelation[];
  /** 編劇核心或細節設定的動態欄位（優先於下方 legacy 欄位） */
  profileFields?: CharacterProfileField[];

  // OC (Original Character) Mode attributes — legacy，由 profileFields 同步
  appearance?: string; // 外觀/特徵/萌點
  hobbies?: string; // 興趣/喜惡
  themeColor?: string; // 印象色

  // Screenplay Theory Mode attributes
  desire?: string; // 核心慾望
  fear?: string; // 核心恐懼
  flaw?: string; // 內在缺點
  arcStart?: string; // 弧線起點
  arcEnd?: string; // 弧線終點
}

export interface WorldTerm {
  id: string;
  name: string;
  category: WorldCategory;
  folder?: string; // Grouping category
  content: string; // Detail description
  linkedCharacterIds?: string[];
  linkedTermIds?: string[];
}

export type WhiteboardItemType = 'character-ref' | 'world-ref' | 'image';

export interface WhiteboardItem {
  id: string;
  type: WhiteboardItemType;
  x: number;
  y: number;
  /** 角色/世界觀卡片使用固定寬度；圖片卡片可由使用者調整 */
  width?: number;
  height?: number;
  /** character-ref 專用 */
  characterId?: string;
  /** world-ref 專用 */
  worldTermId?: string;
  /** image 專用 — base64 data URL（上傳後壓縮） */
  imageData?: string;
  imageAlt?: string;
  /** image 專用 — 寬高比（width / height），縮放時維持比例 */
  aspectRatio?: number;
}

/** 單張情節卡在某劇本下的專屬狀態（結構、正文多版本） */
export interface CardScriptOverlay {
  /** 此劇本是否使用這張卡 */
  included: boolean;
  stageId?: string;
  stageAssignments?: Record<string, string>;
  order: number;
  parentId?: string | null;
  durationMinutes?: number;
  conflictLevel?: number;
  importanceLevel?: number;
  body?: CardBody;
  plotGuide?: PlotGuide;
  /** 連結至其他情節卡的敘事關係 */
  plotLinks?: PlotCardLink[];
}

/** 專案內的一個劇本版本 */
export interface Script {
  id: string;
  name: string;
  mediaType: MediaType;
  templateId: string;
  /** 時間軸總長（單位依媒體類型：分鐘、章節等） */
  timelineTotal?: number;
  cardOverlays: Record<string, CardScriptOverlay>;
}

export interface StoryProject {
  id: string;
  title: string;
  description: string;
  tags?: string[];
  customCharacterRoles?: string[];
  customWorldCategories?: string[];
  mediaType: MediaType;
  templateId: string; // Active theory template ID
  createdAt: string;
  /** Workspace UI 主題色（選色器）；無封面圖時亦作首頁封面底色 */
  themeColor?: string;
  /** 首頁封面圖 base64 data URL（實際存於獨立 localStorage key） */
  coverImage?: string;
  /** 最後編輯時間 ISO */
  updatedAt?: string;
}
