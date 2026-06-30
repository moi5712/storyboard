import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../../lib/cn';

export const DROPDOWN_PANEL_CLASS =
  'rounded-xl border border-border bg-surface py-1 shadow-elevated';

const VIEWPORT_PAD = 8;
const MENU_GAP = 4;

export { VIEWPORT_PAD, MENU_GAP };

export interface MenuScrollLayout {
  maxHeight?: number;
  scroll: boolean;
}

/** 選單在錨點下方展開：僅超出視窗可用空間時才限制高度並捲動 */
export function getMenuScrollBelowAnchor(
  anchorRect: DOMRect,
  menuHeight: number
): MenuScrollLayout {
  const spaceBelow = window.innerHeight - anchorRect.bottom - MENU_GAP - VIEWPORT_PAD;
  if (menuHeight <= spaceBelow) return { scroll: false };
  return { scroll: true, maxHeight: Math.max(spaceBelow, 64) };
}

export function menuScrollClass(layout: MenuScrollLayout): string {
  return layout.scroll ? 'min-h-0 overflow-y-auto' : '';
}

export function useMenuViewportScroll(
  open: boolean,
  anchorRef: React.RefObject<HTMLElement | null>,
  menuRef: React.RefObject<HTMLElement | null>,
  deps: React.DependencyList = []
): MenuScrollLayout {
  const [layout, setLayout] = useState<MenuScrollLayout>({ scroll: false });

  useLayoutEffect(() => {
    if (!open) {
      setLayout({ scroll: false });
      return;
    }
    const anchor = anchorRef.current?.getBoundingClientRect();
    const menu = menuRef.current?.getBoundingClientRect();
    if (!anchor || !menu) return;
    setLayout(getMenuScrollBelowAnchor(anchor, menu.height));
  }, [open, anchorRef, menuRef, ...deps]);

  return layout;
}

export function useMenuViewportScrollFromRect(
  open: boolean,
  anchorRect: DOMRect | null | undefined,
  menuRef: React.RefObject<HTMLElement | null>,
  deps: React.DependencyList = []
): MenuScrollLayout {
  const [layout, setLayout] = useState<MenuScrollLayout>({ scroll: false });

  useLayoutEffect(() => {
    if (!open || !anchorRect) {
      setLayout({ scroll: false });
      return;
    }
    const menu = menuRef.current?.getBoundingClientRect();
    if (!menu) return;
    setLayout(getMenuScrollBelowAnchor(anchorRect, menu.height));
  }, [open, anchorRect, menuRef, ...deps]);

  return layout;
}

export function useFixedMenuBelowAnchor(
  open: boolean,
  anchorRef: React.RefObject<HTMLElement | null>,
  {
    align = 'start',
    minWidth = 128,
    deps = [],
  }: {
    align?: 'start' | 'end';
    minWidth?: number;
    deps?: React.DependencyList;
  } = {}
) {
  const [menuPos, setMenuPos] = useState<{
    top: number;
    left: number;
    minWidth: number;
  } | null>(null);

  useLayoutEffect(() => {
    if (!open) {
      setMenuPos(null);
      return;
    }
    const rect = anchorRef.current?.getBoundingClientRect();
    if (!rect) return;
    const width = Math.max(rect.width, minWidth);
    setMenuPos({
      top: rect.bottom + MENU_GAP,
      left: align === 'end' ? rect.right - width : rect.left,
      minWidth: width,
    });
  }, [open, align, minWidth, anchorRef, ...deps]);

  return menuPos;
}

export function useDismissOnOutsidePointerDown(
  open: boolean,
  onClose: () => void,
  rootSelector = '[data-body-menu-root]'
) {
  useEffect(() => {
    if (!open) return;

    const onPointerDown = (e: PointerEvent) => {
      if ((e.target as Element).closest?.(rootSelector)) return;
      onClose();
    };

    document.addEventListener('pointerdown', onPointerDown, true);
    return () => document.removeEventListener('pointerdown', onPointerDown, true);
  }, [open, onClose, rootSelector]);
}

const EXCLUSIVE_COMBOBOX_OPEN_EVENT = 'ui-exclusive-combobox-open';

