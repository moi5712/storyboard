import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { GripVertical, Plus } from 'lucide-react';
import type { BodyBlock, BodyBlockCommand, CardBody } from '../data/bodyBlocks';
import {
  getBodyBlockCommands,
  getDefaultBodyBlockType,
  getStageCueKindLabel,
  SCENE_INT_EXT_OPTIONS,
  SCENE_TIME_OPTIONS,
  STAGE_CUE_KIND_OPTIONS,
  TRANSITION_OPTIONS,
  type StageCueKind,
} from '../data/bodyBlocks';
import type { Character, MediaType, WorldTerm } from '../types';
import { createBodyBlock, createBlockId, ensureBodyHasBlock, getNextBlockType, estimateBodyDuration } from '../utils/bodyBlocks';
import {
  filterCharactersByMention,
  findMentionAtCaret,
  findHashAtCaret,
  findSlashAtCaret,
  insertMentionName,
  insertTermName,
  serializeMentionField,
  setSerializedCaretOffset,
  shouldRemoveBlockOnBackspace,
  isMentionFieldAtStart,
  isMentionFieldAtEnd,
} from '../utils/bodyMention';
import MentionContentEditable, { getSerializedCaretOffset } from './MentionContentEditable';
import { cn } from '../lib/cn';
import { MenuItem, MenuPanel } from './ui/menu';
import { InlinePresetPicker } from './ui/InlinePresetPicker';
import {
  HashMenuPortal,
  MentionMenuPortal,
  SlashMenuPortal,
} from './body/BodyEditorMenuPortal';
import { DialogueCharacterPicker } from './body/DialogueCharacterPicker';
import { useListDragReorder } from '../hooks/useListDragReorder';

function inlinePresetDisplay(
  value: string,
  placeholder: string,
  getLabel?: (value: string) => string
) {
  const trimmed = value.trim();
  return trimmed ? (getLabel?.(trimmed) ?? trimmed) : placeholder;
}

export interface CardBodyEditorProps {
  body: CardBody;
  onChange: (body: CardBody) => void;
  characters: Character[];
  linkedCharacterIds: string[];
  worldTerms: WorldTerm[];
  mediaType: MediaType;
  className?: string;
  /** 頂部工具列左側（預估時長之前），不影響時長與新增區塊 */
  headerPrefix?: React.ReactNode;
  /** 隱藏頂部工具列（文稿視圖沉浸模式） */
  hideToolbar?: boolean;
  /** 切換卡片時聚焦正文末尾（傳入卡片 id，變更時觸發） */
  focusSelectionKey?: string | null;
  onOpenCharacter?: (char: Character) => void;
  onOpenTerm?: (term: WorldTerm) => void;
}

interface SlashMenuState {
  blockId: string;
  query: string;
  anchorRect: DOMRect;
}

interface MentionMenuState {
  blockId: string;
  field: 'text' | 'line';
  query: string;
  replaceStart: number;
  caret: number;
  draftText: string;
  anchorRect: DOMRect;
}

interface HashMenuState {
  blockId: string;
  field: 'text' | 'line';
  query: string;
  replaceStart: number;
  caret: number;
  draftText: string;
  anchorRect: DOMRect;
}

function filterCommands(commands: BodyBlockCommand[], query: string): BodyBlockCommand[] {
  const q = query.trim().toLowerCase();
  if (!q) return commands;
  return commands.filter(
    (cmd) =>
      cmd.label.includes(q) ||
      cmd.slash.includes(q) ||
      cmd.hint.toLowerCase().includes(q)
  );
}

interface BodyEditorMenu {
  blockId: string;
  kind: 'grip' | 'character' | 'characterSuffix' | 'intExt' | 'transition' | 'time' | 'stageCueKind';
}

