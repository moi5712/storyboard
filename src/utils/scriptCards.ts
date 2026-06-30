import type { Card, CardScriptOverlay, PlotCardLink, Script, StoryProject, TheoryTemplate } from '../types';
import type { CardBody } from '../data/bodyBlocks';
import { applyStageToCard } from '../data/templates';
import { resolveStageForTemplate } from '../data/story-templates/templateSwitch';
import { getTemplateById } from '../data/story-templates/registry';

export const DEFAULT_TIMELINE_TOTAL = 120;

export function cardToOverlay(card: Card): CardScriptOverlay {
  return {
    included: true,
    stageId: card.stageId,
    stageAssignments: card.stageAssignments,
    order: card.order,
    parentId: card.parentId,
    durationMinutes: card.durationMinutes,
    conflictLevel: card.conflictLevel,
    importanceLevel: card.importanceLevel,
    body: card.body,
    plotGuide: card.plotGuide,
    plotLinks: card.plotLinks,
  };
}

/** 合併 global Card 與劇本 overlay，供 PlotEditor / 匯出 / Modal 使用 */
export function getEffectivePlotCard(card: Card, overlay: CardScriptOverlay): Card {
  const merged: Card = {
    ...card,
    stageId: overlay.stageId ?? card.stageId,
    stageAssignments: overlay.stageAssignments ?? card.stageAssignments,
    order: overlay.order,
    parentId: overlay.parentId ?? card.parentId,
    durationMinutes: overlay.durationMinutes ?? card.durationMinutes,
    conflictLevel: overlay.conflictLevel ?? card.conflictLevel,
    importanceLevel: overlay.importanceLevel ?? card.importanceLevel,
    body: overlay.body ?? card.body,
    plotGuide: overlay.plotGuide ?? card.plotGuide,
    plotLinks: overlay.plotLinks ?? card.plotLinks,
  };
  return merged;
}

export function getPlotCardsForScript(cards: Card[], script: Script): Card[] {
  return cards
    .filter((c) => c.type === 'plot' && script.cardOverlays[c.id]?.included)
    .map((c) => getEffectivePlotCard(c, script.cardOverlays[c.id]!))
    .sort((a, b) => a.order - b.order);
}

export function createBlankScript(
  name: string,
  defaults?: { mediaType?: Script['mediaType']; templateId?: string; timelineTotal?: number }
): Script {
  return {
    id: `script-${Date.now()}`,
    name,
    mediaType: defaults?.mediaType ?? 'movie',
    templateId: defaults?.templateId ?? 'three-act',
    timelineTotal: defaults?.timelineTotal ?? DEFAULT_TIMELINE_TOTAL,
    cardOverlays: {},
  };
}

export function duplicateScript(source: Script, newName: string): Script {
  return {
    id: `script-${Date.now()}`,
    name: newName,
    mediaType: source.mediaType,
    templateId: source.templateId,
    timelineTotal: source.timelineTotal ?? DEFAULT_TIMELINE_TOTAL,
    cardOverlays: JSON.parse(JSON.stringify(source.cardOverlays)) as Record<string, CardScriptOverlay>,
  };
}

export function migrateProjectToScripts(
  cards: Card[],
  project: StoryProject
): { scripts: Script[]; activeScriptId: string } {
  const scriptId = `script-${Date.now()}`;
  const cardOverlays: Record<string, CardScriptOverlay> = {};

  for (const card of cards) {
    if (card.type !== 'plot') continue;
    cardOverlays[card.id] = cardToOverlay(card);
  }

  return {
    scripts: [
      {
        id: scriptId,
        name: '預設劇本',
        mediaType: project.mediaType,
        templateId: project.templateId,
        timelineTotal: DEFAULT_TIMELINE_TOTAL,
        cardOverlays,
      },
    ],
    activeScriptId: scriptId,
  };
}

export function overlayFieldsFromEffectiveCard(
  card: Card,
  templateId: string,
  stageName?: string
): CardScriptOverlay {
  const withStage =
    card.stageId != null
      ? applyStageToCard(card, templateId, card.stageId, stageName)
      : card;

  return {
    included: true,
    stageId: withStage.stageId,
    stageAssignments: withStage.stageAssignments,
    order: withStage.order,
    parentId: withStage.parentId,
    durationMinutes: withStage.durationMinutes,
    conflictLevel: withStage.conflictLevel,
    importanceLevel: withStage.importanceLevel,
    plotGuide: withStage.plotGuide,
    plotLinks: withStage.plotLinks,
  };
}

