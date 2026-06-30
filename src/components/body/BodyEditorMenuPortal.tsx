import React, { useEffect, useRef, useState } from 'react';
import type { BodyBlockCommand } from '../../data/bodyBlocks';
import type { Character, WorldTerm } from '../../types';
import { cn } from '../../lib/cn';
import { MenuItem, MenuPanel, menuScrollClass, useMenuViewportScrollFromRect } from '../ui/menu';
import { MenuSectionLabel } from '../ui/InlinePresetPicker';

export function useBodyEditorMenuKeyboard(
  itemCount: number,
  onPick: (index: number) => void,
  onClose: () => void,
  resetKey: unknown
) {
  const [hiIdx, setHiIdx] = useState(0);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    setHiIdx(0);
  }, [resetKey, itemCount]);

  useEffect(() => {
    itemRefs.current[hiIdx]?.scrollIntoView({ block: 'nearest' });
  }, [hiIdx]);

  useEffect(() => {
    if (itemCount === 0) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        e.stopPropagation();
        setHiIdx((i) => (i + 1) % itemCount);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        e.stopPropagation();
        setHiIdx((i) => (i - 1 + itemCount) % itemCount);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        onPick(hiIdx);
      }
    };

    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose, onPick, itemCount, hiIdx]);

  const registerItem = (index: number) => (el: HTMLButtonElement | null) => {
    itemRefs.current[index] = el;
  };

  return { hiIdx, setHiIdx, registerItem };
}

export interface BodyEditorMenuPortalProps {
  anchorRect: DOMRect;
  itemCount: number;
  onClose: () => void;
  onPickIndex: (index: number) => void;
  resetKey?: unknown;
  align?: 'start' | 'end';
  minWidth?: number;
  panelClassName?: string;
  children: (ctx: {
    hiIdx: number;
    setHiIdx: (index: number) => void;
    registerItem: (index: number) => (el: HTMLButtonElement | null) => void;
  }) => React.ReactNode;
}

export function BodyEditorMenuPortal({
  anchorRect,
  itemCount,
  onClose,
  onPickIndex,
  resetKey,
  align = 'start',
  minWidth = 160,
  panelClassName,
  children,
}: BodyEditorMenuPortalProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const scrollLayout = useMenuViewportScrollFromRect(true, anchorRect, menuRef, [itemCount]);
  const { hiIdx, setHiIdx, registerItem } = useBodyEditorMenuKeyboard(
    itemCount,
    onPickIndex,
    onClose,
    resetKey ?? itemCount
  );

  const resolvedMinWidth = Math.max(minWidth, anchorRect.width);
  const left = align === 'end' ? anchorRect.right - resolvedMinWidth : anchorRect.left;

  return (
    <div
      data-body-menu-root
      className="fixed z-[100]"
      style={{
        top: anchorRect.bottom + 4,
        left,
        minWidth: resolvedMinWidth,
      }}
    >
      <MenuPanel
        ref={menuRef}
        className={cn('shadow-elevated', panelClassName, menuScrollClass(scrollLayout))}
        style={scrollLayout.maxHeight ? { maxHeight: scrollLayout.maxHeight } : undefined}
      >
        {children({ hiIdx, setHiIdx, registerItem })}
      </MenuPanel>
    </div>
  );
}