export default function CardBodyEditor({
  body,
  onChange,
  characters,
  linkedCharacterIds,
  worldTerms,
  mediaType,
  className,
  headerPrefix,
  hideToolbar,
  focusSelectionKey,
  onOpenCharacter,
  onOpenTerm,
}: CardBodyEditorProps) {
  const commands = useMemo(() => getBodyBlockCommands(mediaType), [mediaType]);
  const blocks = ensureBodyHasBlock(body, mediaType).blocks;

  const estimatedMinutes = useMemo(() => estimateBodyDuration(body.blocks), [body.blocks]);
  const [slashMenu, setSlashMenu] = useState<SlashMenuState | null>(null);
  const [mentionMenu, setMentionMenu] = useState<MentionMenuState | null>(null);
  const [hashMenu, setHashMenu] = useState<HashMenuState | null>(null);
  const [openMenu, setOpenMenu] = useState<BodyEditorMenu | null>(null);
  const focusAfterUpdate = useRef<string | null>(null);
  const mentionCaretRef = useRef<number | null>(null);
  const addBlockBtnRef = useRef<HTMLButtonElement>(null);

  const resolveBlockField = useCallback((blockEl: Element, sourceEl?: HTMLElement | null) => {
    const focusKind = sourceEl?.getAttribute('data-body-focus');
    if (focusKind === 'dialogue-line') {
      return blockEl.querySelector<HTMLElement>('[data-body-focus="dialogue-line"]');
    }
    if (sourceEl?.hasAttribute('data-body-mention-field')) {
      return blockEl.querySelector<HTMLElement>('[data-body-mention-field]');
    }
    if (focusKind) {
      return blockEl.querySelector<HTMLElement>(`[data-body-focus="${focusKind}"]`);
    }
    return (
      blockEl.querySelector<HTMLElement>('[data-body-focus="dialogue-line"]') ??
      blockEl.querySelector<HTMLElement>('[data-body-mention-field], [data-body-focus]')
    );
  }, []);

  const focusBlockField = useCallback(
    (blockId: string, caret: 'start' | 'end' | number, sourceEl?: HTMLElement | null) => {
      const applyFocus = () => {
        const blockEl = document.querySelector(`[data-body-block="${blockId}"]`);
        if (!blockEl) return false;
        const el = resolveBlockField(blockEl, sourceEl);
        if (!el) return false;
        el.focus({ preventScroll: false });
        if (el instanceof HTMLDivElement) {
          const textLen = serializeMentionField(el).length;
          if (caret === 'start') setSerializedCaretOffset(el, 0);
          else if (caret === 'end') setSerializedCaretOffset(el, textLen);
          else setSerializedCaretOffset(el, caret);
        } else if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
          const pos = caret === 'start' ? 0 : caret === 'end' ? el.value.length : caret;
          el.setSelectionRange(pos, pos);
        }
        return document.activeElement === el;
      };

      requestAnimationFrame(() => {
        if (!applyFocus()) requestAnimationFrame(applyFocus);
      });
    },
    [resolveBlockField]
  );

  const focusAdjacentBlock = useCallback(
    (fromBlockId: string, direction: 'up' | 'down', sourceEl?: HTMLElement | null): boolean => {
      const index = blocks.findIndex((b) => b.id === fromBlockId);
      const target = direction === 'up' ? blocks[index - 1] : blocks[index + 1];
      if (!target) return false;
      focusBlockField(target.id, direction === 'up' ? 'end' : 'start', sourceEl);
      return true;
    },
    [blocks, focusBlockField]
  );

  const linkedCharacters = useMemo(
    () =>
      linkedCharacterIds
        .map((id) => characters.find((c) => c.id === id))
        .filter((c): c is Character => c != null),
    [characters, linkedCharacterIds]
  );

  const otherCharacters = useMemo(
    () => characters.filter((c) => !linkedCharacterIds.includes(c.id)),
    [characters, linkedCharacterIds]
  );

  const updateBlocks = useCallback(
    (nextBlocks: BodyBlock[]) => {
      onChange({ version: 1, blocks: nextBlocks });
    },
    [onChange]
  );

  const updateBlock = useCallback(
    (id: string, patch: Partial<BodyBlock> | ((block: BodyBlock) => BodyBlock)) => {
      updateBlocks(
        blocks.map((block) => {
          if (block.id !== id) return block;
          return typeof patch === 'function' ? patch(block) : ({ ...block, ...patch } as BodyBlock);
        })
      );
    },
    [blocks, updateBlocks]
  );

  const insertBlockAfter = useCallback(
    (afterId: string | null, type: BodyBlock['type']) => {
      const newBlock = createBodyBlock(type, characters, linkedCharacterIds);
      focusAfterUpdate.current = newBlock.id;
      if (!afterId) {
        updateBlocks([newBlock, ...blocks]);
        return;
      }
      const index = blocks.findIndex((b) => b.id === afterId);
      if (index === -1) {
        updateBlocks([...blocks, newBlock]);
        return;
      }
      const next = [...blocks];
      next.splice(index + 1, 0, newBlock);
      updateBlocks(next);
    },
    [blocks, characters, linkedCharacterIds, updateBlocks]
  );

  const replaceBlockType = useCallback(
    (blockId: string, type: BodyBlock['type']) => {
      const newBlock = createBodyBlock(type, characters, linkedCharacterIds);
      newBlock.id = blockId;
      updateBlocks(blocks.map((b) => (b.id === blockId ? newBlock : b)));
      focusAfterUpdate.current = blockId;
      setSlashMenu(null);
    },
    [blocks, characters, linkedCharacterIds, updateBlocks]
  );

  const removeBlock = useCallback(
    (blockId: string) => {
      setSlashMenu((prev) => (prev?.blockId === blockId ? null : prev));
      if (blocks.length <= 1) {
        updateBlocks([createBodyBlock(getDefaultBodyBlockType(mediaType), characters, linkedCharacterIds)]);
        return;
      }
      const index = blocks.findIndex((b) => b.id === blockId);
      const prev = index > 0 ? blocks[index - 1] : blocks[index + 1];
      focusAfterUpdate.current = prev?.id ?? null;
      updateBlocks(blocks.filter((b) => b.id !== blockId));
    },
    [blocks, characters, linkedCharacterIds, mediaType, updateBlocks]
  );

  const {
    listRef: blockListRef,
    draggedId: dragBlockId,
    dropIndex,
    startDrag: startBlockDrag,
    endDrag: endBlockDrag,
    handleListDragOver: handleBlockListDragOver,
    handleListDrop: handleBlockListDrop,
  } = useListDragReorder(blocks, {
    itemSelector: '[data-body-block]',
    idAttribute: 'data-body-block',
  });

  const openSlashMenu = useCallback((blockId: string, query: string, anchor: HTMLElement) => {
    setOpenMenu(null);
    setMentionMenu(null);
    setHashMenu(null);
    setSlashMenu({ blockId, query, anchorRect: anchor.getBoundingClientRect() });
  }, []);

  const handleHashInput = useCallback(
    (blockId: string, field: 'text' | 'line', value: string, el: HTMLElement) => {
      const serialized =
        el instanceof HTMLDivElement ? serializeMentionField(el) : value;
      const rawCaret =
        el instanceof HTMLDivElement
          ? getSerializedCaretOffset(el)
          : (el as HTMLTextAreaElement).selectionStart ?? serialized.length;
      const caret = Math.min(rawCaret, serialized.length);
      const match = findHashAtCaret(serialized, caret);
      if (!match) {
        setHashMenu((prev) => (prev?.blockId === blockId ? null : prev));
        return;
      }
      setOpenMenu(null);
      setSlashMenu(null);
      setMentionMenu(null);
      setHashMenu({
        blockId,
        field,
        query: match.query,
        replaceStart: match.replaceStart,
        caret,
        draftText: serialized,
        anchorRect: el.getBoundingClientRect(),
      });
    },
    []
  );

  const pickHashTag = useCallback(
    (term: WorldTerm) => {
      if (!hashMenu) return;
      const block = blocks.find((b) => b.id === hashMenu.blockId);
      if (!block) return;

      const { text, caret } = insertTermName(
        hashMenu.draftText,
        hashMenu.replaceStart,
        hashMenu.caret,
        term.name
      );
      mentionCaretRef.current = caret;

      if (hashMenu.field === 'line' && block.type === 'dialogue') {
        updateBlock(hashMenu.blockId, { line: text });
      } else if (hashMenu.field === 'text' && 'text' in block) {
        updateBlock(hashMenu.blockId, { text });
      } else {
        setHashMenu(null);
        return;
      }
      setHashMenu(null);
      focusAfterUpdate.current = hashMenu.blockId;
    },
    [blocks, hashMenu, updateBlock]
  );

  const handleMentionInput = useCallback(
    (blockId: string, field: 'text' | 'line', value: string, el: HTMLElement) => {
      const serialized =
        el instanceof HTMLDivElement ? serializeMentionField(el) : value;
      const rawCaret =
        el instanceof HTMLDivElement
          ? getSerializedCaretOffset(el)
          : (el as HTMLTextAreaElement).selectionStart ?? serialized.length;
      const caret = Math.min(rawCaret, serialized.length);
      const match = findMentionAtCaret(serialized, caret);
      if (!match) {
        setMentionMenu((prev) => (prev?.blockId === blockId ? null : prev));
        return;
      }
      setOpenMenu(null);
      setSlashMenu(null);
      setMentionMenu({
        blockId,
        field,
        query: match.query,
        replaceStart: match.replaceStart,
        caret,
        draftText: serialized,
        anchorRect: el.getBoundingClientRect(),
      });
    },
    []
  );

  const pickMention = useCallback(
    (char: Character) => {
      if (!mentionMenu) return;
      const block = blocks.find((b) => b.id === mentionMenu.blockId);
      if (!block) return;

      const currentText = mentionMenu.draftText;

      const { text, caret } = insertMentionName(
        currentText,
        mentionMenu.replaceStart,
        mentionMenu.caret,
        char.name
      );
      mentionCaretRef.current = caret;

      if (mentionMenu.field === 'line' && block.type === 'dialogue') {
        updateBlock(mentionMenu.blockId, { line: text });
      } else if (mentionMenu.field === 'text' && 'text' in block) {
        updateBlock(mentionMenu.blockId, { text });
      } else {
        setMentionMenu(null);
        return;
      }
      setMentionMenu(null);
      focusAfterUpdate.current = mentionMenu.blockId;
    },
    [blocks, mentionMenu, updateBlock]
  );

  const handleSlashInput = useCallback(
    (blockId: string, el: HTMLElement) => {
      const serialized =
        el instanceof HTMLDivElement ? serializeMentionField(el) : (el as HTMLTextAreaElement).value;
      const rawCaret =
        el instanceof HTMLDivElement
          ? getSerializedCaretOffset(el)
          : (el as HTMLTextAreaElement).selectionStart ?? serialized.length;
      const caret = Math.min(rawCaret, serialized.length);
      const match = findSlashAtCaret(serialized, caret);
      if (!match) {
        setSlashMenu((prev) => (prev?.blockId === blockId ? null : prev));
        return;
      }
      openSlashMenu(blockId, match.query, el);
    },
    [openSlashMenu]
  );

  const pickSlashCommand = useCallback(
    (cmd: BodyBlockCommand) => {
      if (!slashMenu) return;
      if (slashMenu.blockId === '__add__') {
        setSlashMenu(null);
        insertBlockAfter(blocks[blocks.length - 1]?.id ?? null, cmd.type);
      } else {
        replaceBlockType(slashMenu.blockId, cmd.type);
      }
    },
    [replaceBlockType, slashMenu, insertBlockAfter, blocks]
  );

  useEffect(() => {
    if (!openMenu && !mentionMenu && !slashMenu && !hashMenu) return;

    const onPointerDown = (e: PointerEvent) => {
      if ((e.target as Element).closest?.('[data-body-menu-root]')) return;
      setOpenMenu(null);
      setMentionMenu(null);
      setHashMenu(null);
      setSlashMenu(null);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
        setMentionMenu(null);
        setHashMenu(null);
        setSlashMenu(null);
      }
    };

    document.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [openMenu, mentionMenu, hashMenu, slashMenu]);

  useEffect(() => {
    const id = focusAfterUpdate.current;
    if (!id) return;
    focusAfterUpdate.current = null;
    const caret = mentionCaretRef.current;
    mentionCaretRef.current = null;
    requestAnimationFrame(() => {
      const blockEl = document.querySelector(`[data-body-block="${id}"]`);
      if (!blockEl) return;
      const lineEl = blockEl.querySelector<HTMLElement>('[data-body-focus="dialogue-line"]');
      const fallback = blockEl.querySelector<HTMLElement>('[data-body-focus], [data-body-mention-field]');
      const el = (lineEl ?? fallback) as HTMLElement | null;
      el?.focus();
      if (caret != null && el instanceof HTMLDivElement) {
        setSerializedCaretOffset(el, caret);
      } else if (caret != null && el instanceof HTMLTextAreaElement) {
        el.setSelectionRange(caret, caret);
      }
    });
  }, [blocks]);

  const lastBlockId = blocks[blocks.length - 1]?.id;

  useLayoutEffect(() => {
    if (!focusSelectionKey || !lastBlockId) return;
    const raf = requestAnimationFrame(() => {
      focusBlockField(lastBlockId, 'end');
    });
    return () => cancelAnimationFrame(raf);
  }, [focusSelectionKey, lastBlockId, focusBlockField]);

  const filteredCommands = slashMenu ? filterCommands(commands, slashMenu.blockId === '__add__' ? '' : slashMenu.query) : [];

  const isMenuOpen = (blockId: string, kind: BodyEditorMenu['kind']) =>
    openMenu?.blockId === blockId && openMenu.kind === kind;

  const setBlockMenu = (blockId: string, kind: BodyEditorMenu['kind'], open: boolean) => {
    setSlashMenu(null);
    setMentionMenu(null);
    setHashMenu(null);
    setOpenMenu(open ? { blockId, kind } : null);
  };

  const filteredMentionChars = useMemo(() => {
    if (!mentionMenu) return { linked: [] as Character[], others: [] as Character[] };
    const filtered = filterCharactersByMention(characters, mentionMenu.query);
    return {
      linked: filtered.filter((c) => linkedCharacterIds.includes(c.id)),
      others: filtered.filter((c) => !linkedCharacterIds.includes(c.id)),
    };
  }, [mentionMenu, characters, linkedCharacterIds]);

  const filteredHashTerms = useMemo(() => {
    if (!hashMenu) return [] as WorldTerm[];
    const q = hashMenu.query.trim().toLowerCase();
    if (!q) return worldTerms;
    return worldTerms.filter((t) => t.name.toLowerCase().includes(q));
  }, [hashMenu, worldTerms]);

  const [hoverTooltip, setHoverTooltip] = useState<{
    content: string;
    x: number;
    y: number;
    visible: boolean;
    char?: Character;
    term?: WorldTerm;
  } | null>(null);
  const tooltipTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hideTooltip = useCallback(() => {
    setHoverTooltip((prev) => prev ? { ...prev, visible: false } : null);
    tooltipTimerRef.current = setTimeout(() => setHoverTooltip(null), 180);
  }, []);

  const handleBlocksMouseOver = useCallback((e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    const span = target.closest<HTMLElement>('.ui-body-mention, .ui-body-term');
    if (tooltipTimerRef.current) clearTimeout(tooltipTimerRef.current);
    if (!span) {
      // 離開 span 到空白區才開始淡出計時，讓跨 span 滑動不閃爍
      tooltipTimerRef.current = setTimeout(hideTooltip, 80);
      return;
    }
    let content = '';
    let char: Character | undefined;
    let term: WorldTerm | undefined;
    if (span.classList.contains('ui-body-mention')) {
      const name = span.dataset.mentionName ?? '';
      char = characters.find((c) => c.name === name);
      content = char?.description?.trim() || char?.profileFields?.find((f) => f.id === 'occupation')?.value?.trim() || '';
    } else {
      const termName = span.dataset.termName ?? '';
      term = worldTerms.find((t) => t.name === termName);
      content = term?.content?.trim() || '';
    }
    // 有 char/term 時即使 content 空也要顯示（讓「詳細資訊」按鈕可用）
    if (!content && !char && !term) {
      tooltipTimerRef.current = setTimeout(hideTooltip, 80);
      return;
    }
    const rect = span.getBoundingClientRect();
    setHoverTooltip((prev) => {
      const next = { content, x: rect.left, y: rect.bottom + 6, char, term };
      if (prev?.visible) return { ...next, visible: true };
      return { ...next, visible: false };
    });
    requestAnimationFrame(() =>
      setHoverTooltip((prev) => prev && !prev.visible ? { ...prev, visible: true } : prev)
    );
  }, [characters, worldTerms, hideTooltip]);

  const handleBlocksMouseLeave = useCallback(() => {
    if (tooltipTimerRef.current) clearTimeout(tooltipTimerRef.current);
    tooltipTimerRef.current = setTimeout(hideTooltip, 120);
  }, [hideTooltip]);

  return (
    <div className={cn('ui-body-editor', className)}>
      {!hideToolbar && (
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          {headerPrefix}
          <p className="text-xs text-muted">
            預估時長 {estimatedMinutes} 分鐘
          </p>
        </div>
        <button
          ref={addBlockBtnRef}
          type="button"
          data-body-menu-root
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted hover:bg-surface-hover hover:text-foreground"
          onClick={() => {
            const rect = addBlockBtnRef.current?.getBoundingClientRect();
            if (!rect) return;
            setOpenMenu(null);
            setMentionMenu(null);
            setSlashMenu((prev) =>
              prev?.blockId === '__add__' ? null : { blockId: '__add__', query: '', anchorRect: rect }
            );
          }}
        >
          <Plus size={12} />
          新增區塊
        </button>
      </div>
      )}

      <div
        ref={blockListRef}
        className="space-y-0.5"
        onMouseOver={handleBlocksMouseOver}
        onMouseLeave={handleBlocksMouseLeave}
        onDragOver={handleBlockListDragOver}
        onDrop={(e) => handleBlockListDrop(e, updateBlocks)}
      >
        {blocks.map((block, index) => (
          <React.Fragment key={block.id}>
            {dropIndex === index && dragBlockId && dragBlockId !== block.id && (
              <div className="mx-1 h-0.5 rounded-full bg-accent" aria-hidden />
            )}
            <BodyBlockRow
              block={block}
              isDragging={dragBlockId === block.id}
              commands={commands}
              linkedCharacters={linkedCharacters}
              otherCharacters={otherCharacters}
              gripOpen={isMenuOpen(block.id, 'grip')}
              characterPickerOpen={isMenuOpen(block.id, 'character')}
              suffixPickerOpen={isMenuOpen(block.id, 'characterSuffix')}
              intExtPickerOpen={isMenuOpen(block.id, 'intExt')}
              timePickerOpen={isMenuOpen(block.id, 'time')}
              transitionPickerOpen={isMenuOpen(block.id, 'transition')}
              stageCueKindPickerOpen={isMenuOpen(block.id, 'stageCueKind')}
              onToggleGrip={() => {
                setSlashMenu(null);
                setMentionMenu(null);
                setHashMenu(null);
                setOpenMenu((prev) =>
                  prev?.blockId === block.id && prev.kind === 'grip'
                    ? null
                    : { blockId: block.id, kind: 'grip' }
                );
              }}
              onCharacterPickerOpenChange={(open) => setBlockMenu(block.id, 'character', open)}
              onSuffixPickerOpenChange={(open) => setBlockMenu(block.id, 'characterSuffix', open)}
              onIntExtPickerOpenChange={(open) => setBlockMenu(block.id, 'intExt', open)}
              onTimePickerOpenChange={(open) => setBlockMenu(block.id, 'time', open)}
              onTransitionPickerOpenChange={(open) => setBlockMenu(block.id, 'transition', open)}
              onStageCueKindPickerOpenChange={(open) => setBlockMenu(block.id, 'stageCueKind', open)}
              onDragStart={() => {
                setOpenMenu(null);
                setSlashMenu(null);
                setMentionMenu(null);
                setHashMenu(null);
                startBlockDrag(block.id);
              }}
              onDragEnd={endBlockDrag}
              onUpdate={(patch) => updateBlock(block.id, patch)}
              onRemove={() => {
                setOpenMenu(null);
                removeBlock(block.id);
              }}
              onConvertType={(type) => {
                setOpenMenu(null);
                replaceBlockType(block.id, type);
              }}
              onEnter={() => insertBlockAfter(block.id, getNextBlockType(block))}
              onEmptyBackspace={() => removeBlock(block.id)}
              onNavigateBlock={(direction, sourceEl) =>
                focusAdjacentBlock(block.id, direction, sourceEl)
              }
              onSlashKey={(el) => handleSlashInput(block.id, el)}
              onMentionInput={(field, value, el) => handleMentionInput(block.id, field, value, el)}
              onHashInput={(field, value, el) => handleHashInput(block.id, field, value, el)}
            />
          </React.Fragment>
        ))}
        {dropIndex === blocks.length && dragBlockId && (
          <div className="mx-1 h-0.5 rounded-full bg-accent" aria-hidden />
        )}
        <div className="h-2" aria-hidden />
      </div>

      {slashMenu && filteredCommands.length > 0 && (
        <SlashMenuPortal
          anchorRect={slashMenu.anchorRect}
          commands={filteredCommands}
          onPick={pickSlashCommand}
          onClose={() => setSlashMenu(null)}
          align={slashMenu.blockId === '__add__' ? 'end' : 'start'}
          showSlash={slashMenu.blockId !== '__add__'}
        />
      )}

      {mentionMenu && (filteredMentionChars.linked.length > 0 || filteredMentionChars.others.length > 0) && (
        <MentionMenuPortal
          anchorRect={mentionMenu.anchorRect}
          linked={filteredMentionChars.linked}
          others={filteredMentionChars.others}
          onPick={pickMention}
          onClose={() => setMentionMenu(null)}
        />
      )}

      {hashMenu && filteredHashTerms.length > 0 && (
        <HashMenuPortal
          anchorRect={hashMenu.anchorRect}
          terms={filteredHashTerms}
          onPick={pickHashTag}
          onClose={() => setHashMenu(null)}
        />
      )}

      {hoverTooltip && (
        <div
          className={`fixed z-[200] max-w-[18rem] rounded-lg bg-surface-muted px-3 py-2 text-xs leading-relaxed shadow-elevated transition-opacity duration-150 ${hoverTooltip.visible ? 'opacity-100' : 'opacity-0'}`}
          style={{ top: hoverTooltip.y, left: hoverTooltip.x }}
          onMouseEnter={() => {
            if (tooltipTimerRef.current) clearTimeout(tooltipTimerRef.current);
          }}
          onMouseLeave={() => {
            if (tooltipTimerRef.current) clearTimeout(tooltipTimerRef.current);
            tooltipTimerRef.current = setTimeout(hideTooltip, 120);
          }}
        >
          {hoverTooltip.content && (
            <p className="text-foreground-secondary line-clamp-4">{hoverTooltip.content}</p>
          )}
          {(hoverTooltip.char || hoverTooltip.term) && (onOpenCharacter || onOpenTerm) && (
            <div className="mt-1.5 flex justify-end">
              <button
                type="button"
                className="text-xs text-muted hover:text-foreground transition-none"
                onClick={() => {
                  if (hoverTooltip.char && onOpenCharacter) onOpenCharacter(hoverTooltip.char);
                  else if (hoverTooltip.term && onOpenTerm) onOpenTerm(hoverTooltip.term);
                }}
              >
                更多…
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

interface BodyBlockRowProps {
  block: BodyBlock;
  isDragging: boolean;
  commands: BodyBlockCommand[];
  linkedCharacters: Character[];
  otherCharacters: Character[];
  gripOpen: boolean;
  characterPickerOpen: boolean;
  suffixPickerOpen: boolean;
  intExtPickerOpen: boolean;
  timePickerOpen: boolean;
  transitionPickerOpen: boolean;
  stageCueKindPickerOpen: boolean;
  onToggleGrip: () => void;
  onCharacterPickerOpenChange: (open: boolean) => void;
  onSuffixPickerOpenChange: (open: boolean) => void;
  onIntExtPickerOpenChange: (open: boolean) => void;
  onTimePickerOpenChange: (open: boolean) => void;
  onTransitionPickerOpenChange: (open: boolean) => void;
  onStageCueKindPickerOpenChange: (open: boolean) => void;
  onDragStart: () => void;
  onDragEnd: () => void;
  onUpdate: (patch: Partial<BodyBlock> | ((block: BodyBlock) => BodyBlock)) => void;
  onRemove: () => void;
  onConvertType: (type: BodyBlock['type']) => void;
  onEnter: () => void;
  onEmptyBackspace: () => void;
  onNavigateBlock: (direction: 'up' | 'down', sourceEl: HTMLDivElement) => boolean;
  onSlashKey: (el: HTMLElement) => void;
  onMentionInput: (field: 'text' | 'line', value: string, el: HTMLElement) => void;
  onHashInput: (field: 'text' | 'line', value: string, el: HTMLElement) => void;
}

function BodyBlockRow({
  block,
  isDragging,
  commands,
  linkedCharacters,
  otherCharacters,
  gripOpen,
  characterPickerOpen,
  suffixPickerOpen,
  intExtPickerOpen,
  timePickerOpen,
  transitionPickerOpen,
  stageCueKindPickerOpen,
  onToggleGrip,
  onCharacterPickerOpenChange,
  onSuffixPickerOpenChange,
  onIntExtPickerOpenChange,
  onTimePickerOpenChange,
  onTransitionPickerOpenChange,
  onStageCueKindPickerOpenChange,
  onDragStart,
  onDragEnd,
  onUpdate,
  onRemove,
  onConvertType,
  onEnter,
  onEmptyBackspace,
  onNavigateBlock,
  onSlashKey,
  onMentionInput,
  onHashInput,
}: BodyBlockRowProps) {
  const gripBtnRef = useRef<HTMLButtonElement>(null);
  const dialogueLineRef = useRef<HTMLDivElement>(null);
  const allowSingleNewlineRef = useRef(false);
  const [gripMenuPos, setGripMenuPos] = useState<{ top: number; left: number } | null>(null);
  const allCharacters = useMemo(
    () => [...linkedCharacters, ...otherCharacters],
    [linkedCharacters, otherCharacters]
  );

  useLayoutEffect(() => {
    if (!gripOpen) {
      setGripMenuPos(null);
      return;
    }
    const rect = gripBtnRef.current?.getBoundingClientRect();
    if (!rect) return;
    setGripMenuPos({ top: rect.bottom + 4, left: rect.left });
  }, [gripOpen]);

  const handleFieldKeyDown = (
    e: React.KeyboardEvent<HTMLDivElement>,
    value: string,
    el: HTMLDivElement,
    mentionField: 'text' | 'line',
    storedText: string
  ) => {
    let liveValue = serializeMentionField(el);
    if (liveValue === '\n' && !storedText && !allowSingleNewlineRef.current) {
      liveValue = '';
    }
    const caret = getSerializedCaretOffset(el);
    const effectiveCaret = liveValue === '' ? 0 : caret;
    const len = liveValue.length;
    const removeBlock = shouldRemoveBlockOnBackspace(
      storedText,
      liveValue,
      effectiveCaret,
      allowSingleNewlineRef.current
    );

    if (e.key === 'Enter' && e.shiftKey) {
      allowSingleNewlineRef.current = true;
    }
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      onEnter();
      return;
    }
    if (e.key === 'ArrowUp' && isMentionFieldAtStart(effectiveCaret)) {
      const navigated = onNavigateBlock('up', el);
      if (navigated) e.preventDefault();
      return;
    }
    if (e.key === 'ArrowDown' && isMentionFieldAtEnd(effectiveCaret, liveValue)) {
      const navigated = onNavigateBlock('down', el);
      if (navigated) e.preventDefault();
      return;
    }
    if (e.key === 'Backspace') {
      if (storedText === '\n' && liveValue === '\n') {
        e.preventDefault();
        if (caret === 0) {
          onEmptyBackspace();
        } else {
          if (mentionField === 'line') onUpdate({ line: '' });
          else onUpdate({ text: '' });
          requestAnimationFrame(() => setSerializedCaretOffset(el, 0));
        }
        return;
      }
      if (removeBlock) {
        e.preventDefault();
        onEmptyBackspace();
        return;
      }
    }
    if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '/') {
      requestAnimationFrame(() => onSlashKey(el));
    }
    if (e.key === '@' || value.includes('@')) {
      requestAnimationFrame(() => onMentionInput(mentionField, value, el));
    }
    if (e.key === '#' || value.includes('#')) {
      requestAnimationFrame(() => onHashInput(mentionField, value, el));
    }
  };

  const handleTextKeyDown = (
    e: React.KeyboardEvent<HTMLDivElement>,
    value: string,
    el: HTMLDivElement,
    storedText: string
  ) => handleFieldKeyDown(e, value, el, 'text', storedText);

  const handleLineKeyDown = (
    e: React.KeyboardEvent<HTMLDivElement>,
    value: string,
    el: HTMLDivElement,
    storedText: string
  ) => handleFieldKeyDown(e, value, el, 'line', storedText);

  const normalizeMentionText = (storedText: string, next: string) => {
    if (next === '\n' && !storedText && !allowSingleNewlineRef.current) return '';
    allowSingleNewlineRef.current = false;
    return next;
  };

  const bindMentionField = (text: string, placeholder: string, className?: string) => ({
    value: text,
    placeholder,
    className,
    onChange: (next: string, el: HTMLDivElement) => {
      const normalized = normalizeMentionText(text, next);
      onUpdate({ text: normalized });
      onSlashKey(el);
      onMentionInput('text', normalized, el);
      onHashInput('text', normalized, el);
    },
    onCaretMove: (el: HTMLDivElement) => onSlashKey(el),
    onKeyDown: (e: React.KeyboardEvent<HTMLDivElement>, value: string, el: HTMLDivElement) =>
      handleTextKeyDown(e, value, el, text),
  });

  return (
    <div
      data-body-block={block.id}
      className={cn('ui-body-block group', isDragging && 'opacity-40')}
    >
      <div className="ui-body-block-grip self-start">
        <button
          ref={gripBtnRef}
          type="button"
          aria-label="區塊操作"
          aria-expanded={gripOpen}
          draggable
          data-body-menu-root
          onClick={onToggleGrip}
          onDragStart={(e) => {
            e.dataTransfer.setData('text/body-block-id', block.id);
            e.dataTransfer.effectAllowed = 'move';
            onDragStart();
          }}
          onDragEnd={onDragEnd}
          className={cn('ui-body-block-grip-btn cursor-grab active:cursor-grabbing', gripOpen && 'ui-body-block-grip-btn-active')}
        >
          <GripVertical size={14} className="text-muted" />
        </button>
      </div>

      {gripOpen && gripMenuPos && (
        <GripMenuPortal pos={gripMenuPos} commands={commands} block={block} onConvertType={onConvertType} onRemove={onRemove} />
      )}

      <div className="ui-body-block-content min-w-0 flex-1">
        {block.type === 'scene-heading' && (
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm">
            <InlinePresetPicker
              display={inlinePresetDisplay(block.intExt, 'INT.')}
              isPlaceholder={!block.intExt.trim()}
              options={SCENE_INT_EXT_OPTIONS}
              selectedValue={block.intExt}
              onSelect={(intExt) => onUpdate({ intExt })}
              open={intExtPickerOpen}
              onOpenChange={onIntExtPickerOpenChange}
              className="font-semibold uppercase tracking-wide"
            />
            <input
              data-body-focus
              value={block.location}
              onChange={(e) => onUpdate({ location: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === 'Enter') { e.preventDefault(); onEnter(); }
              }}
              placeholder="地點"
              className="ui-body-inline-input min-w-[6rem] flex-1 text-sm font-semibold text-foreground"
            />
            <span className="text-muted">—</span>
            <InlinePresetPicker
              display={inlinePresetDisplay(block.time, '時間')}
              isPlaceholder={!block.time.trim()}
              options={SCENE_TIME_OPTIONS}
              selectedValue={block.time}
              onSelect={(time) => onUpdate({ time })}
              open={timePickerOpen}
              onOpenChange={onTimePickerOpenChange}
              minMenuWidth={176}
            />
          </div>
        )}

        {block.type === 'paragraph' && (
          <MentionContentEditable
            data-body-mention-field
            data-body-focus
            characters={allCharacters}
            {...bindMentionField(block.text, '段落內容…')}
          />
        )}

        {block.type === 'stage-direction' && (
          <MentionContentEditable
            data-body-mention-field
            data-body-focus
            characters={allCharacters}
            {...bindMentionField(block.text, '舞台指示…', 'italic text-foreground-secondary')}
          />
        )}

        {block.type === 'stage-cue' && (
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm">
            <InlinePresetPicker
              display={inlinePresetDisplay(
                block.cueKind,
                '音效',
                (v) => getStageCueKindLabel(v as StageCueKind)
              )}
              isPlaceholder={!block.cueKind.trim()}
              options={STAGE_CUE_KIND_OPTIONS.map((o) => o.value)}
              getLabel={(v) => getStageCueKindLabel(v as StageCueKind)}
              selectedValue={block.cueKind}
              onSelect={(cueKind) => onUpdate({ cueKind: cueKind as StageCueKind })}
              open={stageCueKindPickerOpen}
              onOpenChange={onStageCueKindPickerOpenChange}
            />
            <div className="min-w-0 flex-1">
              <MentionContentEditable
                data-body-mention-field
                data-body-focus
                characters={allCharacters}
                {...bindMentionField(block.text, '提示內容…')}
              />
            </div>
          </div>
        )}

        {block.type === 'game-choice' && (
          <div className="space-y-2 rounded-lg border border-border/70 px-3 py-2">
            <AutoGrowTextarea
              data-body-focus
              value={block.prompt}
              onChange={(e) => onUpdate({ prompt: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  onEnter();
                }
              }}
              placeholder="選項提示…"
              className="ui-body-textarea text-sm font-medium"
            />
            <div className="space-y-1.5">
              {block.options.map((opt, optIndex) => (
                <div key={opt.id} className="flex items-center gap-2">
                  <span className="w-4 shrink-0 text-xs tabular-nums text-muted">{optIndex + 1}.</span>
                  <input
                    value={opt.label}
                    onChange={(e) =>
                      onUpdate({
                        options: block.options.map((o) =>
                          o.id === opt.id ? { ...o, label: e.target.value } : o
                        ),
                      })
                    }
                    placeholder="選項文字…"
                    className="ui-body-inline-input min-w-0 flex-1 text-sm"
                  />
                  {block.options.length > 1 && (
                    <button
                      type="button"
                      aria-label="刪除選項"
                      className="shrink-0 text-xs text-muted hover:text-foreground"
                      onClick={() =>
                        onUpdate({ options: block.options.filter((o) => o.id !== opt.id) })
                      }
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}
            </div>
            <button
              type="button"
              className="text-xs text-muted hover:text-foreground"
              onClick={() =>
                onUpdate({
                  options: [...block.options, { id: createBlockId(), label: '' }],
                })
              }
            >
              + 新增選項
            </button>
          </div>
        )}

        {block.type === 'dialogue' && (
          <div className="space-y-1 pl-3 border-l-2 border-border">
            <DialogueCharacterPicker
              value={block.characterId}
              name={block.characterName}
              suffix={block.characterSuffix ?? ''}
              linked={linkedCharacters}
              others={otherCharacters}
              open={characterPickerOpen}
              onOpenChange={onCharacterPickerOpenChange}
              suffixOpen={suffixPickerOpen}
              onSuffixOpenChange={onSuffixPickerOpenChange}
              onChange={(characterId, characterName, characterSuffix) =>
                onUpdate({ characterId, characterName, characterSuffix })
              }
            />
            <div className="space-y-1 pl-2">
              <input
                value={block.parenthetical ?? ''}
                onChange={(e) => onUpdate({ parenthetical: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    dialogueLineRef.current?.focus();
                  }
                }}
                placeholder="情緒/動作"
                className="ui-body-inline-input w-full text-xs italic text-foreground placeholder:text-muted"
              />
              <MentionContentEditable
                ref={dialogueLineRef}
                data-body-mention-field
                data-body-focus="dialogue-line"
                characters={allCharacters}
                value={block.line}
                placeholder="對白..."
                className="font-medium"
                onChange={(next, el) => {
                  const normalized = normalizeMentionText(block.line, next);
                  onUpdate({ line: normalized });
                  onSlashKey(el);
                  onMentionInput('line', normalized, el);
                  onHashInput('line', normalized, el);
                }}
                onCaretMove={(el) => onSlashKey(el)}
                onKeyDown={(e, value, el) => handleLineKeyDown(e, value, el, block.line)}
              />
            </div>
          </div>
        )}

        {block.type === 'transition' && (
          <div className="flex justify-end">
            <InlinePresetPicker
              display={inlinePresetDisplay(block.text, 'CUT TO:')}
              isPlaceholder={!block.text.trim()}
              options={TRANSITION_OPTIONS}
              selectedValue={block.text}
              onSelect={(text) => onUpdate({ text })}
              open={transitionPickerOpen}
              onOpenChange={onTransitionPickerOpenChange}
              className="text-sm uppercase tracking-wide"
              align="end"
              minMenuWidth={160}
            />
          </div>
        )}
      </div>
    </div>
  );
}

const AutoGrowTextarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(function AutoGrowTextarea({ className, value, onChange, ...props }, forwardedRef) {
  const innerRef = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    const el = innerRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);

  const setRef = (el: HTMLTextAreaElement | null) => {
    innerRef.current = el;
    if (typeof forwardedRef === 'function') forwardedRef(el);
    else if (forwardedRef) forwardedRef.current = el;
  };

  return (
    <textarea
      ref={setRef}
      rows={1}
      value={value}
      onChange={onChange}
      className={className}
      {...props}
    />
  );
});

function GripMenuPortal({
  pos,
  commands,
  block,
  onConvertType,
  onRemove,
}: {
  pos: { top: number; left: number };
  commands: BodyBlockCommand[];
  block: BodyBlock;
  onConvertType: (type: BodyBlock['type']) => void;
  onRemove: () => void;
}) {
  return (
    <div
      data-body-menu-root
      className="fixed z-[100]"
      style={{ top: pos.top, left: pos.left, minWidth: '9rem' }}
    >
      <MenuPanel className="shadow-elevated">
        {commands
          .filter((cmd) => cmd.type !== block.type)
          .map((cmd) => (
            <MenuItem key={cmd.type} onClick={() => onConvertType(cmd.type)}>
              轉為{cmd.label}
            </MenuItem>
          ))}
        {commands.some((cmd) => cmd.type !== block.type) && (
          <div className="my-1 border-t border-border" />
        )}
        <MenuItem className="text-danger hover:bg-danger-soft" onClick={onRemove}>
          刪除區塊
        </MenuItem>
      </MenuPanel>
    </div>
  );
}

export { createBlockId };