function reorderOverlays(
  script: Script,
  cards: Card[],
  stages: TheoryTemplate['stages'],
  draggedId: string,
  targetStageId: string,
  targetIndex: number,
  templateId: string
): Script {
  const effectiveCards = getPlotCardsForScript(cards, script);
  const dragged = effectiveCards.find((c) => c.id === draggedId);
  if (!dragged) return script;

  const listsByStage = stages.map((stage) => {
    const ids = effectiveCards
      .filter((c) => c.stageId === stage.id && c.id !== draggedId)
      .sort((a, b) => a.order - b.order)
      .map((c) => c.id);

    if (stage.id === targetStageId) {
      const idx = Math.max(0, Math.min(targetIndex, ids.length));
      ids.splice(idx, 0, draggedId);
    }

    return { stageId: stage.id, ids };
  });

  let order = 0;
  const nextOverlays = { ...script.cardOverlays };

  for (const { stageId, ids } of listsByStage) {
    const stageName = stages.find((s) => s.id === stageId)?.name;
    for (const id of ids) {
      const base = cards.find((c) => c.id === id);
      if (!base) continue;
      const prev = nextOverlays[id] ?? { included: true, order: 0 };
      const patch: CardScriptOverlay = {
        ...prev,
        included: true,
        order: order++,
        ...(id === draggedId
          ? {
              stageId: targetStageId,
              stageAssignments: {
                ...prev.stageAssignments,
                [templateId]: targetStageId,
              },
            }
          : {}),
      };
      if (id === draggedId && stageName) {
        // label stays on global card; stage name applied via applyStageToCard when saving modal
      }
      nextOverlays[id] = patch;
    }
  }

  return { ...script, cardOverlays: nextOverlays };
}

export function reorderScriptPlotCards(
  script: Script,
  cards: Card[],
  stages: TheoryTemplate['stages'],
  draggedId: string,
  targetStageId: string,
  targetIndex: number
): Script {
  return reorderOverlays(script, cards, stages, draggedId, targetStageId, targetIndex, script.templateId);
}

/** 切換劇本模板時重映射 overlay 中的 stageId */
export function remapScriptOverlaysOnTemplateChange(
  script: Script,
  cards: Card[],
  fromTemplateId: string,
  toTemplateId: string,
  templates: TheoryTemplate[]
): Script {
  if (fromTemplateId === toTemplateId) return script;

  const sourceTemplate = getTemplateById(templates, fromTemplateId);
  const targetTemplate = getTemplateById(templates, toTemplateId);
  const nextOverlays = { ...script.cardOverlays };

  for (const [cardId, overlay] of Object.entries(script.cardOverlays)) {
    if (!overlay.included) continue;
    const base = cards.find((c) => c.id === cardId);
    if (!base || base.type !== 'plot') continue;

    const pseudoCard: Card = {
      ...base,
      stageId: overlay.stageId,
      stageAssignments: overlay.stageAssignments,
    };

    const assignments = {
      ...overlay.stageAssignments,
      ...(overlay.stageId ? { [fromTemplateId]: overlay.stageId } : {}),
    };

    const cardWithMemory = { ...pseudoCard, stageAssignments: assignments };
    const newStageId = resolveStageForTemplate(cardWithMemory, sourceTemplate, targetTemplate);

    nextOverlays[cardId] = {
      ...overlay,
      stageId: newStageId,
      stageAssignments: assignments,
    };
  }

  return { ...script, templateId: toTemplateId, cardOverlays: nextOverlays };
}

export function removeCardFromAllScripts(scripts: Script[], cardId: string): Script[] {
  return scripts.map((script) => {
    const next = { ...script.cardOverlays };
    delete next[cardId];

    for (const [overlayCardId, overlay] of Object.entries(next)) {
      if (!overlay.plotLinks?.length) continue;
      const filtered = overlay.plotLinks.filter((link) => link.targetCardId !== cardId);
      if (filtered.length === overlay.plotLinks.length) continue;
      next[overlayCardId] = {
        ...overlay,
        plotLinks: filtered.length > 0 ? filtered : undefined,
      };
    }

    return { ...script, cardOverlays: next };
  });
}

/** 專案中仍存在的情節卡 id（不含自身）；未刪除的卡即使不在時間軸也視為有效目標 */
export function getPlotLinkTargetIds(cards: Card[], excludeCardId?: string): Set<string> {
  return new Set(
    cards
      .filter((c) => c.type === 'plot' && c.id !== excludeCardId)
      .map((c) => c.id)
  );
}

export function sanitizePlotLinks(
  links: PlotCardLink[] | undefined,
  validTargetIds: Set<string>
): PlotCardLink[] | undefined {
  if (!links?.length) return undefined;
  const filtered = links.filter((link) => validTargetIds.has(link.targetCardId));
  return filtered.length > 0 ? filtered : undefined;
}

export function mergePlotLinksIntoOverlay(
  overlay: CardScriptOverlay,
  plotLinks: PlotCardLink[] | undefined
): CardScriptOverlay {
  const next = { ...overlay };
  if (plotLinks?.length) {
    next.plotLinks = plotLinks;
  } else {
    delete next.plotLinks;
  }
  return next;
}

export function applyPlotLinksToCard(card: Card, plotLinks: PlotCardLink[] | undefined): Card {
  if (card.type !== 'plot') return card;
  if (!plotLinks?.length) {
    const { plotLinks: _, ...rest } = card;
    return rest;
  }
  return { ...card, plotLinks };
}

export function updateScriptCardBody(
  script: Script,
  cardId: string,
  card: Card,
  body: CardBody | undefined
): Script {
  const existing = script.cardOverlays[cardId] ?? {
    included: true,
    order: card.order ?? 0,
  };
  return {
    ...script,
    cardOverlays: {
      ...script.cardOverlays,
      [cardId]: {
        ...existing,
        body,
      },
    },
  };
}

