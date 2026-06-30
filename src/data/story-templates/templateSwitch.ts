import type { Card, TheoryTemplate } from '../../types';
import { getTemplateById } from './registry';
import { beatForStage, defaultStageForBeat, type CanonicalBeat } from './beats';

/** 記住卡片在某模板下的結構定位（切換回來時還原） */
export function rememberStageAssignment(
  card: Card,
  templateId: string,
  stageId: string
): Record<string, string> {
  return {
    ...card.stageAssignments,
    [templateId]: stageId,
  };
}

/** 將 stageId 寫入卡片並更新記憶與 label */
export function applyStageToCard(
  card: Card,
  templateId: string,
  stageId: string,
  stageName?: string
): Card {
  if (card.type !== 'plot') return card;

  return {
    ...card,
    stageId,
    label: stageName ?? card.label,
    stageAssignments: rememberStageAssignment(card, templateId, stageId),
  };
}

function mapStageByPositionRatio(
  fromStageId: string,
  sourceTemplate: TheoryTemplate,
  targetTemplate: TheoryTemplate
): string {
  const fromStage = sourceTemplate.stages.find((s) => s.id === fromStageId);
  if (!fromStage || targetTemplate.stages.length === 0) {
    return targetTemplate.stages[0].id;
  }

  let best = targetTemplate.stages[0];
  let bestDiff = Math.abs(best.positionRatio - fromStage.positionRatio);

  for (const stage of targetTemplate.stages) {
    const diff = Math.abs(stage.positionRatio - fromStage.positionRatio);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = stage;
    }
  }

  return best.id;
}

/**
 * 解析卡片在目標模板應使用的 stageId：
 * 1. 若曾在此模板設定過 → 還原記憶
 * 2. 否則依語意節點對應
 * 3. 再不行依 positionRatio 就近匹配
 */
export function resolveStageForTemplate(
  card: Card,
  sourceTemplate: TheoryTemplate,
  targetTemplate: TheoryTemplate
): string {
  const validIds = new Set(targetTemplate.stages.map((s) => s.id));

  const remembered = card.stageAssignments?.[targetTemplate.id];
  if (remembered && validIds.has(remembered)) {
    return remembered;
  }

  const fromStageId = card.stageId;
  if (!fromStageId) {
    return targetTemplate.stages[0]?.id ?? '';
  }

  const beat: CanonicalBeat | undefined = beatForStage(fromStageId);
  if (beat) {
    const mapped = defaultStageForBeat(targetTemplate.id, beat, validIds);
    if (mapped) return mapped;
  }

  return mapStageByPositionRatio(fromStageId, sourceTemplate, targetTemplate);
}

/** 切換專案模板時，重映射所有情節卡並保存 outgoing 模板記憶 */
export function remapCardsOnTemplateChange(
  cards: Card[],
  fromTemplateId: string,
  toTemplateId: string,
  templates: TheoryTemplate[]
): Card[] {
  if (fromTemplateId === toTemplateId) return cards;

  const sourceTemplate = getTemplateById(templates, fromTemplateId);
  const targetTemplate = getTemplateById(templates, toTemplateId);

  return cards.map((card) => {
    if (card.type !== 'plot') return card;

    const assignments = {
      ...card.stageAssignments,
      ...(card.stageId ? { [fromTemplateId]: card.stageId } : {}),
    };

    const cardWithMemory = { ...card, stageAssignments: assignments };
    const newStageId = resolveStageForTemplate(cardWithMemory, sourceTemplate, targetTemplate);
    const stageName = targetTemplate.stages.find((s) => s.id === newStageId)?.name;

    return {
      ...cardWithMemory,
      stageId: newStageId,
      label: stageName ?? card.label,
    };
  });
}
