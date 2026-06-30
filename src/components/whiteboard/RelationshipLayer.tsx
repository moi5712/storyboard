import { useRef } from 'react';
import { X } from 'lucide-react';
import type { Card, Relationship } from '../../types';
import { relationLine } from './whiteboardUtils';

function RelationshipLabelEditor({
  relId,
  label,
  x,
  y,
  onUpdate,
  onDelete,
  labelFoRef,
}: {
  relId: string;
  label: string;
  x: number;
  y: number;
  onUpdate: (id: string, text: string) => void;
  onDelete: (id: string) => void;
  labelFoRef?: (el: SVGForeignObjectElement | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <foreignObject
      ref={labelFoRef}
      x={x}
      y={y}
      width={1}
      height={1}
      className="overflow-visible pointer-events-auto"
    >
      <div className="group/rel inline-flex w-max -translate-x-1/2 -translate-y-1/2 items-center gap-0.5 rounded px-1 py-0.5 bg-surface shadow-sm">
        <input
          ref={inputRef}
          type="text"
          value={label}
          onChange={(event) => onUpdate(relId, event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === 'Escape') {
              event.preventDefault();
              inputRef.current?.blur();
            }
          }}
          className="text-xs leading-none text-foreground font-medium bg-transparent border-0 outline-none min-w-[2rem] max-w-[14rem] field-sizing-content"
        />
        <button
          type="button"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => onDelete(relId)}
          className="hidden group-focus-within/rel:inline-flex items-center justify-center size-3.5 shrink-0 text-muted hover:text-danger"
          aria-label="刪除連線"
        >
          <X size={10} strokeWidth={2.5} />
        </button>
      </div>
    </foreignObject>
  );
}

interface RelationshipLayerProps {
  relationships: Relationship[];
  cards: Card[];
  getCardCenter: (card: Card, pos?: { x: number; y: number }) => { x: number; y: number };
  setRelPathRef: (relId: string) => (el: SVGPathElement | null) => void;
  setRelLabelRef: (relId: string) => (el: SVGForeignObjectElement | null) => void;
  onUpdateRelLabel: (relId: string, labelText: string) => void;
  onDeleteRel: (relId: string) => void;
}

export function RelationshipLayer({
  relationships,
  cards,
  getCardCenter,
  setRelPathRef,
  setRelLabelRef,
  onUpdateRelLabel,
  onDeleteRel,
}: RelationshipLayerProps) {
  return (
    <svg
      className="absolute overflow-visible pointer-events-none"
      style={{ left: 0, top: 0, width: 1, height: 1 }}
    >
      {relationships.map((rel) => {
        const fromCard = cards.find((card) => card.id === rel.fromId);
        const toCard = cards.find((card) => card.id === rel.toId);
        if (!fromCard || !toCard) return null;

        const from = getCardCenter(fromCard);
        const to = getCardCenter(toCard);
        const { pathD, labelX, labelY } = relationLine(from.x, from.y, to.x, to.y);

        return (
          <g key={rel.id} className="pointer-events-none">
            <path
              ref={setRelPathRef(rel.id)}
              d={pathD}
              fill="none"
              stroke="var(--color-muted)"
              strokeWidth="2"
            />
            <RelationshipLabelEditor
              relId={rel.id}
              label={rel.label || ''}
              x={labelX}
              y={labelY}
              onUpdate={onUpdateRelLabel}
              onDelete={onDeleteRel}
              labelFoRef={setRelLabelRef(rel.id)}
            />
          </g>
        );
      })}
    </svg>
  );
}
