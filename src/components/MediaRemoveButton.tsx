import React from 'react';
import { X } from 'lucide-react';

/** 頭像 / 封面右上角的圓形移除鈕（無 hover 底色動畫） */
export function MediaRemoveButton({
  'aria-label': ariaLabel,
  onClick,
}: {
  'aria-label': string;
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
}) {
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      onClick={onClick}
      className="absolute -right-1 -top-1 flex size-6 items-center justify-center rounded-full border border-border bg-surface text-muted shadow-card transition-none hover:text-foreground"
    >
      <X size={12} aria-hidden />
    </button>
  );
}
