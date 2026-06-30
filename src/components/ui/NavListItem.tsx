import React from 'react';
import { cn } from '../../lib/cn';

export interface NavListItemProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  trailing?: React.ReactNode;
}

export function NavListItem({
  active,
  trailing,
  className,
  children,
  ...props
}: NavListItemProps) {
  return (
    <button
      type="button"
      aria-current={active ? 'true' : undefined}
      className={cn(
        'ui-nav-list-item',
        active && 'ui-nav-list-item-active',
        className
      )}
      {...props}
    >
      <span className="truncate">{children}</span>
      {trailing != null && (
        <span className="shrink-0 text-xs text-muted">{trailing}</span>
      )}
    </button>
  );
}
