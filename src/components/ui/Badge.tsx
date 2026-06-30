import React from 'react';
import { cn } from '../../lib/cn';

export type BadgeVariant = 'default' | 'accent';

export function Badge({
  variant = 'default',
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { variant?: BadgeVariant }) {
  return (
    <span
      className={cn(variant === 'accent' ? 'ui-badge-accent' : 'ui-badge', className)}
      {...props}
    >
      {children}
    </span>
  );
}

export function Tag({ className, children, ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span className={cn('ui-tag', className)} {...props}>
      {children}
    </span>
  );
}

export function FilterPill({
  active,
  className,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button type="button" className={cn(active ? 'ui-pill-active' : 'ui-pill', className)} {...props}>
      {children}
    </button>
  );
}
