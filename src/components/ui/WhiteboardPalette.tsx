import React, { useState, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, User, Globe, Search } from 'lucide-react';
import { Character, WorldTerm, WhiteboardItem } from '../../types';
import { CharacterAvatar } from '../CharacterAvatar';
import { WORLD_CATEGORY_LABELS } from '../../data/worldCategories';
import { CHARACTER_ROLE_LABELS, type CharacterRole } from '../../data/characterRoles';
import { cn } from '../../lib/cn';
import { buildThemeVars } from '../../design/theme';
import { useDismissOnOutsideClick } from '../../hooks/useDismissOnOutsideClick';
import { WB_CHARACTER_WIDTH, WB_WORLD_WIDTH } from './WhiteboardItemCard';

type PaletteTab = 'characters' | 'world';

interface WhiteboardPaletteProps {
  themeColor: string;
  characters: Character[];
  worldTerms: WorldTerm[];
  whiteboardItems: WhiteboardItem[];
  /** 目前畫布視窗中心的 canvas 座標（用於新增時定位） */
  getCanvasCenter: () => { x: number; y: number };
  onAddItem: (item: Omit<WhiteboardItem, 'id'>) => void;
  onClose: () => void;
  /** 錨點元素（每次渲染時直接取 rect，避免 stale state 延遲） */
  anchorEl: HTMLElement | null;
}