export function resolvePlotLinkTargets(
  links: PlotCardLink[] | undefined,
  cards: Card[]
): Array<{ link: PlotCardLink; target: Card }> {
  if (!links?.length) return [];
  const byId = new Map(cards.map((c) => [c.id, c]));
  const resolved: Array<{ link: PlotCardLink; target: Card }> = [];
  for (const link of links) {
    const target = byId.get(link.targetCardId);
    if (target) resolved.push({ link, target });
  }
  return resolved;
}

/** 移除指向已刪除情節卡的連結 */
export function sanitizeScriptPlotLinks(script: Script, cards: Card[]): Script {
  let changed = false;
  const nextOverlays = { ...script.cardOverlays };

  for (const [cardId, overlay] of Object.entries(nextOverlays)) {
    if (!overlay.plotLinks?.length) continue;
    const validIds = getPlotLinkTargetIds(cards, cardId);
    const sanitized = sanitizePlotLinks(overlay.plotLinks, validIds);
    const same =
      sanitized?.length === overlay.plotLinks.length &&
      sanitized?.every((link, i) => link.id === overlay.plotLinks![i]?.id);
    if (same) continue;
    changed = true;
    nextOverlays[cardId] = mergePlotLinksIntoOverlay(overlay, sanitized);
  }

  return changed ? { ...script, cardOverlays: nextOverlays } : script;
}

export function sanitizeAllScriptsPlotLinks(scripts: Script[], cards: Card[]): Script[] {
  let anyChanged = false;
  const next = scripts.map((script) => {
    const sanitized = sanitizeScriptPlotLinks(script, cards);
    if (sanitized !== script) anyChanged = true;
    return sanitized;
  });
  return anyChanged ? next : scripts;
}

/** 尚未加入目前劇本時間軸的情節卡（例如故事板上的卡） */
export function getPlotCardsAvailableForScript(cards: Card[], script: Script): Card[] {
  return cards
    .filter((c) => c.type === 'plot' && !script.cardOverlays[c.id]?.included)
    .sort((a, b) => a.title.localeCompare(b.title, 'zh-Hant'));
}

/** 將已有情節卡加入指定階段 */
export function assignPlotCardToStage(
  script: Script,
  cards: Card[],
  stages: TheoryTemplate['stages'],
  cardId: string,
  stageId: string
): { script: Script; cards: Card[] } {
  const base = cards.find((c) => c.id === cardId);
  if (!base || base.type !== 'plot') return { script, cards };

  const stageName = stages.find((s) => s.id === stageId)?.name;
  const templateId = script.templateId;

  let workingScript = script;
  if (!script.cardOverlays[cardId]?.included) {
    const plotCards = getPlotCardsForScript(cards, script);
    const nextOrder = plotCards.length > 0 ? Math.max(...plotCards.map((c) => c.order)) + 1 : 0;
    const staged = applyStageToCard(base, templateId, stageId, stageName);
    workingScript = {
      ...script,
      cardOverlays: {
        ...script.cardOverlays,
        [cardId]: {
          ...overlayFieldsFromEffectiveCard(staged, templateId, stageName),
          included: true,
          order: nextOrder,
        },
      },
    };
  }

  const plotCards = getPlotCardsForScript(cards, workingScript);
  const stageScenes = plotCards.filter((c) => c.stageId === stageId && c.id !== cardId);
  const targetIndex = stageScenes.length;
  const nextScript = reorderScriptPlotCards(workingScript, cards, stages, cardId, stageId, targetIndex);

  const updatedCards = cards.map((c) =>
    c.id === cardId ? applyStageToCard(c, templateId, stageId, stageName) : c
  );

  return { script: nextScript, cards: updatedCards };
}

/** 將情節卡自目前劇本結構中移除（改回未收錄） */
export function excludePlotCardFromScript(
  script: Script,
  cards: Card[],
  cardId: string
): Script {
  const overlay = script.cardOverlays[cardId];
  if (!overlay?.included) return script;

  const nextOverlays = { ...script.cardOverlays };
  nextOverlays[cardId] = {
    ...overlay,
    included: false,
    stageId: undefined,
  };

  const includedPlotCards = cards
    .filter((c) => c.type === 'plot' && c.id !== cardId && nextOverlays[c.id]?.included)
    .map((c) => getEffectivePlotCard(c, nextOverlays[c.id]!))
    .sort((a, b) => a.order - b.order);

  let order = 0;
  for (const card of includedPlotCards) {
    nextOverlays[card.id] = { ...nextOverlays[card.id]!, order: order++ };
  }

  return { ...script, cardOverlays: nextOverlays };
}

export function getActiveScript(
  scripts: Script[],
  activeScriptId: string | null | undefined
): Script | undefined {
  if (!scripts.length) return undefined;
  if (activeScriptId) {
    const found = scripts.find((s) => s.id === activeScriptId);
    if (found) return found;
  }
  return scripts[0];
}
