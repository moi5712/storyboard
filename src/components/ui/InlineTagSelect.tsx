import React, { forwardRef } from 'react';
import { cn } from '../../lib/cn';
import { PlotLinkTagIcon } from './PlotLinkTagIcon';

export const INLINE_TAG_ROW_CLASS =
  'inline-flex min-w-0 max-w-full flex-wrap items-center gap-x-1 gap-y-0.5 text-xs leading-snug';

export interface InlineTagSelectItem {
  id: string;
  label: string;
}

export const InlineTagSelectAddButton = forwardRef<
  HTMLButtonElement,
  {
    open?: boolean;
    onClick?: () => void;
    icon?: React.ReactNode;
    emptyLabel?: string;
    showEmptyLabel?: boolean;
    className?: string;
    'aria-label'?: string;
  }
>(function InlineTagSelectAddButton(
  {
    open,
    onClick,
    icon,
    emptyLabel,
    showEmptyLabel = true,
    className,
    'aria-label': ariaLabel,
  },
  ref
) {
  return (
    <button
      ref={ref}
      type="button"
      aria-expanded={open}
      aria-label={ariaLabel ?? emptyLabel ?? '新增'}
      onClick={onClick}
      className={cn('inline-flex shrink-0 items-center gap-1 text-muted', className)}
    >
      {icon ?? <PlotLinkTagIcon size={12} />}
      {showEmptyLabel && emptyLabel ? <span>{emptyLabel}</span> : null}
    </button>
  );
});

export function InlineTagSelectTag({
  label,
  onRemove,
  className,
}: {
  label: string;
  onRemove: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onRemove();
      }}
      className={cn(
        'min-w-0 truncate text-foreground-secondary hover:text-muted hover:line-through',
        className
      )}
      aria-label={`移除 ${label}`}
    >
      {label}
    </button>
  );
}

export interface InlineTagSelectProps {
  items: InlineTagSelectItem[];
  onRemove: (id: string) => void;
  addTrigger: React.ReactNode;
  className?: string;
}

/** 實心圖示 + 無底純文字標籤列（與關聯劇情標籤列同款） */
export function InlineTagSelect({ items, onRemove, addTrigger, className }: InlineTagSelectProps) {
  return (
    <div className={cn(INLINE_TAG_ROW_CLASS, className)}>
      {addTrigger}
      {items.map((item) => (
        <InlineTagSelectTag
          key={item.id}
          label={item.label}
          onRemove={() => onRemove(item.id)}
        />
      ))}
    </div>
  );
}
