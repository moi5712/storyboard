import React from 'react';
import { cn } from '../../lib/cn';

export type CardVariant = 'default' | 'interactive' | 'muted' | 'selected' | 'inset';

const variantClass: Record<CardVariant, string> = {
  default: 'ui-card',
  interactive: 'ui-card-interactive',
  muted: 'ui-card-muted',
  selected: 'ui-card-selected',
  inset: 'ui-card-inset',
};

export interface CardProps extends React.HTMLAttributes<HTMLElement> {
  variant?: CardVariant;
  padding?: 'none' | 'md' | 'lg';
  /** 語意標籤；可點擊但非 button 時自動補 role/tabIndex/鍵盤操作 */
  as?: 'div' | 'article' | 'section' | 'li';
  children?: React.ReactNode;
}

const paddingClass = {
  none: '',
  md: 'p-5',
  lg: 'p-6',
};

export function Card({
  variant = 'default',
  padding = 'none',
  as: Tag = 'div',
  className,
  children,
  onClick,
  onKeyDown,
  role,
  tabIndex,
  ...props
}: CardProps) {
  const isClickable = !!onClick;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(e);
    if (isClickable && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      e.currentTarget.click();
    }
  };

  return (
    <Tag
      className={cn(variantClass[variant], paddingClass[padding], className)}
      onClick={onClick}
      onKeyDown={handleKeyDown}
      role={role ?? (isClickable ? 'button' : undefined)}
      tabIndex={tabIndex ?? (isClickable ? 0 : undefined)}
      {...props}
    >
      {children}
    </Tag>
  );
}

export function Panel({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('ui-toolbar', className)} {...props}>
      {children}
    </div>
  );
}

export function Sidebar({ className, children, ...props }: React.HTMLAttributes<HTMLElement>) {
  return (
    <aside className={cn('ui-sidebar', className)} {...props}>
      {children}
    </aside>
  );
}

export function Divider({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('ui-divider', className)} {...props} />;
}

export interface EmptyStateProps extends React.HTMLAttributes<HTMLDivElement> {
  icon?: React.ReactNode;
  title?: string;
  hint?: string;
  /** 淡色背景（如首頁） */
  tinted?: boolean;
}

export function EmptyState({
  className,
  icon,
  title,
  hint,
  tinted,
  children,
  ...props
}: EmptyStateProps) {
  const hasStructuredContent = icon || title || hint;

  return (
    <div
      className={cn(
        'ui-empty flex flex-col items-center justify-center gap-2 py-20 text-center',
        tinted && 'bg-surface-muted/50',
        className
      )}
      role="status"
      {...props}
    >
      {hasStructuredContent ? (
        <>
          {icon}
          {title && <p className="text-sm text-foreground-secondary">{title}</p>}
          {hint && <p className="text-xs text-muted">{hint}</p>}
        </>
      ) : (
        children
      )}
    </div>
  );
}
