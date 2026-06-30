import type { BodyBlock } from '../../data/bodyBlocks';
import { formatDialogueSpeaker } from '../bodyBlocks';
import {
  formatMentionText,
  formatOutlineLabeledBlock,
  formatOutlineStageCue,
} from './shared';

/** 小說 Markdown 匯出 */
export function serializeBlocksToProse(blocks: BodyBlock[]): string {
  const parts: string[] = [];

  for (const block of blocks) {
    switch (block.type) {
      case 'scene-heading': {
        const head = [block.intExt, block.location, block.time].filter((s) => s.trim()).join(' ');
        if (head.trim()) parts.push(`**${head.trim()}**`);
        break;
      }
      case 'paragraph': {
        const body = formatMentionText(block.text);
        if (body) parts.push(body);
        break;
      }
      case 'stage-direction': {
        const body = formatOutlineLabeledBlock('stage-direction', block.text);
        if (body) parts.push(body);
        break;
      }
      case 'dialogue': {
        const speaker = formatDialogueSpeaker(block);
        const line = formatMentionText(block.line);
        if (!line) break;
        if (speaker) {
          parts.push(
            `「${line}」${block.parenthetical?.trim() ? `（${block.parenthetical.trim()}）` : ''}——${speaker}`
          );
        } else {
          parts.push(`「${line}」`);
        }
        break;
      }
      case 'transition':
        if (block.text.trim()) parts.push(`*${block.text.trim()}*`);
        break;
      case 'stage-cue':
        parts.push(formatOutlineStageCue(block.cueKind, block.text));
        break;
      case 'game-choice':
        if (block.prompt.trim()) parts.push(`**${block.prompt.trim()}**`);
        break;
    }
  }

  return parts.join('\n\n');
}