/** 同頁多個 combobox 選單互斥：點擊外部關閉，且同時只允許一個開啟 */
export function useExclusiveComboboxMenu(
  open: boolean,
  setOpen: (open: boolean) => void,
  rootRef: React.RefObject<HTMLElement | null>,
  portalRef?: React.RefObject<HTMLElement | null>
) {
  const instanceId = useId();
  const onClose = useCallback(() => setOpen(false), [setOpen]);

  useEffect(() => {
    if (!open) return;
    document.dispatchEvent(
      new CustomEvent(EXCLUSIVE_COMBOBOX_OPEN_EVENT, { detail: instanceId })
    );
  }, [open, instanceId]);

  useEffect(() => {
    const onSiblingOpen = (e: Event) => {
      if ((e as CustomEvent<string>).detail !== instanceId) onClose();
    };
    document.addEventListener(EXCLUSIVE_COMBOBOX_OPEN_EVENT, onSiblingOpen);
    return () => document.removeEventListener(EXCLUSIVE_COMBOBOX_OPEN_EVENT, onSiblingOpen);
  }, [instanceId, onClose]);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (rootRef.current?.contains(target)) return;
      if (portalRef?.current?.contains(target)) return;
      onClose();
    };

    document.addEventListener('pointerdown', onPointerDown, true);
    return () => document.removeEventListener('pointerdown', onPointerDown, true);
  }, [open, onClose, rootRef, portalRef]);
}

type PortalLayout = {
  left: number;
  top: number;
  transform: string;
  maxHeight?: number;
  scroll: boolean;
  width?: number;
};

export const MenuPanel = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  function MenuPanel({ className, children, ...props }, forwardedRef) {
    const innerRef = useRef<HTMLDivElement>(null);
    const ref = (forwardedRef ?? innerRef) as React.RefObject<HTMLDivElement>;

    useEffect(() => {
      const panel = ref.current;
      if (!panel) return;

      const getItems = () =>
        Array.from(panel.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)'));

      const handleKeyDown = (e: KeyboardEvent) => {
        const items = getItems();
        if (!items.length) return;
        const idx = items.indexOf(document.activeElement as HTMLButtonElement);

        if (e.key === 'ArrowDown') {
          e.preventDefault();
          (idx < items.length - 1 ? items[idx + 1] : items[0])?.focus();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          (idx > 0 ? items[idx - 1] : items[items.length - 1])?.focus();
        } else if (e.key === 'Enter' && idx >= 0) {
          e.preventDefault();
          items[idx]?.click();
        } else if (e.key === 'Home') {
          e.preventDefault();
          items[0]?.focus();
        } else if (e.key === 'End') {
          e.preventDefault();
          items[items.length - 1]?.focus();
        }
      };

      panel.addEventListener('keydown', handleKeyDown);
      return () => panel.removeEventListener('keydown', handleKeyDown);
    }, [ref]);

    return (
      <div ref={ref} role="menu" className={cn(DROPDOWN_PANEL_CLASS, className)} {...props}>
        {children}
      </div>
    );
  }
);

export const MenuItem = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement>>(
  function MenuItem({ className, children, ...props }, ref) {
    return (
      <button ref={ref} type="button" role="menuitem" tabIndex={-1} className={cn('ui-menu-item', className)} {...props}>
        {children}
      </button>
    );
  }
);

export interface AnchorDropdownProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger: React.ReactNode;
  children: React.ReactNode;
  /** 選單在 trigger 上方或下方 */
  placement?: 'top' | 'bottom';
  align?: 'start' | 'center' | 'end';
  panelClassName?: string;
  className?: string;
  /** 以 portal 渲染，避免 overflow 容器裁切或撐開捲動區 */
  portal?: boolean;
  /** portal 時選單寬度對齊 trigger（用於 Select 等全寬控制項） */
  matchAnchorWidth?: boolean;
}

function isInsideDropdown(
  target: Node,
  refs: { wrap: HTMLDivElement | null; panel: HTMLDivElement | null }
) {
  return refs.wrap?.contains(target) || refs.panel?.contains(target);
}

