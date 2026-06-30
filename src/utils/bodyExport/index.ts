import type { BodyBlock } from '../../data/bodyBlocks';
import type { Card, Character, MediaType, WorldTerm } from '../../types';
import { previewBodyText, normalizeBodyBlock } from '../bodyBlocks';
import { serializeBlocksToFountain, serializeBlocksToScreenplayOutline } from './fountain';
import { serializeBlocksToGame } from './game';
import { serializeBlocksToProse } from './prose';
import { serializeBlocksToStage } from './stage';
import type { BodyExportFormat } from './shared';

export {
  serializeBlocksToFountain,
  serializeBlocksToScreenplayOutline,
  serializeBlocksToGame,
  serializeBlocksToProse,
  serializeBlocksToStage,
};

function serializeBlocks(
  blocks: BodyBlock[],
  mediaType: MediaType,
  format: BodyExportFormat
): string {
  if (format === 'outline') {
    switch (mediaType) {
      case 'novel':
        return serializeBlocksToProse(blocks);
      case 'stage':
        return serializeBlocksToStage(blocks, 'outline');
      case 'game':
        return serializeBlocksToGame(blocks, 'outline');
      default:
        return serializeBlocksToScreenplayOutline(blocks);
    }
  }

  switch (mediaType) {
    case 'stage':
      return serializeBlocksToStage(blocks, 'fountain');
    case 'game':
      return serializeBlocksToGame(blocks, 'fountain');
    default:
      return serializeBlocksToFountain(blocks);
  }
}

export function getExportFormatHint(
  mediaType: MediaType,
  format: BodyExportFormat
): string {
  if (format === 'outline') {
    return 'Markdown 大綱：以標籤區分區塊類型，方便閱讀與修訂，非正式投稿格式。';
  }
  switch (mediaType) {
    case 'movie':
    case 'tv':
      return '標準 Fountain：場景標頭、動作、對白、轉場。其他區塊類型以 [[備註]] 保留語意。';
    case 'stage':
      return 'Fountain 相容草稿：舞台指示為斜體動作（*…*），音效／燈光為置中文字（>…<）。非 Samuel French 等正式舞台稿。';
    case 'game':
      return 'Fountain 相容草稿：段落為一般動作行；選項以 [[備註]] 與編號動作列呈現。';
    case 'novel':
      return '小說建議使用 Markdown 匯出；Fountain 模式僅輸出純段落。';
    default:
      return '';
  }
}

function buildSceneMetaComment(
  scene: Card,
  characters: Character[],
  worldTerms: WorldTerm[]
): string | null {
  const charNames = (scene.characterTags ?? [])
    .map((id) => characters.find((c) => c.id === id)?.name)
    .filter(Boolean);
  const termNames = (scene.worldTags ?? [])
    .map((id) => worldTerms.find((t) => t.id === id)?.name)
    .filter(Boolean);

  const parts: string[] = [];
  if (charNames.length) parts.push(`角色: ${charNames.join(', ')}`);
  if (termNames.length) parts.push(`設定: ${termNames.join(', ')}`);
  if (scene.durationMinutes) parts.push(`時長: ${scene.durationMinutes}分鐘`);

  if (parts.length === 0) return null;
  return `/* ${parts.join(' | ')} */`;
}

/** 單場景正文：優先 body，fallback 大綱 content */
export function serializeSceneBody(
  scene: Card,
  mediaType: MediaType,
  format: BodyExportFormat
): string {
  if (scene.body?.blocks.length) {
    const blocks = scene.body.blocks.map(normalizeBodyBlock);
    return serializeBlocks(blocks, mediaType, format);
  }
  return scene.content?.trim() ?? '';
}

/** 卡片預覽文字：大綱優先，否則正文摘要 */
export function getCardPreviewText(card: Card, maxLen = 120): string {
  if (card.content?.trim()) return card.content.trim();
  return previewBodyText(card.body, maxLen);
}

export interface SceneExportOptions {
  scene: Card;
  index: number;
  mediaType: MediaType;
  format: BodyExportFormat;
  characters: Character[];
  worldTerms: WorldTerm[];
}

export function serializeSceneSection({
  scene,
  index,
  mediaType,
  format,
  characters,
  worldTerms,
}: SceneExportOptions): string {
  const body = serializeSceneBody(scene, mediaType, format);
  const meta = buildSceneMetaComment(scene, characters, worldTerms);

  if (format === 'fountain') {
    let section = `.INT. 場次 ${index + 1}: ${scene.title.toUpperCase()}\n\n`;
    if (meta) section += `${meta}\n\n`;
    if (body) section += `${body}\n\n`;
    return section;
  }

  let section = `### 場次 ${index + 1}: ${scene.title}\n\n`;
  if (meta) section += `> ${meta.replace(/^\/\*|\*\/$/g, '').trim()}\n\n`;
  if (body) section += `${body}\n\n`;
  return section;
}
