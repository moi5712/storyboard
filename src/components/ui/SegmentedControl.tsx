import React from 'react';
import { cn } from '../../lib/cn';

export interface SegmentedControlProps {
  className?: string;
  children: React.ReactNode;
  /** 主導覽用 nav，區域切換用 div */
  as?: 'nav' | 'div';
  /** inline：橫向 pill；grid：四欄等寬（不疊加 ui-segmented） */
  variant?: 'inline' | 'grid';
  'aria-label'?: string;
}

export function SegmentedControl({
  className,
  children,
  as = 'div',
  variant = 'inline',
  'aria-label': ariaLabel,
}: SegmentedControlProps) {
  const Tag = as;
  return (
    <Tag
      className={cn(
        variant === 'grid' ? 'ui-segmented-grid-4 w-full' : 'ui-segmented',
        className
      )}
      aria-label={ariaLabel}
      role={as === 'div' ? 'group' : undefined}
    >
      {children}
    </Tag>
  );
}

export interface SegmentedItemProps {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
  /** nav 內的項目用 aria-current="page"，一般切換用 aria-pressed */
  isNav?: boolean;
}

export function SegmentedItem({ active, onClick, children, className, isNav }: SegmentedItemProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={isNav ? undefined : active}
      aria-current={isNav && active ? 'page' : undefined}
      className={cn('transition-none', active ? 'ui-segmented-item-active' : 'ui-segmented-item', className)}
    >
      {children}
    </button>
  );
}
