import { Character, CharacterRelation } from '../types';

function cleanRelations(relations: CharacterRelation[] | undefined) {
  return relations?.length ? relations : undefined;
}

/** 將來源角色的關係同步到對方角色的鏡像條目 */
export function syncCharacterRelations(
  characters: Character[],
  sourceId: string,
  sourceRelations: CharacterRelation[],
  previousSourceRelations?: CharacterRelation[]
): Character[] {
  const prev = previousSourceRelations ?? characters.find((c) => c.id === sourceId)?.relations ?? [];

  const currentTargetIds = new Set(sourceRelations.map((r) => r.targetId).filter(Boolean));
  const prevTargetIds = new Set(prev.map((r) => r.targetId).filter(Boolean));

  let result = characters.map((c) =>
    c.id === sourceId ? { ...c, relations: sourceRelations } : { ...c }
  );

  for (const targetId of prevTargetIds) {
    if (!currentTargetIds.has(targetId)) {
      result = result.map((c) =>
        c.id === targetId
          ? {
              ...c,
              relations: cleanRelations((c.relations ?? []).filter((r) => r.targetId !== sourceId)),
            }
          : c
      );
    }
  }

  for (const rel of sourceRelations) {
    if (!rel.targetId) continue;

    const mirror: CharacterRelation = {
      id: `crel-${rel.targetId}-${sourceId}`,
      targetId: sourceId,
      relation: rel.reverseRelation,
      reverseRelation: rel.relation,
      description: rel.description,
    };

    result = result.map((c) => {
      if (c.id !== rel.targetId) return c;
      const existing = c.relations ?? [];
      const idx = existing.findIndex((r) => r.targetId === sourceId);
      if (idx >= 0) {
        const next = [...existing];
        next[idx] = { ...mirror, id: existing[idx].id };
        return { ...c, relations: next };
      }
      return { ...c, relations: [...existing, mirror] };
    });
  }

  return result.map((c) => ({
    ...c,
    relations: cleanRelations(c.relations),
  }));
}

/** 刪除角色時，一併移除其他角色指向該角色的關係 */
export function removeCharacterFromAllRelations(
  characters: Character[],
  deletedId: string
): Character[] {
  return characters
    .filter((c) => c.id !== deletedId)
    .map((c) => ({
      ...c,
      relations: cleanRelations(c.relations?.filter((r) => r.targetId !== deletedId)),
    }));
}
