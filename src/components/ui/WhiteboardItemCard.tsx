import React from 'react';
import { X, Globe, User, Image as ImageIcon, Maximize2 } from 'lucide-react';
import { WhiteboardItem, Character, WorldTerm } from '../../types';
import { CharacterAvatar } from '../CharacterAvatar';
import { cn } from '../../lib/cn';
import { WORLD_CATEGORY_LABELS } from '../../data/worldCategories';
import { CHARACTER_ROLE_LABELS, type CharacterRole } from '../../data/characterRoles';

export const WB_CHARACTER_WIDTH = 200;
export const WB_WORLD_WIDTH = 220;
export const WB_IMAGE_DEFAULT_WIDTH = 280;
export const WB_IMAGE_DEFAULT_HEIGHT = 200;
export const WB_ITEM_DEFAULT_HEIGHT = 160;

interface WhiteboardItemCardProps {
  item: WhiteboardItem;
  character?: Character;
  worldTerm?: WorldTerm;
  zIndex?: number;
  onRemove: (id: string) => void;
  onPointerDown: (e: React.PointerEvent, itemId: string) => void;
  onResizeStart?: (e: React.PointerEvent, itemId: string) => void;
  onImageAspectRatio?: (itemId: string, aspectRatio: number) => void;
  onRef?: (id: string, el: HTMLDivElement | null) => void;
}

export function WhiteboardItemCard({
  item,
  character,
  worldTerm,
  zIndex,
  onRemove,
  onPointerDown,
  onResizeStart,
  onImageAspectRatio,
  onRef,
}: WhiteboardItemCardProps) {
  const baseStyle: React.CSSProperties = {
    position: 'absolute',
    left: item.x,
    top: item.y,
    zIndex,
  };

  if (item.type === 'image') {
    const width = item.width ?? WB_IMAGE_DEFAULT_WIDTH;
    const aspectRatio =
      item.aspectRatio && item.aspectRatio > 0
        ? item.aspectRatio
        : width / (item.height ?? WB_IMAGE_DEFAULT_HEIGHT);
    baseStyle.width = width;
    baseStyle.height = item.height ?? Math.round(width / aspectRatio);
  } else {
    const itemWidth =
      item.type === 'character-ref' ? WB_CHARACTER_WIDTH : WB_WORLD_WIDTH;
    baseStyle.minWidth = itemWidth;
    baseStyle.maxWidth = itemWidth;
  }

  if (item.type === 'character-ref') {
    return (
      <CharacterRefCard
        item={item}
        character={character}
        style={baseStyle}
        onRemove={onRemove}
        onPointerDown={onPointerDown}
        onRef={onRef}
      />
    );
  }

  if (item.type === 'world-ref') {
    return (
      <WorldRefCard
        item={item}
        worldTerm={worldTerm}
        style={baseStyle}
        onRemove={onRemove}
        onPointerDown={onPointerDown}
        onRef={onRef}
      />
    );
  }

  return (
    <ImageCard
      item={item}
      style={baseStyle}
      onRemove={onRemove}
      onPointerDown={onPointerDown}
      onResizeStart={onResizeStart}
      onImageAspectRatio={onImageAspectRatio}
      onRef={onRef}
    />
  );
}

/* ------------------------------------------------------------------ */
/*  Character ref card                                                  */
/* ------------------------------------------------------------------ */

