import React, { useEffect, useRef } from 'react';
import { cn } from '../../lib/cn';

function useInitialFocus<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, []);
  return ref;
}

export interface ModalOverlayProps extends React.HTMLAttributes<HTMLDivElement> {
  /** 提供後啟用 Esc 關閉與點擊遮罩關閉 */
  onClose?: () => void;
  closeOnBackdrop?: boolean;
}

export function ModalOverlay({
  className,
  children,
  onClose,
  closeOnBackdrop = true,
  onClick,
  ...props
}: ModalOverlayProps) {
  useEffect(() => {
    if (!onClose) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

  return (
    <div
      className={cn('ui-modal-overlay', className)}
      onClick={(e) => {
        onClick?.(e);
        if (onClose && closeOnBackdrop && e.target === e.currentTarget) onClose();
      }}
      {...props}
    >
      {children}
    </div>
  );
}

export function ModalBox({ className, children, role = 'dialog', ...props }: React.HTMLAttributes<HTMLDivElement>) {
  const ref = useInitialFocus<HTMLDivElement>();
  return (
    <div ref={ref} tabIndex={-1} role={role} aria-modal="true" className={cn('ui-modal', className)} {...props}>
      {children}
    </div>
  );
}

export function ModalContent({ className, children, role = 'dialog', ...props }: React.HTMLAttributes<HTMLDivElement>) {
  const ref = useInitialFocus<HTMLDivElement>();
  return (
    <div ref={ref} tabIndex={-1} role={role} aria-modal="true" className={cn('ui-modal-lg', className)} {...props}>
      {children}
    </div>
  );
}

export function ModalHeader({ className, children, ...props }: React.HTMLAttributes<HTMLElement>) {
  return (
    <header
      className={cn(
        'flex items-center justify-between px-6 py-4 border-b border-border',
        className
      )}
      {...props}
    >
      {children}
    </header>
  );
}

export function ModalFooter({ className, children, ...props }: React.HTMLAttributes<HTMLElement>) {
  return (
    <footer
      className={cn(
        'flex items-center justify-end gap-3 px-6 py-4 border-t border-border',
        className
      )}
      {...props}
    >
      {children}
    </footer>
  );
}
