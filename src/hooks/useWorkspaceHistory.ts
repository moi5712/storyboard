import { useCallback, useEffect, useRef, useState } from 'react';
import { Card, Relationship, Character, WorldTerm, WhiteboardItem, Script, StoryProject } from '../types';

export type WorkspaceSnapshot = {
  cards: Card[];
  relationships: Relationship[];
  characters: Character[];
  worldTerms: WorldTerm[];
  whiteboardItems: WhiteboardItem[];
  scripts: Script[];
  activeScriptId: string;
};

const MAX_HISTORY = 50;

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  return !!target.closest('[contenteditable="true"]');
}

export function useWorkspaceHistory(
  snapshot: WorkspaceSnapshot,
  onRestore: (snap: WorkspaceSnapshot) => void
) {
  const historyRef = useRef<WorkspaceSnapshot[]>([]);
  const indexRef = useRef(-1);
  const [historyMeta, setHistoryMeta] = useState({ index: -1, length: 0 });
  const skipPushRef = useRef(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const canUndo = historyMeta.index > 0;
  const canRedo =
    historyMeta.index >= 0 && historyMeta.index < historyMeta.length - 1;

  const syncMeta = useCallback((index: number, length: number) => {
    indexRef.current = index;
    setHistoryMeta({ index, length });
  }, []);

  const push = useCallback(
    (snap: WorkspaceSnapshot) => {
      if (skipPushRef.current) return;

      const hist = historyRef.current.slice(0, indexRef.current + 1);
      hist.push(snap);
      if (hist.length > MAX_HISTORY) hist.shift();

      historyRef.current = hist;
      syncMeta(hist.length - 1, hist.length);
    },
    [syncMeta]
  );

  const schedulePush = useCallback(
    (snap: WorkspaceSnapshot) => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => push(snap), 400);
    },
    [push]
  );

  useEffect(() => {
    if (skipPushRef.current) {
      skipPushRef.current = false;
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
        debounceRef.current = null;
      }
      return;
    }
    schedulePush(snapshot);
  }, [snapshot, schedulePush]);

  const restoreFromHistory = useCallback(
    (nextIndex: number) => {
      skipPushRef.current = true;
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
        debounceRef.current = null;
      }
      syncMeta(nextIndex, historyRef.current.length);
      onRestore(historyRef.current[nextIndex]!);
    },
    [onRestore, syncMeta]
  );

  const undo = useCallback(() => {
    if (indexRef.current <= 0) return;
    restoreFromHistory(indexRef.current - 1);
  }, [restoreFromHistory]);

  const redo = useCallback(() => {
    if (indexRef.current >= historyRef.current.length - 1) return;
    restoreFromHistory(indexRef.current + 1);
  }, [restoreFromHistory]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      if (isEditableTarget(e.target)) return;

      if (e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if (e.key === 'z' && e.shiftKey) {
        e.preventDefault();
        redo();
      } else if (e.key === 'y') {
        e.preventDefault();
        redo();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, redo]);

  return { undo, redo, canUndo, canRedo };
}

export function touchProjectUpdated(project: StoryProject): StoryProject {
  return { ...project, updatedAt: new Date().toISOString() };
}
