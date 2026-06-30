import React, { useRef } from 'react';
import { cn } from '../../lib/cn';
import {
  MenuItem,
  MenuPanel,
  menuScrollClass,
  useDismissOnOutsidePointerDown,
  useFixedMenuBelowAnchor,
  useMenuViewportScroll,
} from './menu';

export const INLINE_PRESET_PICKER_BUTTON_CLASS =
  'inline-flex max-w-full items-center rounded-md bg-transparent px-2 py-0.5 text-xs font-semibold hover:bg-surface-hover';

export interface InlinePresetPickerProps {
  /** 按鈕顯示文字（已格式化） */
  display: string;
  isPlaceholder?: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** 覆寫預設的 toggle 行為（例如互斥開啟、無選項時不開） */
  onTriggerClick?: () => void;
  align?: 'start' | 'end';
  minMenuWidth?: number;
  className?: string;
  title?: string;
  menuZIndex?: number;
  /** 簡單字串選項；與 children 擇一 */
  options?: readonly string[];
  selectedValue?: string;
  onSelect?: (value: string) => void;
  getLabel?: (value: string) => string;
  children?: React.ReactNode;
  scrollDeps?: React.DependencyList;
}

/** 正文編輯器風格：膠囊按鈕 + 固定定位下拉選單 */
export function InlinePresetPicker({
  display,
  isPlaceholder = false,
  open,
  onOpenChange,
  onTriggerClick,
  align = 'start',
  minMenuWidth = 128,
  className,
  title,
  menuZIndex = 100,
  options,
  selectedValue = '',
  onSelect,
  getLabel,
  children,
  scrollDeps = [],
}: InlinePresetPickerProps) {
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuPos = useFixedMenuBelowAnchor(open, btnRef, {
    align,
    minWidth: minMenuWidth,
    deps: scrollDeps,
  });
  const scrollLayout = useMenuViewportScroll(open, btnRef, menuRef, scrollDeps);

  useDismissOnOutsidePointerDown(open, () => onOpenChange(false));

  const menuContent =
    children ??
    options?.map((option) => (
      <MenuItem
        key={option}
        className={cn(selectedValue === option && 'bg-surface-muted font-semibold')}
        onClick={() => {
          onSelect?.(option);
          onOpenChange(false);
        }}
      >
        {getLabel?.(option) ?? option}
      </MenuItem>
    ));

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        data-body-menu-root
        title={title}
        onClick={onTriggerClick ?? (() => onOpenChange(!open))}
        className={cn(
          INLINE_PRESET_PICKER_BUTTON_CLASS,
          isPlaceholder ? 'text-muted' : 'text-foreground',
          className
        )}
      >
        <span className="truncate">{display}</span>
      </button>
      {open && menuPos && menuContent && (
        <div
          data-body-menu-root
          className="fixed"
          style={{
            top: menuPos.top,
            left: menuPos.left,
            minWidth: menuPos.minWidth,
            zIndex: menuZIndex,
          }}
        >
          <MenuPanel
            ref={menuRef}
            className={cn('shadow-elevated', menuScrollClass(scrollLayout))}
            style={scrollLayout.maxHeight ? { maxHeight: scrollLayout.maxHeight } : undefined}
          >
            {menuContent}
          </MenuPanel>
        </div>
      )}
    </>
  );
}

export function MenuSectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted">
      {children}
    </div>
  );
}
