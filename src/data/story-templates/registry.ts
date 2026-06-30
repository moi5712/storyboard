import type { TheoryTemplate } from '../../types';
import type { StoryTemplateDef, StoryStageDef } from './types';

const DEFAULT_STAGE_COLOR = 'slate';

function resolveStageNames(stage: StoryStageDef): { name: string; nameEn?: string } {
  if (stage.nameEn) {
    return { name: stage.name, nameEn: stage.nameEn };
  }
  const match = stage.name.match(/^(.+?)\s*\((.+)\)\s*$/);
  if (match) {
    return { name: match[1]!.trim(), nameEn: match[2]!.trim() };
  }
  return { name: stage.name.trim() };
}

/** 將撰寫用定義轉成執行期模板，並做基本驗證 */
export function defineStoryTemplate(def: StoryTemplateDef): TheoryTemplate {
  if (def.stages.length === 0) {
    throw new Error(`模板「${def.id}」至少需要一個階段`);
  }

  const ids = new Set<string>();
  for (const stage of def.stages) {
    if (ids.has(stage.id)) {
      throw new Error(`模板「${def.id}」階段 id 重複：${stage.id}`);
    }
    ids.add(stage.id);
    if (stage.positionRatio < 0 || stage.positionRatio > 100) {
      throw new Error(`模板「${def.id}」階段「${stage.id}」positionRatio 須在 0–100`);
    }
  }

  return {
    id: def.id,
    name: def.name,
    description: def.description,
    stages: def.stages.map((s) => {
      const { name, nameEn } = resolveStageNames(s);
      return {
        id: s.id,
        name,
        nameEn,
        description: s.description,
        positionRatio: s.positionRatio,
        color: s.color ?? DEFAULT_STAGE_COLOR,
      };
    }),
  };
}

export function getTemplateById(
  templates: TheoryTemplate[],
  id: string
): TheoryTemplate {
  return templates.find((t) => t.id === id) ?? templates[0];
}

export function getStageById(
  template: TheoryTemplate,
  stageId: string | undefined
) {
  if (!stageId) return undefined;
  return template.stages.find((s) => s.id === stageId);
}
