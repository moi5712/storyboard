import type { Character } from '../types';
import {
  type BodyBlock,
  type BodyBlockType,
  type CardBody,
  getDefaultBodyBlockType,
} from '../data/bodyBlocks';
import type { MediaType } from '../types';

let blockIdCounter = 0;

type StoredBodyBlock = BodyBlock | { id: string; type: string; text?: string; [key: string]: unknown };

/** 舊版 action / game-beat 統一為 paragraph */
export function normalizeBodyBlock(block: StoredBodyBlock): BodyBlock {
  if (block.type === 'action' || block.type === 'game-beat') {
    return { id: block.id, type: 'paragraph', text: typeof block.text === 'string' ? block.text : '' };
  }
  return block as BodyBlock;
}

/**
 * Fountain 需以 @ 強制辨識為角色（中文等非羅馬字、或含小寫拉丁字）
 * @see https://fountain.io/syntax/#character
 */
export function needsFountainCharacterAtPrefix(name: string): boolean {
  if (/[^\x00-\x7F]/.test(name)) return true;
  if (/[a-z]/.test(name)) return true;
  return false;
}

/** 對白發言者顯示名（含括號標註） */
export function formatDialogueSpeaker(
  block: Extract<BodyBlock, { type: 'dialogue' }>,
  options?: { uppercase?: boolean }
): string {
  const name = block.characterName.trim();
  if (!name) return '';
  const suffix = block.characterSuffix?.trim();
  const line = suffix ? `${name} (${suffix})` : name;
  if (!options?.uppercase) return line;
  if (needsFountainCharacterAtPrefix(name)) return `@${line}`;
  return line.toUpperCase();
}

export function createBlockId(): string {
  blockIdCounter += 1;
  return `blk-${Date.now()}-${blockIdCounter}`;
}

export function createBodyBlock(
  type: BodyBlockType,
  characters: Character[],
  linkedCharacterIds: string[]
): BodyBlock {
  const id = createBlockId();
  const linked = linkedCharacterIds
    .map((cid) => characters.find((c) => c.id === cid))
    .filter((c): c is Character => c != null);
  const defaultChar = linked[0] ?? characters[0];

  switch (type) {
    case 'scene-heading':
      return { id, type, intExt: 'INT.', location: '', time: '' };
    case 'paragraph':
    case 'stage-direction':
      return { id, type, text: '' };
    case 'dialogue':
      return {
        id,
        type,
        characterId: defaultChar?.id,
        characterName: defaultChar?.name ?? '',
        characterSuffix: '',
        parenthetical: '',
        line: '',
      };
    case 'transition':
      return { id, type, text: 'CUT TO:' };
    case 'stage-cue':
      return { id, type, cueKind: 'sound', text: '' };
    case 'game-choice':
      return {
        id,
        type,
        prompt: '',
        options: [{ id: createBlockId(), label: '' }],
      };
    default:
      return { id, type: 'paragraph', text: '' };
  }
}

export function normalizeCardBody(body: CardBody | undefined, _mediaType: MediaType): CardBody {
  if (body?.version === 1 && Array.isArray(body.blocks)) {
    return { version: 1, blocks: body.blocks.map(normalizeBodyBlock) };
  }
  return { version: 1, blocks: [] };
}

export function ensureBodyHasBlock(body: CardBody, mediaType: MediaType): CardBody {
  const normalized = normalizeCardBody(body, mediaType);
  if (normalized.blocks.length > 0) return normalized;
  return {
    version: 1,
    blocks: [createBodyBlock(getDefaultBodyBlockType(mediaType), [], [])],
  };
}

function previewTextBlock(text: string, parts: string[], maxLen: number) {
  if (text.trim()) parts.push(text.trim());
  return parts.join(' · ').length >= maxLen;
}

/** 卡片預覽用：取正文前幾行純文字 */
export function previewBodyText(body: CardBody | undefined, maxLen = 120): string {
  if (!body?.blocks.length) return '';
  const parts: string[] = [];
  for (const block of body.blocks) {
    switch (block.type) {
      case 'paragraph':
      case 'stage-direction':
        if (previewTextBlock(block.text, parts, maxLen)) break;
        continue;
      case 'scene-heading': {
        const head = [block.intExt, block.location, block.time].filter(Boolean).join(' ');
        if (head.trim()) parts.push(head.trim());
        break;
      }
      case 'dialogue':
        if (block.line.trim()) {
          const speaker = formatDialogueSpeaker(block);
          parts.push(speaker ? `${speaker}：${block.line.trim()}` : block.line.trim());
        }
        break;
      case 'transition':
        if (block.text.trim()) parts.push(block.text.trim());
        break;
      case 'stage-cue':
        if (block.text.trim()) parts.push(`[${block.cueKind}] ${block.text.trim()}`);
        break;
      case 'game-choice':
        if (block.prompt.trim()) parts.push(block.prompt.trim());
        else if (block.options[0]?.label.trim()) parts.push(block.options[0].label.trim());
        break;
    }
    if (parts.join(' · ').length >= maxLen) break;
  }
  const text = parts.join(' · ');
  return text.length > maxLen ? `${text.slice(0, maxLen)}…` : text;
}

/**
 * 估算正文時長（好萊塢原則：對白 200字/分、敘事 400字/分）
 * 回傳值為整數分鐘，最少 1 分鐘
 */
export function estimateBodyDuration(blocks: BodyBlock[]): number {
  let seconds = 0;
  for (const block of blocks) {
    switch (block.type) {
      case 'scene-heading':
        seconds += 5;
        break;
      case 'dialogue':
        seconds += Math.max(2, (block.line?.length ?? 0) / (200 / 60));
        break;
      case 'paragraph':
      case 'stage-direction':
        seconds += Math.max(1, (block.text?.length ?? 0) / (400 / 60));
        break;
      case 'transition':
        seconds += 3;
        break;
      default:
        break;
    }
  }
  return Math.max(1, Math.round(seconds / 60));
}

/** Enter 新增下一區塊時的預設類型 */
export function getNextBlockType(block: BodyBlock): BodyBlockType {
  switch (block.type) {
    case 'dialogue':
      return 'dialogue';
    case 'paragraph':
      return 'paragraph';
    case 'stage-direction':
      return 'stage-direction';
    case 'stage-cue':
      return 'stage-cue';
    case 'game-choice':
      return 'game-choice';
    default:
      return 'paragraph';
  }
}