/** 錨定於 trigger 的簡易下拉（點外關閉） */
export function AnchorDropdown({
  open,
  onOpenChange,
  trigger,
  children,
  placement = 'bottom',
  align = 'start',
  panelClassName,
  className,
  portal = false,
  matchAnchorWidth = false,
}: AnchorDropdownProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [portalLayout, setPortalLayout] = useState<PortalLayout | null>(null);

  useLayoutEffect(() => {
    if (!open || !portal || !wrapRef.current || !panelRef.current) {
      if (!open) setPortalLayout(null);
      return;
    }

    const anchor = wrapRef.current.getBoundingClientRect();
    const menu = panelRef.current.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let left =
      align === 'end'
        ? anchor.right
        : align === 'center'
          ? anchor.left + anchor.width / 2
          : anchor.left;

    let top = placement === 'top' ? anchor.top - MENU_GAP : anchor.bottom + MENU_GAP;
    let transform =
      align === 'end'
        ? placement === 'top'
          ? 'translate(-100%, -100%)'
          : 'translate(-100%, 0)'
        : align === 'center'
          ? placement === 'top'
            ? 'translate(-50%, -100%)'
            : 'translate(-50%, 0)'
          : placement === 'top'
            ? 'translate(0, -100%)'
            : 'translate(0, 0)';

    let scroll = false;
    let maxHeight: number | undefined;

    if (align === 'center') {
      const halfW = menu.width / 2;
      if (left - halfW < VIEWPORT_PAD) left = VIEWPORT_PAD + halfW;
      if (left + halfW > vw - VIEWPORT_PAD) left = vw - VIEWPORT_PAD - halfW;
    } else if (align === 'end') {
      if (left - menu.width < VIEWPORT_PAD) left = VIEWPORT_PAD + menu.width;
    } else if (left + menu.width > vw - VIEWPORT_PAD) {
      left = vw - VIEWPORT_PAD - menu.width;
    }

    const spaceAbove = anchor.top - MENU_GAP - VIEWPORT_PAD;
    const spaceBelow = vh - anchor.bottom - MENU_GAP - VIEWPORT_PAD;

    if (placement === 'top') {
      if (menu.height > spaceAbove && spaceBelow > spaceAbove) {
        top = anchor.bottom + MENU_GAP;
        transform =
          align === 'end'
            ? 'translate(-100%, 0)'
            : align === 'center'
              ? 'translate(-50%, 0)'
              : 'translate(0, 0)';
        if (menu.height > spaceBelow) {
          maxHeight = spaceBelow;
          scroll = true;
        }
      } else if (menu.height > spaceAbove) {
        maxHeight = spaceAbove;
        scroll = true;
      }
    } else if (menu.height > spaceBelow) {
      maxHeight = spaceBelow;
      scroll = true;
    }

    setPortalLayout({ left, top, transform, maxHeight, scroll, width: matchAnchorWidth ? anchor.width : undefined });
  }, [open, portal, placement, align, children, matchAnchorWidth]);

  useEffect(() => {
    if (!open) return;

    let attached = false;
    const suppressUntil = Date.now() + 200;

    const dismissIfOutside = (e: Event) => {
      if (Date.now() < suppressUntil) return;
      const target = e.target as Node;
      if (isInsideDropdown(target, { wrap: wrapRef.current, panel: panelRef.current })) {
        return;
      }
      onOpenChange(false);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOpenChange(false);
    };

    const timer = window.setTimeout(() => {
      attached = true;
      document.addEventListener('pointerup', dismissIfOutside, true);
      window.addEventListener('keydown', onKeyDown);
    }, 0);

    return () => {
      clearTimeout(timer);
      if (attached) {
        document.removeEventListener('pointerup', dismissIfOutside, true);
        window.removeEventListener('keydown', onKeyDown);
      }
    };
  }, [open, onOpenChange]);

  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    if (!panel) return;
    const first = panel.querySelector<HTMLButtonElement>('[role="menuitem"]:not(:disabled)');
    first?.focus();
  }, [open, portalLayout]);

  const panelPosition =
    placement === 'top' ? 'bottom-full mb-2' : 'top-full mt-1';

  const panelAlign =
    align === 'end' ? 'right-0' : align === 'center' ? 'left-1/2 -translate-x-1/2' : 'left-0';

  const panel = open ? (
    <MenuPanel
      ref={panelRef}
      data-anchor-dropdown-menu
      data-no-pan
      className={cn(
        portal ? 'fixed z-[200] min-w-[10rem]' : cn('absolute z-20 min-w-[10rem]', panelPosition, panelAlign),
        portal && portalLayout?.scroll && 'overflow-y-auto',
        portal && !portalLayout?.scroll && 'overflow-hidden',
        panelClassName
      )}
      style={
        portal
          ? {
              left: portalLayout?.left ?? 0,
              top: portalLayout?.top ?? 0,
              transform: portalLayout?.transform ?? 'translate(-50%, -100%)',
              visibility: portalLayout ? 'visible' : 'hidden',
              maxHeight: portalLayout?.maxHeight,
              width: portalLayout?.width,
              minWidth: portalLayout?.width,
              pointerEvents: portalLayout ? 'auto' : 'none',
            }
          : undefined
      }
      onPointerDown={(e) => e.stopPropagation()}
    >
      {children}
    </MenuPanel>
  ) : null;

  return (
    <div ref={wrapRef} className={cn('relative inline-flex shrink-0 items-center', className)}>
      {trigger}
      {portal && panel ? createPortal(panel, document.body) : panel}
    </div>
  );
}
