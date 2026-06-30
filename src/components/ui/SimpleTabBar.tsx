import React from 'react';
import { cn } from '../../lib/cn';

export interface SimpleTabBarProps<T extends string> {
  items: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  'aria-label'?: string;
  className?: string;
}

/** 簡潔底線分頁：無背景軌道，選中項 accent 底線 */
export function SimpleTabBar<T extends string>({
  items,
  value,
  onChange,
  'aria-label': ariaLabel = '分頁',
  className,
}: SimpleTabBarProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn('ui-simple-tabs', className)}
    >
      {items.map(({ value: v, label }) => {
        const active = value === v;
        return (
          <button
            key={v}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(v)}
            className={cn('ui-simple-tab', active ? 'ui-simple-tab-active' : 'ui-simple-tab-inactive')}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