export function MentionMenuPortal({
  anchorRect,
  linked,
  others,
  onPick,
  onClose,
}: {
  anchorRect: DOMRect;
  linked: Character[];
  others: Character[];
  onPick: (char: Character) => void;
  onClose: () => void;
}) {
  const allChars = [...linked, ...others];

  return (
    <BodyEditorMenuPortal
      anchorRect={anchorRect}
      itemCount={allChars.length}
      onClose={onClose}
      onPickIndex={(i) => {
        const char = allChars[i];
        if (char) onPick(char);
      }}
      resetKey={`${linked.length}:${others.length}`}
    >
      {({ hiIdx, setHiIdx, registerItem }) => (
        <>
          {linked.length > 0 && (
            <>
              <MenuSectionLabel>已關聯</MenuSectionLabel>
              {linked.map((char, i) => (
                <MenuItem
                  key={char.id}
                  ref={registerItem(i)}
                  className={cn('truncate', i === hiIdx && 'bg-surface-muted')}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    onPick(char);
                  }}
                  onPointerEnter={() => setHiIdx(i)}
                >
                  {char.name}
                </MenuItem>
              ))}
            </>
          )}
          {others.length > 0 && (
            <>
              {linked.length > 0 && <div className="my-1 border-t border-border" />}
              <MenuSectionLabel>全部角色</MenuSectionLabel>
              {others.map((char, i) => {
                const idx = linked.length + i;
                return (
                  <MenuItem
                    key={char.id}
                    ref={registerItem(idx)}
                    className={cn('truncate', idx === hiIdx && 'bg-surface-muted')}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      onPick(char);
                    }}
                    onPointerEnter={() => setHiIdx(idx)}
                  >
                    {char.name}
                  </MenuItem>
                );
              })}
            </>
          )}
        </>
      )}
    </BodyEditorMenuPortal>
  );
}

export function SlashMenuPortal({
  anchorRect,
  commands,
  onPick,
  onClose,
  align = 'start',
  showSlash = true,
}: {
  anchorRect: DOMRect;
  commands: BodyBlockCommand[];
  onPick: (cmd: BodyBlockCommand) => void;
  onClose: () => void;
  align?: 'start' | 'end';
  showSlash?: boolean;
}) {
  return (
    <BodyEditorMenuPortal
      anchorRect={anchorRect}
      itemCount={commands.length}
      onClose={onClose}
      onPickIndex={(i) => {
        const cmd = commands[i];
        if (cmd) onPick(cmd);
      }}
      resetKey={commands.map((c) => c.type).join('\0')}
      align={align}
      panelClassName="py-1"
    >
      {({ hiIdx, setHiIdx, registerItem }) =>
        commands.map((cmd, i) => (
          <MenuItem
            key={cmd.type}
            ref={registerItem(i)}
            className={cn('flex flex-col items-start gap-0.5 py-2', i === hiIdx && 'bg-surface-muted')}
            onPointerEnter={() => setHiIdx(i)}
            onClick={() => onPick(cmd)}
          >
            <span className="font-medium">{showSlash ? `/${cmd.slash}` : cmd.label}</span>
            <span className="text-[11px] text-muted">{cmd.hint}</span>
          </MenuItem>
        ))
      }
    </BodyEditorMenuPortal>
  );
}

export function HashMenuPortal({
  anchorRect,
  terms,
  onPick,
  onClose,
}: {
  anchorRect: DOMRect;
  terms: WorldTerm[];
  onPick: (term: WorldTerm) => void;
  onClose: () => void;
}) {
  return (
    <BodyEditorMenuPortal
      anchorRect={anchorRect}
      itemCount={terms.length}
      onClose={onClose}
      onPickIndex={(i) => {
        const term = terms[i];
        if (term) onPick(term);
      }}
      resetKey={terms.map((t) => t.id).join('\0')}
    >
      {({ hiIdx, setHiIdx, registerItem }) =>
        terms.map((term, i) => (
          <MenuItem
            key={term.id}
            ref={registerItem(i)}
            className={cn('truncate', i === hiIdx && 'bg-surface-muted')}
            onPointerDown={(e) => {
              e.preventDefault();
              onPick(term);
            }}
            onPointerEnter={() => setHiIdx(i)}
          >
            <span className="font-medium">{term.name}</span>
            <span className="ml-1.5 text-[11px] text-muted">{term.folder}</span>
          </MenuItem>
        ))
      }
    </BodyEditorMenuPortal>
  );
}
