import type { MouseEvent, PointerEvent } from 'react';
import { Edit2, RefreshCw, Trash2 } from 'lucide-react';
import type { Card, Character, TheoryTemplate, WorldTerm } from '../../types';
import {
  cardColorToDisplay,
  cardUiClasses,
  cardUiOverlays,
} from '../../utils/cardColors';
import { getCardPreviewText } from '../../utils/bodyExport';
import { cn } from '../../lib/cn';
import { CharacterAvatar } from '../CharacterAvatar';
import { getCardRibbonLabel } from './whiteboardUtils';

interface WhiteboardCardNodeProps {
  card: Card;
  cardIndex: number;
  cardWidth: number;
  cardHeight: number;
  activeTemplate?: TheoryTemplate;
  characters: Character[];
  worldTerms: WorldTerm[];
  isSelectedSource: boolean;
  isLinkingMode: boolean;
  zIndex: number;
  onRef: (id: string, el: HTMLDivElement | null) => void;
  onPointerDown: (event: PointerEvent, cardId: string) => void;
  onContextMenu: (event: MouseEvent, cardId: string) => void;
  onToggleCardType: (cardId: string) => void;
  onDeleteCard: (cardId: string) => void;
  onOpenCardDetail: (card: Card) => void;
}

export function WhiteboardCardNode({
  card,
  cardIndex,
  cardWidth,
  cardHeight,
  activeTemplate,
  characters,
  worldTerms,
  isSelectedSource,
  isLinkingMode,
  zIndex,
  onRef,
  onPointerDown,
  onContextMenu,
  onToggleCardType,
  onDeleteCard,
  onOpenCardDetail,
}: WhiteboardCardNodeProps) {
  const charTagsList = characters.filter((ch) => card.characterTags?.includes(ch.id));
  const worldTagsList = worldTerms.filter((term) => card.worldTags?.includes(term.id));
  const previewText = getCardPreviewText(card);
  const ui = cardUiClasses(card.color);
  const overlays = cardUiOverlays(card.color);

  return (
    <div
      id={card.id}
      ref={(el) => onRef(card.id, el)}
      data-whiteboard-card
      aria-label={`卡片：${card.title}`}
      onPointerDown={(event) => onPointerDown(event, card.id)}
      onContextMenu={(event) => onContextMenu(event, card.id)}
      className={cn(
        'wb-card-surface absolute rounded-xl overflow-hidden select-none flex flex-col shadow-sm',
        isSelectedSource
          ? 'ring-2 ring-accent/35'
          : isLinkingMode
            ? 'ring-1 ring-accent/40'
            : ''
      )}
      style={{
        left: card.x,
        top: card.y,
        width: `${cardWidth}px`,
        minHeight: `${cardHeight}px`,
        zIndex: zIndex ?? cardIndex + 1,
        backgroundColor: card.color,
        ['--wb-overlay-header' as string]: overlays.header,
        ['--wb-overlay-chip' as string]: overlays.chip,
        ['--wb-overlay-hover' as string]: overlays.iconHover,
        ['--wb-overlay-track' as string]: overlays.track,
      }}
    >
      <div className="wb-card-tint-header px-3 py-1.5 flex items-center justify-between text-xs">
        <div className="flex items-center space-x-1.5 min-w-0">
          <span className={`tracking-wider uppercase font-mono font-bold truncate ${ui.body}`}>
            {getCardRibbonLabel(card, activeTemplate)}
          </span>
        </div>

        <div className="flex items-center space-x-1">
          <button
            type="button"
            aria-label={card.type === 'plot' ? '轉為靈感卡' : '轉為情節卡'}
            onClick={(event) => {
              event.stopPropagation();
              onToggleCardType(card.id);
            }}
            className={`p-1 rounded wb-card-icon-btn ${ui.iconBtn}`}
          >
            <RefreshCw size={10} />
          </button>
          <button
            type="button"
            aria-label="編輯卡片"
            onClick={(event) => {
              event.stopPropagation();
              onOpenCardDetail(card);
            }}
            className={`p-1 rounded wb-card-icon-btn ${ui.iconBtn}`}
          >
            <Edit2 size={10} />
          </button>
          <button
            type="button"
            aria-label="刪除卡片"
            onClick={(event) => {
              event.stopPropagation();
              onDeleteCard(card.id);
            }}
            className={`p-1 rounded wb-card-icon-btn ${ui.iconBtnDanger}`}
          >
            <Trash2 size={10} />
          </button>
        </div>
      </div>

      <div className="flex-1 p-3 flex flex-col gap-2 cursor-grab active:cursor-grabbing">
        <div className="space-y-1 min-w-0">
          <h4 className={`text-sm font-bold leading-snug break-words ${ui.title}`}>
            {card.title}
          </h4>
          {previewText && (
            <p
              className={`text-xs leading-normal break-words whitespace-pre-line select-none pointer-events-none ${ui.body}`}
            >
              {previewText}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 pt-1 min-w-0 mt-auto">
          <div className="flex -space-x-1 shrink-0">
            {charTagsList.slice(0, 4).map((ch, index) => (
              <CharacterAvatar
                key={ch.id}
                name={ch.name}
                avatarColor={ch.avatarColor}
                avatarImage={ch.avatarImage}
                size="xs"
                className={cn('relative', `z-[${index}]`)}
                stackRingColor={card.color}
                title={ch.name}
              />
            ))}
            {charTagsList.length > 4 && (
              <div
                className={`relative size-5 shrink-0 rounded-full flex items-center justify-center text-xs leading-none font-mono ${ui.overflowBadge}`}
                style={{
                  zIndex: Math.min(charTagsList.length, 4),
                  backgroundColor: overlays.solidChip,
                  boxShadow: `0 0 0 2px ${card.color}`,
                }}
              >
                +{charTagsList.length - 4}
              </div>
            )}
          </div>

          {worldTagsList.length > 0 && (
            <div
              className="flex items-center gap-1 min-w-0 flex-1 justify-end"
              title={worldTagsList.map((term) => term.name).join('、')}
            >
              <span className={`text-xs px-1 py-0.5 rounded truncate min-w-0 wb-card-tint-chip ${ui.chip}`}>
                {worldTagsList[0].name}
              </span>
              {worldTagsList.length > 1 && (
                <span className={`text-xs px-1 py-0.5 rounded shrink-0 wb-card-tint-chip ${ui.chip}`}>
                  +{worldTagsList.length - 1}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {card.type === 'plot' && card.durationMinutes && (
        <div className="wb-card-tint-track h-1 w-full relative">
          <div
            className="h-full opacity-80"
            style={{
              width: `${Math.min((card.durationMinutes / 45) * 100, 100)}%`,
              backgroundColor: cardColorToDisplay(card.color),
            }}
          />
        </div>
      )}
    </div>
  );
}
