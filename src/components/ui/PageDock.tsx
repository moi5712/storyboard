import React, { memo } from 'react';
import { cn } from '../../lib/cn';

export interface PageDockProps {
  left?: React.ReactNode;
  center?: React.ReactNode;
  right?: React.ReactNode;
  className?: string;
  'aria-label'?: string;
}

function PageDockInner({
  left,
  center,
  right,
  className,
  'aria-label': ariaLabel = '頁面工具列',
}: PageDockProps) {
  const showDividers = Boolean(left && center && right);

  return (
    <div
      role="toolbar"
      aria-label={ariaLabel}
      data-page-dock
      className={cn(
        'ui-dock ui-dock-scroll pointer-events-auto fixed bottom-4 left-1/2 z-30 flex w-max max-w-[calc(100vw-1rem)] -translate-x-1/2 flex-nowrap items-center gap-2 overflow-x-auto overflow-y-hidden rounded-xl border border-border bg-surface px-3 shadow-elevated',
        className
      )}
    >
      {left && (
        <div className="pointer-events-auto flex shrink-0 items-center gap-2">{left}</div>
      )}
      {showDividers && left && (
        <span className="ui-dock-divider w-px shrink-0 bg-border" aria-hidden />
      )}
      {center && (
        <div className="pointer-events-auto flex shrink-0 items-center gap-2">{center}</div>
      )}
      {showDividers && center && right && (
        <span className="ui-dock-divider w-px shrink-0 bg-border" aria-hidden />
      )}
      {right && (
        <div className="pointer-events-auto flex shrink-0 items-center gap-2">{right}</div>
      )}
    </div>
  );
}

export const PageDock = memo(PageDockInner);
