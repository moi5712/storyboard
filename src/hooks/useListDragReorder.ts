import { useCallback, useRef, useState } from 'react';
import {
  computeDropInsertIndexFromContainer,
  moveArrayItemById,
} from '../utils/listReorder';

export interface UseListDragReorderOptions {
  itemSelector: string;
  idAttribute: string;
}

export function useListDragReorder<T extends { id: string }>(
  items: T[],
  options: UseListDragReorderOptions
) {
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const startDrag = useCallback((id: string) => {
    setDraggedId(id);
  }, []);

  const endDrag = useCallback(() => {
    setDraggedId(null);
    setDropIndex(null);
  }, []);

  const resolveDropIndex = useCallback(
    (clientY: number) => {
      if (!listRef.current || !draggedId) return null;
      return computeDropInsertIndexFromContainer(
        listRef.current,
        clientY,
        items,
        draggedId,
        options.itemSelector,
        options.idAttribute
      );
    },
    [draggedId, items, options.idAttribute, options.itemSelector]
  );

  const handleListDragOver = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const idx = resolveDropIndex(e.clientY);
      if (idx != null) setDropIndex(idx);
    },
    [resolveDropIndex]
  );

  const handleListDrop = useCallback(
    (e: React.DragEvent, onReorder: (next: T[]) => void) => {
      e.preventDefault();
      if (!draggedId) return;
      const toIndex = resolveDropIndex(e.clientY);
      if (toIndex == null) return;
      const next = moveArrayItemById(items, draggedId, toIndex);
      if (next) onReorder(next);
      endDrag();
    },
    [draggedId, endDrag, items, resolveDropIndex]
  );

  return {
    listRef,
    draggedId,
    dropIndex,
    startDrag,
    endDrag,
    handleListDragOver,
    handleListDrop,
  };
}
