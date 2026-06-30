import type { MouseEvent, PointerEvent } from 'react';
import type { Card, Character, TheoryTemplate, WorldTerm } from '../../types';
import { WhiteboardCardNode } from './WhiteboardCardNode';

interface WhiteboardCardsLayerProps {
  cards: Card[];
  cardWidth: number;
  cardHeight: number;
  activeTemplate?: TheoryTemplate;
  characters: Character[];
  worldTerms: WorldTerm[];
  linkSourceId: string | null;
  isLinkingMode: boolean;
  zOrder: Record<string, number>;
  onCardRef: (id: string, el: HTMLDivElement | null) => void;
  onCardPointerDown: (event: PointerEvent, cardId: string) => void;
  onCardContextMenu: (event: MouseEvent, cardId: string) => void;
  onToggleCardType: (cardId: string) => void;
  onDeleteCard: (cardId: string) => void;
  onOpenCardDetail: (card: Card) => void;
}

export function WhiteboardCardsLayer({
  cards,
  cardWidth,
  cardHeight,
  activeTemplate,
  characters,
  worldTerms,
  linkSourceId,
  isLinkingMode,
  zOrder,
  onCardRef,
  onCardPointerDown,
  onCardContextMenu,
  onToggleCardType,
  onDeleteCard,
  onOpenCardDetail,
}: WhiteboardCardsLayerProps) {
  return (
    <>
      {cards.map((card, cardIndex) => (
        <WhiteboardCardNode
          key={card.id}
          card={card}
          cardIndex={cardIndex}
          cardWidth={cardWidth}
          cardHeight={cardHeight}
          activeTemplate={activeTemplate}
          characters={characters}
          worldTerms={worldTerms}
          isSelectedSource={linkSourceId === card.id}
          isLinkingMode={isLinkingMode}
          zIndex={zOrder[card.id] ?? cardIndex + 1}
          onRef={onCardRef}
          onPointerDown={onCardPointerDown}
          onContextMenu={onCardContextMenu}
          onToggleCardType={onToggleCardType}
          onDeleteCard={onDeleteCard}
          onOpenCardDetail={onOpenCardDetail}
        />
      ))}
    </>
  );
}
