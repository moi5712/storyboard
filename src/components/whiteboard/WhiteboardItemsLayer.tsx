import type { PointerEvent } from 'react';
import type { Character, WhiteboardItem, WorldTerm } from '../../types';
import { WhiteboardItemCard } from '../ui/WhiteboardItemCard';

interface WhiteboardItemsLayerProps {
  cardsCount: number;
  characters: Character[];
  worldTerms: WorldTerm[];
  whiteboardItems: WhiteboardItem[];
  zOrder: Record<string, number>;
  onRemove: (itemId: string) => void;
  onPointerDown: (event: PointerEvent, itemId: string) => void;
  onResizeStart: (event: PointerEvent, itemId: string) => void;
  onImageAspectRatio: (itemId: string, aspectRatio: number) => void;
  onRef: (id: string, el: HTMLDivElement | null) => void;
}

export function WhiteboardItemsLayer({
  cardsCount,
  characters,
  worldTerms,
  whiteboardItems,
  zOrder,
  onRemove,
  onPointerDown,
  onResizeStart,
  onImageAspectRatio,
  onRef,
}: WhiteboardItemsLayerProps) {
  return (
    <>
      {whiteboardItems.map((item, itemIndex) => {
        const character =
          item.type === 'character-ref'
            ? characters.find((candidate) => candidate.id === item.characterId)
            : undefined;
        const worldTerm =
          item.type === 'world-ref'
            ? worldTerms.find((candidate) => candidate.id === item.worldTermId)
            : undefined;
        const zIndex = zOrder[item.id] ?? cardsCount + itemIndex + 1;

        return (
          <WhiteboardItemCard
            key={item.id}
            item={item}
            character={character}
            worldTerm={worldTerm}
            zIndex={zIndex}
            onRemove={onRemove}
            onPointerDown={onPointerDown}
            onResizeStart={item.type === 'image' ? onResizeStart : undefined}
            onImageAspectRatio={item.type === 'image' ? onImageAspectRatio : undefined}
            onRef={onRef}
          />
        );
      })}
    </>
  );
}
