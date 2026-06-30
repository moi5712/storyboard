import React from 'react';
import { cn } from '../../lib/cn';

export interface TagSelectItem {
  id: string;
  label: string;
  /** 左側圓點色（角色頭像色等） */
  dotColor?: string;
}

export interface TagSelectListProps {
  items: TagSelectItem[];
  selected: string[];
  onToggle: (id: string) => void;
  className?: string;
}

/** 多選切換列表：選中僅靠背景區分，無額外標籤文字 */
export function TagSelectList({
  items,
  selected,
  onToggle,
  className,
}: TagSelectListProps) {
  if (items.length === 0) return null;

  return (
    <div className={cn('flex flex-col gap-0.5', className)}>
      {items.map((item) => {
        const isSelected = selected.includes(item.id);
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onToggle(item.id)}
            className={cn(
              'w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-left text-xs min-w-0',
              isSelected
                ? 'bg-accent-soft text-accent-foreground font-medium'
                : 'text-foreground-secondary hover:bg-surface-muted hover:text-foreground'
            )}
          >
            {item.dotColor && (
              <span
                className="size-2 shrink-0 rounded-full"
                style={{ backgroundColor: item.dotColor }}
              />
            )}
            <span className="truncate">{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export interface TagSelectSectionProps {
  title: string;
  items: TagSelectItem[];
  selected: string[];
  onToggle: (id: string) => void;
}

export function TagSelectSection({ title, items, selected, onToggle }: TagSelectSectionProps) {
  if (items.length === 0) return null;

  return (
    <div className="space-y-2">
      <p className="ui-label">{title}</p>
      <TagSelectList items={items} selected={selected} onToggle={onToggle} />
    </div>
  );
}
