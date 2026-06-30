import React, { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronRight } from 'lucide-react';

import type { TemplateStage } from '../../types';
import { cn } from '../../lib/cn';
import { useDismissOnOutsideClick } from '../../hooks/useDismissOnOutsideClick';

import { Button, type ButtonVariant } from './Button';
import { DROPDOWN_PANEL_CLASS } from './menu';

const VIEWPORT_PAD = 8;
const MENU_GAP = 4;
const EMPTY_EXISTING_PLOT_CARDS: ExistingPlotCardOption[] = [];

type MenuLayout = {
  left: number;
  top: number;
  transform: string;
  maxHeight?: number;
  scroll: boolean;
};

type SubmenuLayout = {
  left: number;
  top: number;
  maxHeight: number;
  scroll: boolean;
};

export type ExistingPlotCardOption = { id: string; title: string };

interface StageAddDropdownProps {
  stages: TemplateStage[];
  /** @deprecated 請改用 onSelectNew */
  onSelect?: (stageId: string) => void;
  onSelectNew?: (stageId: string) => void;
  existingPlotCards?: ExistingPlotCardOption[];
  onSelectExisting?: (cardId: string, stageId: string) => void;
  /** 欄位標題用：新建與加入已有皆直接指定此階段 */
  fixedStageId?: string;
  buttonLabel?: string;
  triggerClassName?: string;
  /** dock 模式 trigger 按鈕樣式；預設依 mode／開合狀態切換 */
  triggerVariant?: ButtonVariant;
  variant?: 'dock' | 'column';
  /** new：只新建；existing：只加入已有；all：合併（欄位標題用） */
  mode?: 'new' | 'existing' | 'all';
  /** 受控開關（畫布 dock 與其他面板互斥時使用） */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** 填滿父層寬度（側欄 grid 等） */
  fullWidth?: boolean;
  className?: string;
}

function menuLayoutEqual(a: MenuLayout | null, b: MenuLayout): boolean {
  if (!a) return false;
  return (
    a.left === b.left &&
    a.top === b.top &&
    a.transform === b.transform &&
    a.maxHeight === b.maxHeight &&
    a.scroll === b.scroll
  );
}

function submenuLayoutEqual(a: SubmenuLayout | null, b: SubmenuLayout): boolean {
  if (!a) return false;
  return (
    a.left === b.left &&
    a.top === b.top &&
    a.maxHeight === b.maxHeight &&
    a.scroll === b.scroll
  );
}

