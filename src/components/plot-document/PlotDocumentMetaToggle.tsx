import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../lib/cn';

export interface PlotDocumentMetaToggleProps {
  open: boolean;
  onToggle: () => void;
  className?: string;
}

/** 文稿視圖「卡片資訊」切換按鈕（標題列右側，展開／收合同一位置） */
export function PlotDocumentMetaToggle({ open, onToggle, className }: PlotDocumentMetaToggleProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      aria-label={open ? '收起卡片資訊' : '開啟卡片資訊'}
      title={open ? '收起卡片資訊' : '卡片資訊'}
      className={cn(
        'inline-flex h-7 shrink-0 items-center gap-1 rounded-md px-2 text-xs',
        'text-muted hover:bg-surface-hover hover:text-foreground',
        open && 'bg-surface-muted/60 text-foreground-secondary',
        className
      )}
    >
      {open ? (
        <ChevronRight size={14} strokeWidth={2} className="shrink-0" />
      ) : (
        <ChevronLeft size={14} strokeWidth={2} className="shrink-0" />
      )}
      <span className="font-medium leading-none">資訊</span>
    </button>
  );
}
