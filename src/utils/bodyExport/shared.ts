import type { BodyBlock, BodyBlockType } from '../../data/bodyBlocks';
import { getStageCueKindLabel } from '../../data/bodyBlocks';
import { stripMentionMarkers } from '../bodyMention';

export type BodyExportFormat = 'fountain' | 'outline';

export function formatMentionText(text: string | undefined): string {
  if (!text) return '';
  return stripMentionMarkers(text.trim());
}

export function hasMentionText(text: string | undefined): boolean {
  return formatMentionText(text).length > 0;
}

/** Fountain 備註（[[…]]，多數軟體不印出，適合元資料） */
export function formatFountainNote(label: string, text?: string): string {
  const body = formatMentionText(text);
  return body ? `[[${label}: ${body}]]` : `[[${label}]]`;
}

/** Fountain 置中文字（>…<） */
export function formatFountainCentered(text: string): string | null {
  const body = formatMentionText(text);
  if (!body) return null;
  return `>${body}<`;
}

/** Fountain 動作內斜體強調（*…*） */
export function formatFountainItalicAction(text: string): string | null {
  const body = formatMentionText(text);
  if (!body) return null;
  return `*${body}*`;
}

// —— Markdown / 大綱匯出 ——

export function formatOutlineStageCue(
  cueKind: Extract<BodyBlock, { type: 'stage-cue' }>['cueKind'],
  text: string
): string {
  const label = getStageCueKindLabel(cueKind);
  const body = formatMentionText(text);
  return body ? `*${label}：${body}*` : `*${label}*`;
}

export function formatOutlineLabeledBlock(type: BodyBlockType, text: string): string | null {
  const body = formatMentionText(text);
  if (!body) return null;

  if (type === 'stage-direction') return `*[舞台指示]* ${body}`;
  return body;
}

// —— Fountain 匯出（依媒體語意） ——

export function formatFountainStageCue(
  cueKind: Extract<BodyBlock, { type: 'stage-cue' }>['cueKind'],
  text: string
): string {
  const label = getStageCueKindLabel(cueKind);
  const body = formatMentionText(text);
  const line = body ? `${label}：${body}` : label;
  return formatFountainCentered(line) ?? `>${label}<`;
}

export function formatFountainStageDirection(text: string): string | null {
  return formatFountainItalicAction(text);
}

export function formatFountainParagraph(text: string): string | null {
  return formatMentionText(text) || null;
}
