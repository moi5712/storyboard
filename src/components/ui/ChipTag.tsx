import React from 'react';
import { X } from 'lucide-react';
import { cn } from '../../lib/cn';

export const chipInlineInputClass =
  'flex-1 min-w-0 border-0 bg-transparent py-0.5 text-xs text-foreground outline-none placeholder:text-muted cursor-text';

export interface ChipTagProps {
  label: string;
  dotColor?: string;
  onRemove: () => void;
  onLabelClick?: () => void;
  onLabelDoubleClick?: () => void;
  active?: boolean;
  className?: string;
}

export function ChipTag({
  label,
  dotColor,
  onRemove,
  onLabelClick,
  onLabelDoubleClick,
  active,
  className,
}: ChipTagProps) {
  const labelClass = 'min-w-0 truncate';
  return (
    <span
      className={cn(
        'inline-flex max-w-full min-w-0 items-center gap-0.5 rounded-md bg-surface py-0.5 pl-2 pr-0.5 text-xs font-medium text-foreground',
        active && 'ring-1 ring-border',
        className
      )}
    >
      {dotColor && (
        <span
          className="size-2 shrink-0 rounded-full"
          style={{ backgroundColor: dotColor }}
          aria-hidden
        />
      )}
      {onLabelClick || onLabelDoubleClick ? (
        <button
          type="button"
          onClick={onLabelClick}
          onDoubleClick={(e) => {
            e.preventDefault();
            onLabelDoubleClick?.();
          }}
          className={cn(labelClass, 'text-left hover:opacity-80')}
          title={onLabelDoubleClick ? `${label}（雙擊開啟）` : label}
        >
          {label}
        </button>
      ) : (
        <span className={labelClass}>{label}</span>
      )}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onRemove();
        }}
        className="inline-flex size-5 shrink-0 items-center justify-center rounded text-muted hover:text-foreground"
        aria-label={`移除 ${label}`}
      >
        <X size={12} />
      </button>
    </span>
  );
}

export const ChipInputShell = React.forwardRef<
  HTMLDivElement,
  {
    children: React.ReactNode;
    className?: string;
    onClick?: () => void;
  }
>(function ChipInputShell({ children, className, onClick }, ref) {
  return (
    <div
      ref={ref}
      className={cn(
        'flex min-h-[38px] flex-wrap items-center gap-1.5 rounded-lg bg-surface-muted px-2 py-1.5 focus-within:outline-none cursor-text',
        className
      )}
      onClick={onClick}
    >
      {children}
    </div>
  );
});
