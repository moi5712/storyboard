/** 依指標 Y 與各列中線，算出「插入點」在 filtered 列表中的索引（0 = 最前，length = 最後） */
export function findFilteredInsertIndex(clientY: number, elements: Element[]): number {
  for (let i = 0; i < elements.length; i++) {
    const rect = elements[i]!.getBoundingClientRect();
    if (clientY < rect.top + rect.height / 2) return i;
  }
  return elements.length;
}

/**
 * 將 filtered 列表的插入索引對應回完整列表的插入位置（0 = 插在第一項之前）。
 * 與 PlotEditor 的 resolveDropLineIndex 相同語意。
 */
export function resolveInsertIndexInFullList<T extends { id: string }>(
  items: T[],
  draggedId: string | null,
  filteredInsertIndex: number
): number {
  const filtered = draggedId ? items.filter((i) => i.id !== draggedId) : items;
  if (filteredInsertIndex >= filtered.length) return items.length;
  const targetId = filtered[filteredInsertIndex]!.id;
  return items.findIndex((i) => i.id === targetId);
}

export function computeDropInsertIndexFromContainer<T extends { id: string }>(
  container: Element,
  clientY: number,
  items: T[],
  draggedId: string | null,
  itemSelector: string,
  idAttribute: string
): number {
  const nodeList = container.querySelectorAll<HTMLElement>(itemSelector);
  const filteredEls: HTMLElement[] = [];
  for (const el of nodeList) {
    const id = el.getAttribute(idAttribute);
    if (draggedId && id === draggedId) continue;
    filteredEls.push(el);
  }
  const filteredIndex = findFilteredInsertIndex(clientY, filteredEls);
  return resolveInsertIndexInFullList(items, draggedId, filteredIndex);
}

/**
 * 將 items[fromIndex] 移到插入位置 toIndex（0 = 第一項之前，length = 最後）。
 * toIndex 以「移動前」的完整列表為基準。
 */
export function moveArrayItem<T>(items: T[], fromIndex: number, toIndex: number): T[] {
  if (fromIndex < 0 || fromIndex >= items.length) return items;
  const clampedTo = Math.max(0, Math.min(toIndex, items.length));
  if (fromIndex === clampedTo || fromIndex === clampedTo - 1) return items;
  const next = [...items];
  const [item] = next.splice(fromIndex, 1);
  const insertAt = fromIndex < clampedTo ? clampedTo - 1 : clampedTo;
  next.splice(insertAt, 0, item);
  return next;
}

export function moveArrayItemById<T extends { id: string }>(
  items: T[],
  fromId: string,
  toIndex: number
): T[] | null {
  const fromIndex = items.findIndex((i) => i.id === fromId);
  if (fromIndex === -1) return null;
  return moveArrayItem(items, fromIndex, toIndex);
}
