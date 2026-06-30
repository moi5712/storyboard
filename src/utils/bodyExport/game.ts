import type { BodyBlock } from '../../data/bodyBlocks';
import { getStageCueKindLabel } from '../../data/bodyBlocks';
import { formatDialogueSpeaker } from '../bodyBlocks';
import {
  formatFountainNote,
  formatFountainParagraph,
  formatMentionText,
  formatOutlineLabeledBlock,
  formatOutlineStageCue,
  type BodyExportFormat,
} from './shared';

export function serializeBlocksToGameFountain(blocks: BodyBlock[]): string {
  const lines: string[] = [];

  for (const block of blocks) {
    switch (block.type) {
      case 'paragraph':
        if (formatFountainParagraph(block.text)) {
          lines.push(formatFountainParagraph(block.text)!, '');
        }
        break;
      case 'dialogue': {
        const speaker = formatDialogueSpeaker(block, { uppercase: true });
        if (speaker) lines.push(speaker);
        if (block.parenthetical?.trim()) lines.push(`(${block.parenthetical.trim()})`);
        if (formatMentionText(block.line)) lines.push(formatMentionText(block.line));
        lines.push('');
        break;
      }
      case 'game-choice': {
        const prompt = block.prompt.trim();
        const opts = block.options.map((o) => o.label.trim()).filter(Boolean);
        if (prompt) lines.push(formatFountainNote('選項', prompt));
        opts.forEach((label, i) => lines.push(`${i + 1}. ${label}`));
        if (prompt || opts.length) lines.push('');
        break;
      }
      case 'scene-heading': {
        const head = [block.intExt, block.location, block.time].filter((s) => s.trim()).join(' ');
        if (head.trim()) lines.push(head.trim().toUpperCase(), '');
        break;
      }
      case 'stage-direction':
        if (formatFountainParagraph(block.text)) {
          lines.push(formatFountainParagraph(block.text)!, '');
        }
        break;
      case 'stage-cue':
        lines.push(formatFountainNote(getStageCueKindLabel(block.cueKind), block.text), '');
        break;
      case 'transition':
        if (block.text.trim()) lines.push('', block.text.trim().toUpperCase(), '');
        break;
    }
  }

  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

function serializeBlocksToGameOutline(blocks: BodyBlock[]): string {
  const parts: string[] = [];

  for (const block of blocks) {
    switch (block.type) {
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
            `**${speaker}**${block.parenthetical?.trim() ? ` _(${block.parenthetical.trim()})_` : ''}\n> ${line}`
          );
        } else {
          parts.push(`> ${line}`);
        }
        break;
      }
      case 'game-choice': {
        if (block.prompt.trim()) parts.push(`**${block.prompt.trim()}**`);
        const opts = block.options.filter((o) => o.label.trim());
        if (opts.length) parts.push(opts.map((o, i) => `${i + 1}. ${o.label.trim()}`).join('\n'));
        break;
      }
      case 'scene-heading': {
        const head = [block.intExt, block.location, block.time].filter((s) => s.trim()).join(' ');
        if (head.trim()) parts.push(`### ${head.trim()}`);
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
      case 'transition':
        if (block.text.trim()) parts.push(`*${block.text.trim()}*`);
        break;
    }
  }

  return parts.join('\n\n');
}

export function serializeBlocksToGame(
  blocks: BodyBlock[],
  format: BodyExportFormat = 'outline'
): string {
  return format === 'outline'
    ? serializeBlocksToGameOutline(blocks)
    : serializeBlocksToGameFountain(blocks);
}