/** Dock / 欄位用：新建場景，或加入已有情節卡 */
function StageAddDropdownInner({
  stages,
  onSelect,
  onSelectNew,
  existingPlotCards = EMPTY_EXISTING_PLOT_CARDS,
  onSelectExisting,
  fixedStageId,
  buttonLabel,
  triggerClassName,
  triggerVariant,
  variant = 'dock',
  mode = 'new',
  open: controlledOpen,
  onOpenChange,
  fullWidth = false,
  className,
}: StageAddDropdownProps) {
  const handleSelectNew = onSelectNew ?? onSelect;
  const resolvedLabel =
    buttonLabel ??
    (mode === 'existing'
      ? variant === 'column'
        ? '加入'
        : '加入情節卡'
      : '+ 新增情節');
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : uncontrolledOpen;
  const onOpenChangeRef = useRef(onOpenChange);
  onOpenChangeRef.current = onOpenChange;
  const setOpen = useCallback(
    (next: boolean) => {
      if (!isControlled) setUncontrolledOpen(next);
      onOpenChangeRef.current?.(next);
    },
    [isControlled]
  );
  const [hoverCardId, setHoverCardId] = useState<string | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const submenuRef = useRef<HTMLDivElement>(null);
  const hoverCardRef = useRef<HTMLButtonElement | null>(null);
  const closeSubmenuTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [menuLayout, setMenuLayout] = useState<MenuLayout | null>(null);
  const [submenuLayout, setSubmenuLayout] = useState<SubmenuLayout | null>(null);

  const existingPlotCardsKey = existingPlotCards.map((c) => c.id).join('\0');
  const stagesKey = stages.map((s) => s.id).join('\0');

  const showExisting =
    (mode === 'existing' || mode === 'all') &&
    existingPlotCards.length > 0 &&
    Boolean(onSelectExisting);
  const showNew = (mode === 'new' || mode === 'all') && Boolean(handleSelectNew);
  const useSimpleColumnTrigger =
    variant === 'column' && fixedStageId && mode === 'new' && !showExisting;
  const dockDisabled = mode === 'existing' && existingPlotCards.length === 0;

  useLayoutEffect(() => {
    if (!open || !wrapRef.current || !menuRef.current) {
      if (!open) setMenuLayout(null);
      return;
    }

    const anchor = wrapRef.current.getBoundingClientRect();
    const menu = menuRef.current.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let left = anchor.left + anchor.width / 2;
    let top = anchor.top - MENU_GAP;
    let transform = 'translate(-50%, -100%)';
    let scroll = false;
    let maxHeight: number | undefined;

    const halfW = menu.width / 2;
    if (left - halfW < VIEWPORT_PAD) left = VIEWPORT_PAD + halfW;
    if (left + halfW > vw - VIEWPORT_PAD) left = vw - VIEWPORT_PAD - halfW;

    const spaceAbove = anchor.top - MENU_GAP - VIEWPORT_PAD;
    const spaceBelow = vh - anchor.bottom - MENU_GAP - VIEWPORT_PAD;

    if (menu.height > spaceAbove && spaceBelow > spaceAbove) {
      top = anchor.bottom + MENU_GAP;
      transform = 'translate(-50%, 0)';
      if (menu.height > spaceBelow) {
        maxHeight = spaceBelow;
        scroll = true;
      }
    } else if (menu.height > spaceAbove) {
      maxHeight = spaceAbove;
      scroll = true;
    }

    const nextLayout = { left, top, transform, maxHeight, scroll };
    setMenuLayout((prev) => (menuLayoutEqual(prev, nextLayout) ? prev : nextLayout));
  }, [open, stagesKey, existingPlotCardsKey, fixedStageId, mode]);

  useLayoutEffect(() => {
    if (!open || !hoverCardId || fixedStageId || !hoverCardRef.current || !submenuRef.current) {
      if (!hoverCardId) setSubmenuLayout(null);
      return;
    }

    const itemRect = hoverCardRef.current.getBoundingClientRect();
    const sub = submenuRef.current.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let left = itemRect.right + MENU_GAP;
    if (left + sub.width > vw - VIEWPORT_PAD) {
      left = itemRect.left - MENU_GAP - sub.width;
    }
    if (left < VIEWPORT_PAD) left = VIEWPORT_PAD;

    let top = itemRect.top;
    let scroll = false;
    let maxHeight = vh - VIEWPORT_PAD * 2;
    if (top + sub.height > vh - VIEWPORT_PAD) {
      maxHeight = vh - VIEWPORT_PAD - top;
      scroll = sub.height > maxHeight;
      if (top < VIEWPORT_PAD) {
        top = VIEWPORT_PAD;
        maxHeight = vh - VIEWPORT_PAD * 2;
      }
    }

    const nextLayout = { left, top, maxHeight, scroll };
    setSubmenuLayout((prev) => (submenuLayoutEqual(prev, nextLayout) ? prev : nextLayout));
  }, [open, hoverCardId, fixedStageId, stagesKey]);

  const dismissMenu = useCallback(() => {
    setOpen(false);
    setHoverCardId(null);
  }, [setOpen]);

  useDismissOnOutsideClick(
    dismissMenu,
    () => [wrapRef.current, menuRef.current, submenuRef.current],
    open
  );

  useEffect(
    () => () => {
      if (closeSubmenuTimerRef.current) clearTimeout(closeSubmenuTimerRef.current);
    },
    []
  );

  const openCardSubmenu = (cardId: string, el: HTMLButtonElement | null) => {
    if (fixedStageId) return;
    if (closeSubmenuTimerRef.current) {
      clearTimeout(closeSubmenuTimerRef.current);
      closeSubmenuTimerRef.current = null;
    }
    hoverCardRef.current = el;
    setHoverCardId(cardId);
  };

  const scheduleCloseSubmenu = () => {
    closeSubmenuTimerRef.current = setTimeout(() => {
      setHoverCardId(null);
      hoverCardRef.current = null;
    }, 160);
  };

  const closeAll = () => {
    setOpen(false);
    setHoverCardId(null);
  };

  const handleNew = (stageId: string) => {
    handleSelectNew?.(stageId);
    closeAll();
  };

  const handleExisting = (cardId: string, stageId: string) => {
    onSelectExisting?.(cardId, stageId);
    closeAll();
  };

  const stopTriggerPointer = (e: React.PointerEvent) => {
    e.stopPropagation();
  };

  const runMenuAction = (action: () => void) => (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    action();
  };

  const trigger =
    useSimpleColumnTrigger ? (
      <button
        type="button"
        data-no-pan
        onPointerDown={stopTriggerPointer}
        onClick={() => handleSelectNew?.(fixedStageId!)}
        className="shrink-0 py-1.5 px-2.5 text-xs text-muted hover:text-foreground border border-dashed border-border hover:border-border-strong rounded-lg transition-none whitespace-nowrap"
      >
        {resolvedLabel}
      </button>
    ) : variant === 'column' ? (
      <button
        type="button"
        data-no-pan
        disabled={dockDisabled}
        onPointerDown={stopTriggerPointer}
        onClick={(e) => {
          e.stopPropagation();
          if (dockDisabled) return;
          setOpen(!open);
        }}
        className={cn(
          'shrink-0 py-1.5 px-2.5 text-xs text-muted hover:text-foreground border border-dashed border-border hover:border-border-strong rounded-lg transition-none whitespace-nowrap disabled:opacity-40 disabled:pointer-events-none',
          triggerClassName
        )}
      >
        {resolvedLabel}
      </button>
    ) : (
      <Button
        size="sm"
        variant={
          triggerVariant ??
          (mode === 'existing' ? 'secondary' : open ? 'primary' : 'secondary')
        }
        disabled={dockDisabled}
        className={triggerClassName}
        onPointerDown={stopTriggerPointer}
        onClick={(e) => {
          e.stopPropagation();
          if (dockDisabled) return;
          setOpen(!open);
        }}
      >
        {resolvedLabel}
      </Button>
    );

  return (
    <div
      ref={wrapRef}
      className={cn(
        'relative min-w-0',
        fullWidth ? 'flex w-full' : 'inline-flex shrink-0',
        className
      )}
    >
      {trigger}
      {open &&
        createPortal(
          <>
            <div
              ref={menuRef}
              data-stage-add-menu
              data-no-pan
              className={`fixed z-[200] min-w-[11rem] ${DROPDOWN_PANEL_CLASS} ${
                menuLayout?.scroll ? 'overflow-y-auto' : 'overflow-hidden'
              }`}
              style={{
                left: menuLayout?.left ?? 0,
                top: menuLayout?.top ?? 0,
                transform: menuLayout?.transform ?? 'translate(-50%, -100%)',
                visibility: menuLayout ? 'visible' : 'hidden',
                maxHeight: menuLayout?.maxHeight,
                pointerEvents: menuLayout ? 'auto' : 'none',
              }}
              onPointerDown={(e) => e.stopPropagation()}
            >
              {showNew && (
                <>
                  {mode === 'all' && (
                    <div className="px-3 py-1.5 text-[10px] font-medium uppercase tracking-wider text-muted">
                      新建情節
                    </div>
                  )}
                  {fixedStageId ? (
                    <button
                      type="button"
                      className="ui-menu-item"
                      onPointerDown={runMenuAction(() => handleNew(fixedStageId))}
                    >
                      新增情節
                    </button>
                  ) : (
                    stages.map((stage) => (
                      <button
                        key={stage.id}
                        type="button"
                        title={stage.nameEn}
                        className="ui-menu-item"
                        onPointerDown={runMenuAction(() => handleNew(stage.id))}
                      >
                        {stage.name}
                      </button>
                    ))
                  )}
                </>
              )}

              {showExisting && (
                <>
                  {showNew && mode === 'all' && (
                    <div className="my-1 border-t border-border" role="separator" />
                  )}
                  {mode === 'all' && (
                    <div className="px-3 py-1.5 text-[10px] font-medium uppercase tracking-wider text-muted">
                      加入已有情節卡
                    </div>
                  )}
                  {existingPlotCards.map((card) =>
                  fixedStageId ? (
                    <button
                      key={card.id}
                      type="button"
                      className="ui-menu-item truncate"
                      title={card.title}
                      onPointerDown={runMenuAction(() => handleExisting(card.id, fixedStageId))}
                    >
                      {card.title}
                    </button>
                  ) : (
                    <div
                      key={card.id}
                      onMouseEnter={(e) =>
                        openCardSubmenu(card.id, e.currentTarget.querySelector('button'))
                      }
                      onMouseLeave={scheduleCloseSubmenu}
                    >
                      <button
                        type="button"
                        className="ui-menu-item-row"
                        onPointerDown={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          openCardSubmenu(card.id, e.currentTarget);
                        }}
                      >
                        <span className="truncate">{card.title}</span>
                        <ChevronRight size={14} className="shrink-0 text-muted" />
                      </button>
                    </div>
                  )
                  )}
                </>
              )}
            </div>

            {!fixedStageId &&
              hoverCardId &&
              createPortal(
                <div
                  ref={submenuRef}
                  data-stage-add-menu
                  data-no-pan
                  className={`fixed z-[210] min-w-[10rem] ${DROPDOWN_PANEL_CLASS} ${
                    submenuLayout?.scroll ? 'overflow-y-auto' : 'overflow-hidden'
                  }`}
                  style={{
                    left: submenuLayout?.left ?? -9999,
                    top: submenuLayout?.top ?? -9999,
                    visibility: submenuLayout ? 'visible' : 'hidden',
                    maxHeight: submenuLayout?.maxHeight,
                    pointerEvents: submenuLayout ? 'auto' : 'none',
                  }}
                  onPointerDown={(e) => e.stopPropagation()}
                  onMouseEnter={() => {
                    if (closeSubmenuTimerRef.current) {
                      clearTimeout(closeSubmenuTimerRef.current);
                      closeSubmenuTimerRef.current = null;
                    }
                  }}
                  onMouseLeave={scheduleCloseSubmenu}
                >
                  {stages.map((stage) => (
                    <button
                      key={stage.id}
                      type="button"
                      title={stage.nameEn}
                      className="ui-menu-item"
                      onPointerDown={runMenuAction(() => handleExisting(hoverCardId, stage.id))}
                    >
                      {stage.name}
                    </button>
                  ))}
                </div>,
                document.body
              )}
          </>,
          document.body
        )}
    </div>
  );
}

export const StageAddDropdown = memo(StageAddDropdownInner);