export function WhiteboardPalette({
  themeColor,
  characters,
  worldTerms,
  whiteboardItems,
  getCanvasCenter,
  onAddItem,
  onClose,
  anchorEl,
}: WhiteboardPaletteProps) {
  const [tab, setTab] = useState<PaletteTab>('characters');
  const [search, setSearch] = useState('');

  const existingCharIds = new Set(
    whiteboardItems.filter((i) => i.type === 'character-ref').map((i) => i.characterId)
  );
  const existingWorldIds = new Set(
    whiteboardItems.filter((i) => i.type === 'world-ref').map((i) => i.worldTermId)
  );

  const q = search.trim().toLowerCase();
  const filteredChars = characters.filter(
    (c) => !q || c.name.toLowerCase().includes(q) || (c.role ?? '').toLowerCase().includes(q)
  );
  const filteredWorld = worldTerms.filter(
    (t) => !q || t.name.toLowerCase().includes(q) || t.content.toLowerCase().includes(q)
  );

  const addCharacter = useCallback(
    (char: Character) => {
      const center = getCanvasCenter();
      onAddItem({
        type: 'character-ref',
        characterId: char.id,
        x: center.x - WB_CHARACTER_WIDTH / 2,
        y: center.y - 80,
        width: WB_CHARACTER_WIDTH,
      });
    },
    [getCanvasCenter, onAddItem]
  );

  const addWorldTerm = useCallback(
    (term: WorldTerm) => {
      const center = getCanvasCenter();
      onAddItem({
        type: 'world-ref',
        worldTermId: term.id,
        x: center.x - WB_WORLD_WIDTH / 2,
        y: center.y - 80,
        width: WB_WORLD_WIDTH,
      });
    },
    [getCanvasCenter, onAddItem]
  );

  // Panel positioning — float above the anchor button（每次渲染直接讀取，不依賴 state）
  const anchorRect = anchorEl?.getBoundingClientRect() ?? null;
  const panelStyle: React.CSSProperties = { position: 'fixed' };
  if (anchorRect) {
    panelStyle.bottom = window.innerHeight - anchorRect.top + 8;
    panelStyle.left = Math.max(8, Math.min(
      window.innerWidth - 328,
      anchorRect.left + anchorRect.width / 2 - 160,
    ));
  } else {
    panelStyle.bottom = 60;
    panelStyle.left = '50%';
    (panelStyle as React.CSSProperties & { transform: string }).transform = 'translateX(-50%)';
  }
  panelStyle.right = 'auto';

  const panelRef = useRef<HTMLDivElement>(null);
  const anchorElRef = useRef(anchorEl);
  anchorElRef.current = anchorEl;

  useDismissOnOutsideClick(onClose, () => [panelRef.current, anchorElRef.current]);

  const panel = (
    <div
      ref={panelRef}
      data-whiteboard-palette
      data-no-pan
      style={{ ...panelStyle, ...buildThemeVars(themeColor) }}
      className="w-80 rounded-xl border border-border bg-surface shadow-xl flex flex-col overflow-hidden z-[200]"
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-3 pt-3 pb-2 shrink-0">
        <span className="text-sm font-semibold text-foreground">素材庫</span>
        <button
          type="button"
          onClick={onClose}
          className="flex items-center justify-center size-6 rounded text-muted hover:text-foreground"
        >
          <X size={13} />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-border px-3 shrink-0">
        {(
          [
            { id: 'characters', icon: User, label: '角色' },
            { id: 'world', icon: Globe, label: '世界觀' },
          ] as const
        ).map(({ id, icon: Icon, label }) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setTab(id);
              setSearch('');
            }}
            className={cn(
              'flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium border-b-2 -mb-px',
              tab === id
                ? 'border-accent text-accent'
                : 'border-transparent text-foreground-secondary hover:text-foreground'
            )}
          >
            <Icon size={12} />
            {label}
          </button>
        ))}
      </div>

      {/* Search */}
      {(
        <div className="px-3 pt-2 pb-1 shrink-0">
          <div className="flex items-center gap-1.5 rounded-lg border border-border bg-surface-muted px-2 py-1.5">
            <Search size={12} className="text-muted shrink-0" />
            <input
              type="text"
              placeholder={tab === 'characters' ? '搜尋角色…' : '搜尋詞條…'}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex-1 bg-transparent text-xs text-foreground placeholder:text-muted outline-none min-w-0"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="text-muted hover:text-foreground shrink-0"
              >
                <X size={11} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Content */}
      <div className="flex-1 overflow-y-auto min-h-0" style={{ maxHeight: 320 }}>
        {/* Characters tab */}
        {tab === 'characters' && (
          <div className="p-2 flex flex-col gap-1">
            {filteredChars.length === 0 ? (
              <p className="text-xs text-muted text-center py-6">
                {search ? '沒有符合的角色' : '尚未建立任何角色'}
              </p>
            ) : (
              filteredChars.map((char) => {
                const onBoard = existingCharIds.has(char.id);
                return (
                  <div
                    key={char.id}
                    className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg hover:bg-surface-muted"
                  >
                    <CharacterAvatar
                      name={char.name}
                      avatarColor={char.avatarColor}
                      avatarImage={char.avatarImage}
                      size="sm"
                      className="shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-foreground truncate">{char.name}</p>
                      {char.role && (
                        <p className="text-xs text-foreground-secondary truncate">
                          {CHARACTER_ROLE_LABELS[char.role as CharacterRole] ?? char.role}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => addCharacter(char)}
                      disabled={onBoard}
                      className={cn(
                        'shrink-0 text-xs px-2 py-1 rounded-md font-medium',
                        onBoard
                          ? 'text-muted bg-surface-muted cursor-default'
                          : 'text-accent bg-accent/10 hover:bg-accent/20'
                      )}
                    >
                      {onBoard ? '已放置' : '加到畫布'}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* World tab */}
        {tab === 'world' && (
          <div className="p-2 flex flex-col gap-1">
            {filteredWorld.length === 0 ? (
              <p className="text-xs text-muted text-center py-6">
                {search ? '沒有符合的詞條' : '尚未建立任何世界觀詞條'}
              </p>
            ) : (
              filteredWorld.map((term) => {
                const onBoard = existingWorldIds.has(term.id);
                const catLabel = WORLD_CATEGORY_LABELS[term.category] ?? term.category;
                return (
                  <div
                    key={term.id}
                    className="flex items-start gap-2 px-2 py-1.5 rounded-lg hover:bg-surface-muted"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-foreground truncate">{term.name}</p>
                      <p className="text-xs text-foreground-secondary truncate">{catLabel}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => addWorldTerm(term)}
                      disabled={onBoard}
                      className={cn(
                        'self-start shrink-0 text-xs px-2 py-1 rounded-md font-medium',
                        onBoard
                          ? 'text-muted bg-surface-muted cursor-default'
                          : 'text-accent bg-accent/10 hover:bg-accent/20'
                      )}
                    >
                      {onBoard ? '已放置' : '加到畫布'}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        )}

      </div>
    </div>
  );

  return createPortal(panel, document.body);
}