function CharacterRefCard({
  item,
  character,
  style,
  onRemove,
  onPointerDown,
  onRef,
}: {
  item: WhiteboardItem;
  character?: Character;
  style: React.CSSProperties;
  onRemove: (id: string) => void;
  onPointerDown: (e: React.PointerEvent, id: string) => void;
  onRef?: (id: string, el: HTMLDivElement | null) => void;
}) {
  return (
    <div
      id={`wbitem-${item.id}`}
      data-wbitem
      ref={(el) => onRef?.(item.id, el)}
      style={style}
      onPointerDown={(e) => onPointerDown(e, item.id)}
      className={cn(
        'rounded-xl border border-border bg-surface shadow-sm overflow-hidden select-none flex flex-col cursor-grab active:cursor-grabbing'
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-1 px-2.5 pt-2 pb-1">
        <div className="flex items-center gap-1 text-xs text-foreground-secondary">
          <User size={10} className="shrink-0" />
          <span className="font-mono font-bold uppercase tracking-wider truncate">角色</span>
        </div>
        <button
          type="button"
          aria-label="從畫布移除"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onRemove(item.id);
          }}
          className="shrink-0 flex items-center justify-center size-5 rounded text-muted hover:text-danger"
        >
          <X size={11} />
        </button>
      </div>

      {/* Body */}
      <div className="px-2.5 pb-2.5 flex flex-col gap-2">
        {character ? (
          <>
            <div className="flex items-center gap-2.5">
              <CharacterAvatar
                name={character.name}
                avatarColor={character.avatarColor}
                avatarImage={character.avatarImage}
                size="sm"
                className="shrink-0"
              />
              <div className="min-w-0">
                <p className="text-sm font-bold text-foreground leading-snug truncate">
                  {character.name}
                </p>
                {character.role && (
                  <p className="text-xs text-foreground-secondary truncate">
                    {CHARACTER_ROLE_LABELS[character.role as CharacterRole] ?? character.role}
                  </p>
                )}
              </div>
            </div>
            {character.description && (
              <p className="text-xs text-foreground-secondary leading-relaxed line-clamp-2">
                {character.description}
              </p>
            )}
          </>
        ) : (
          <p className="text-xs text-muted italic">（角色已刪除）</p>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  World term ref card                                                 */
/* ------------------------------------------------------------------ */

function WorldRefCard({
  item,
  worldTerm,
  style,
  onRemove,
  onPointerDown,
  onRef,
}: {
  item: WhiteboardItem;
  worldTerm?: WorldTerm;
  style: React.CSSProperties;
  onRemove: (id: string) => void;
  onPointerDown: (e: React.PointerEvent, id: string) => void;
  onRef?: (id: string, el: HTMLDivElement | null) => void;
}) {
  const categoryLabel = worldTerm
    ? (WORLD_CATEGORY_LABELS[worldTerm.category] ?? worldTerm.category)
    : '';

  return (
    <div
      id={`wbitem-${item.id}`}
      data-wbitem
      ref={(el) => onRef?.(item.id, el)}
      style={style}
      onPointerDown={(e) => onPointerDown(e, item.id)}
      className={cn(
        'rounded-xl border border-border bg-surface shadow-sm overflow-hidden select-none flex flex-col cursor-grab active:cursor-grabbing'
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-1 px-2.5 pt-2 pb-1">
        <div className="flex items-center gap-1 text-xs text-foreground-secondary">
          <Globe size={10} className="shrink-0" />
          <span className="font-mono font-bold uppercase tracking-wider truncate">
            {categoryLabel || '世界觀'}
          </span>
        </div>
        <button
          type="button"
          aria-label="從畫布移除"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onRemove(item.id);
          }}
          className="shrink-0 flex items-center justify-center size-5 rounded text-muted hover:text-danger"
        >
          <X size={11} />
        </button>
      </div>

      {/* Body */}
      <div className="px-2.5 pb-2.5 flex flex-col gap-1.5">
        {worldTerm ? (
          <>
            <p className="text-sm font-bold text-foreground leading-snug">{worldTerm.name}</p>
            {worldTerm.content && (
              <p className="text-xs text-foreground-secondary leading-relaxed line-clamp-3">
                {worldTerm.content}
              </p>
            )}
          </>
        ) : (
          <p className="text-xs text-muted italic">（詞條已刪除）</p>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Image card                                                          */
/* ------------------------------------------------------------------ */

function ImageCard({
  item,
  style,
  onRemove,
  onPointerDown,
  onResizeStart,
  onImageAspectRatio,
  onRef,
}: {
  item: WhiteboardItem;
  style: React.CSSProperties;
  onRemove: (id: string) => void;
  onPointerDown: (e: React.PointerEvent, id: string) => void;
  onResizeStart?: (e: React.PointerEvent, id: string) => void;
  onImageAspectRatio?: (itemId: string, aspectRatio: number) => void;
  onRef?: (id: string, el: HTMLDivElement | null) => void;
}) {
  return (
    <div
      id={`wbitem-${item.id}`}
      data-wbitem
      ref={(el) => onRef?.(item.id, el)}
      style={style}
      onPointerDown={(e) => onPointerDown(e, item.id)}
      className={cn(
        'rounded-xl border border-border bg-surface-muted shadow-sm overflow-hidden select-none relative group cursor-grab active:cursor-grabbing'
      )}
    >
      {item.imageData ? (
        <img
          src={item.imageData}
          alt={item.imageAlt || '圖片'}
          className="size-full object-cover pointer-events-none block"
          draggable={false}
          onLoad={(e) => {
            const img = e.currentTarget;
            if (!img.naturalWidth || !img.naturalHeight) return;
            onImageAspectRatio?.(item.id, img.naturalWidth / img.naturalHeight);
          }}
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center">
          <ImageIcon size={32} className="text-muted" />
        </div>
      )}

      {/* Remove button — hover overlay */}
      <button
        type="button"
        aria-label="從畫布移除"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          onRemove(item.id);
        }}
        className="absolute top-1.5 right-1.5 flex items-center justify-center size-6 rounded-md text-white opacity-0 group-hover:opacity-100 drop-shadow hover:text-danger"
      >
        <X size={12} />
      </button>

      {/* Resize handle */}
      {onResizeStart && (
        <div
          onPointerDown={(e) => {
            e.stopPropagation();
            onResizeStart(e, item.id);
          }}
          className="absolute bottom-0 right-0 w-6 h-6 flex items-center justify-center opacity-0 group-hover:opacity-100 cursor-se-resize"
          aria-label="調整大小"
        >
          <Maximize2 size={11} className="text-white drop-shadow scale-x-[-1]" />
        </div>
      )}
    </div>
  );
}
