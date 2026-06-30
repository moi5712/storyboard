import type { BodyBlock } from '../../data/bodyBlocks';
import { getStageCueKindLabel } from '../../data/bodyBlocks';
import { formatDialogueSpeaker } from '../bodyBlocks';
import {
  formatFountainNote,
  formatFountainParagraph,
  formatFountainStageCue,
  formatFountainStageDirection,
  formatMentionText,
  formatOutlineLabeledBlock,
  formatOutlineStageCue,
  hasMentionText,
  type BodyExportFormat,
} from './shared';

function formatSceneHeading(block: Extract<BodyBlock, { type: 'scene-heading' }>): string {
  const parts = [block.intExt, block.location].filter((s) => s.trim());
  let line = parts.join(' ').trim();
  if (block.time.trim()) {
    line = line ? `${line} - ${block.time.trim()}` : block.time.trim();
  }
  return line.toUpperCase();
}

function appendBlock(lines: string[], content: string | null) {
  if (!content) return;
  lines.push(content, '');
}

export function serializeBlocksToStageFountain(blocks: BodyBlock[]): string {
  const lines: string[] = [];

  for (const block of blocks) {
    switch (block.type) {
      case 'scene-heading': {
        const heading = formatSceneHeading(block);
        if (heading) lines.push(heading, '');
        break;
      }
      case 'stage-direction':
        appendBlock(lines, formatFountainStageDirection(block.text));
        break;
      case 'stage-cue':
        appendBlock(lines, formatFountainStageCue(block.cueKind, block.text));
        break;
      case 'paragraph':
        appendBlock(lines, formatFountainParagraph(block.text));
        break;
      case 'dialogue': {
        const speaker = formatDialogueSpeaker(block, { uppercase: true });
        if (speaker) lines.push(speaker);
        if (block.parenthetical?.trim()) lines.push(`(${block.parenthetical.trim()})`);
        if (hasMentionText(block.line)) lines.push(formatMentionText(block.line));
        lines.push('');
        break;
      }
      case 'transition':
        if (block.text.trim()) lines.push('', block.text.trim().toUpperCase(), '');
        break;
      case 'game-choice': {
        const prompt = block.prompt.trim();
        const opts = block.options.map((o) => o.label.trim()).filter(Boolean);
        if (prompt) lines.push(formatFountainNote('選項', prompt));
        opts.forEach((label, i) => lines.push(`${i + 1}. ${label}`));
        if (prompt || opts.length) lines.push('');
        break;
      }
    }
  }

  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

function serializeBlocksToStageOutline(blocks: BodyBlock[]): string {
  const parts: string[] = [];

  for (const block of blocks) {
    switch (block.type) {
      case 'scene-heading': {
        const head = [block.intExt, block.location, block.time].filter((s) => s.trim()).join(' ');
        if (head.trim()) parts.push(`**${head.trim()}**`);
        break;
      }
      case 'stage-direction': {
        const body = formatOutlineLabeledBlock('stage-direction', block.text);
        if (body) parts.push(body);
        break;
      }
      case 'stage-cue':
        parts.push(formatOutlineStageCue(block.cueKind, block.text));
        break;
      case 'paragraph': {
        const body = formatMentionText(block.text);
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
      case 'game-choice': {
        if (block.prompt.trim()) parts.push(`**${block.prompt.trim()}**`);
        const opts = block.options.filter((o) => o.label.trim());
        if (opts.length) parts.push(opts.map((o, i) => `${i + 1}. ${o.label.trim()}`).join('\n'));
        break;
      }
    }
  }

  return parts.join('\n\n');
}

export function serializeBlocksToStage(
  blocks: BodyBlock[],
  format: BodyExportFormat = 'fountain'
): string {
  return format === 'outline'
    ? serializeBlocksToStageOutline(blocks)
    : serializeBlocksToStageFountain(blocks);
}
