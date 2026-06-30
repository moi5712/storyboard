import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronRight } from 'lucide-react';
import type { TheoryTemplate } from '../../types';
import { cn } from '../../lib/cn';
import { DROPDOWN_PANEL_CLASS } from './menu';

export type CardAddChoice =
  | { type: 'idea' }
  | { type: 'plot'; stageId: string };

export type CardAddMenuMode = 'canvas' | 'card';

const VIEWPORT_PAD = 8;
const MENU_GAP = 4;

type Point = { left: number; top: number };

interface SubmenuLayout extends Point {
  maxHeight: number;
  scroll: boolean;
  side: 'left' | 'right';
}

function clampMainPosition(
  anchorX: number,
  anchorY: number,
  width: number,
  height: number,
  placement: 'above' | 'below',
  anchorCenterX: boolean
): Point {
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  let left = anchorCenterX ? anchorX - width / 2 : anchorX;
  let top = placement === 'above' ? anchorY - height - MENU_GAP : anchorY + MENU_GAP;

  if (placement === 'below' && top + height > vh - VIEWPORT_PAD) {
    top = anchorY - height - MENU_GAP;
  } else if (placement === 'above' && top < VIEWPORT_PAD) {
    top = anchorY + MENU_GAP;
  }

  if (top + height > vh - VIEWPORT_PAD) {
    top = vh - VIEWPORT_PAD - height;
  }
  if (top < VIEWPORT_PAD) {
    top = VIEWPORT_PAD;
  }

  if (left + width > vw - VIEWPORT_PAD) {
    left = vw - VIEWPORT_PAD - width;
  }
  if (left < VIEWPORT_PAD) {
    left = VIEWPORT_PAD;
  }

  return { left, top };
}

function computeSubmenuLayout(
  mainRect: DOMRect,
  subWidth: number,
  subHeight: number
): SubmenuLayout {
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  let side: 'left' | 'right' = 'right';
  let left = mainRect.right + MENU_GAP;
  if (left + subWidth > vw - VIEWPORT_PAD) {
    side = 'left';
    left = mainRect.left - MENU_GAP - subWidth;
  }
  if (left < VIEWPORT_PAD) {
    left = VIEWPORT_PAD;
  }

  let top = mainRect.top;
  let maxHeight = vh - VIEWPORT_PAD - top;

  if (subHeight > maxHeight) {
    const bottomAlignedTop = mainRect.bottom - subHeight;
    if (bottomAlignedTop >= VIEWPORT_PAD) {
      top = bottomAlignedTop;
    } else {
      top = VIEWPORT_PAD;
    }
    maxHeight = vh - VIEWPORT_PAD - top;
  }

  const scroll = subHeight > maxHeight;
  if (scroll) {
    maxHeight = Math.max(120, maxHeight);
  }

  return { left, top, maxHeight, scroll, side };
}

interface CardAddMenuProps {
  open: boolean;
  x: number;
  y: number;
  template: TheoryTemplate;
  onClose: () => void;
  mode?: CardAddMenuMode;
  /** 畫布空白右鍵：新增卡片 */
  onSelect?: (choice: CardAddChoice) => void;
  canPaste?: boolean;
  onPaste?: () => void;
  /** 卡片右鍵 */
  cardId?: string;
  onCopyCard?: (cardId: string) => void;
  onDuplicateCard?: (cardId: string) => void;
  onDeleteCard?: (cardId: string) => void;
  excludeRef?: React.RefObject<HTMLElement | null>;
  placement?: 'above' | 'below';
  anchorCenterX?: boolean;
}

export function CardAddMenu({
  open,
  x,
  y,
  template,
  onClose,
  mode = 'canvas',
  onSelect,
  canPaste = false,
  onPaste,
  cardId,
  onCopyCard,
  onDuplicateCard,
  onDeleteCard,
  excludeRef,
  placement = 'below',
  anchorCenterX = false,
}: CardAddMenuProps) {
  const mainRef = useRef<HTMLDivElement>(null);
  const submenuRef = useRef<HTMLDivElement>(null);
  const [plotOpen, setPlotOpen] = useState(false);
  const [mainPos, setMainPos] = useState<Point>({ left: x, top: y });
  const [subLayout, setSubLayout] = useState<SubmenuLayout | null>(null);
  const plotCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const suppressCloseUntilRef = useRef(0);

  const openPlotSubmenu = () => {
    if (plotCloseTimerRef.current) {
      clearTimeout(plotCloseTimerRef.current);
      plotCloseTimerRef.current = null;
    }
    setPlotOpen(true);
  };

  const scheduleClosePlotSubmenu = () => {
    if (plotCloseTimerRef.current) clearTimeout(plotCloseTimerRef.current);
    plotCloseTimerRef.current = setTimeout(() => {
      setPlotOpen(false);
      setSubLayout(null);
    }, 180);
  };

  useLayoutEffect(() => {
    if (!open || !mainRef.current) return;
    const { offsetWidth, offsetHeight } = mainRef.current;
    setMainPos(clampMainPosition(x, y, offsetWidth, offsetHeight, placement, anchorCenterX));
  }, [open, x, y, placement, anchorCenterX, plotOpen, mode]);

  useLayoutEffect(() => {
    if (mode !== 'canvas' || !open || !plotOpen || !mainRef.current || !submenuRef.current) {
      setSubLayout(null);
      return;
    }
    const mainRect = mainRef.current.getBoundingClientRect();
    const subEl = submenuRef.current;
    setSubLayout(
      computeSubmenuLayout(mainRect, subEl.offsetWidth, subEl.scrollHeight)
    );
  }, [open, plotOpen, mainPos, template.stages.length, mode]);

  useEffect(() => {
    if (!open) {
      setPlotOpen(false);
      setSubLayout(null);
      return;
    }
    if (mode === 'card') {
      setPlotOpen(false);
      setSubLayout(null);
    }
    suppressCloseUntilRef.current = Date.now() + 200;

    let attached = false;
    const onPointerDown = (e: PointerEvent) => {
      if (Date.now() < suppressCloseUntilRef.current) return;
      const target = e.target as Node;
      if (mainRef.current?.contains(target)) return;
      if (submenuRef.current?.contains(target)) return;
      if (excludeRef?.current?.contains(target)) return;
      onClose();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    const timer = window.setTimeout(() => {
      attached = true;
      document.addEventListener('pointerdown', onPointerDown, true);
      window.addEventListener('keydown', onKeyDown);
    }, 0);

    return () => {
      clearTimeout(timer);
      if (attached) {
        document.removeEventListener('pointerdown', onPointerDown, true);
        window.removeEventListener('keydown', onKeyDown);
      }
    };
  }, [open, onClose, excludeRef, mode]);

  useEffect(
    () => () => {
      if (plotCloseTimerRef.current) clearTimeout(plotCloseTimerRef.current);
    },
    []
  );

  if (!open) return null;

  const submenu =
    mode === 'canvas' &&
    plotOpen &&
    createPortal(
      <div
        ref={submenuRef}
        role="menu"
        className={`fixed z-[110] min-w-[10rem] ${DROPDOWN_PANEL_CLASS} ${subLayout?.scroll ? 'overflow-y-auto' : 'overflow-hidden'}`}
        style={
          subLayout
            ? { left: subLayout.left, top: subLayout.top, maxHeight: subLayout.maxHeight }
            : { left: -9999, top: -9999, visibility: 'hidden' as const }
        }
        onMouseEnter={openPlotSubmenu}
        onMouseLeave={scheduleClosePlotSubmenu}
      >
        {template.stages.map((stage) => (
          <button
            key={stage.id}
            type="button"
            role="menuitem"
            title={stage.nameEn}
            className="ui-menu-item"
            onClick={() => {
              onSelect?.({ type: 'plot', stageId: stage.id });
              onClose();
            }}
          >
            {stage.name}
          </button>
        ))}
      </div>,
      document.body
    );

  const menu = (
    <>
      <div
        ref={mainRef}
        role="menu"
        className="fixed z-[100] min-w-[11rem]"
        style={{ left: mainPos.left, top: mainPos.top }}
      >
        <div className={DROPDOWN_PANEL_CLASS}>
          {mode === 'card' && cardId ? (
            <>
              <button
                type="button"
                role="menuitem"
                className="ui-menu-item"
                onClick={() => {
                  onCopyCard?.(cardId);
                  onClose();
                }}
              >
                複製
              </button>
              <button
                type="button"
                role="menuitem"
                className="ui-menu-item"
                onClick={() => {
                  onDuplicateCard?.(cardId);
                  onClose();
                }}
              >
                重複
              </button>
              <div className="my-1 border-t border-border" role="separator" />
              <button
                type="button"
                role="menuitem"
                className="ui-menu-item text-danger hover:bg-danger-soft"
                onClick={() => {
                  onDeleteCard?.(cardId);
                  onClose();
                }}
              >
                刪除
              </button>
            </>
          ) : (
            <>
              <div onMouseEnter={openPlotSubmenu} onMouseLeave={scheduleClosePlotSubmenu}>
                <button
                  type="button"
                  role="menuitem"
                  className="ui-menu-item-row"
                  onClick={() => setPlotOpen((v) => !v)}
                >
                  <span>情節卡</span>
                  <ChevronRight size={14} className="shrink-0 text-muted" />
                </button>
              </div>
              <button
                type="button"
                role="menuitem"
                className="ui-menu-item"
                onClick={() => {
                  onSelect?.({ type: 'idea' });
                  onClose();
                }}
              >
                靈感卡
              </button>
              <div className="my-1 border-t border-border" role="separator" />
              <button
                type="button"
                role="menuitem"
                disabled={!canPaste}
                className={cn(
                  'ui-menu-item',
                  !canPaste && 'cursor-not-allowed opacity-40 hover:bg-transparent hover:text-foreground'
                )}
                onClick={() => {
                  if (!canPaste) return;
                  onPaste?.();
                  onClose();
                }}
              >
                貼上
              </button>
            </>
          )}
        </div>
      </div>
      {submenu}
    </>
  );

  return createPortal(menu, document.body);
}

interface CardAddMenuAnchorProps {
  open: boolean;
  anchorRef: React.RefObject<HTMLElement | null>;
  template: TheoryTemplate;
  onSelect: (choice: CardAddChoice) => void;
  onClose: () => void;
}

/** 從按鈕錨點開啟選單（用於 PageDock，向上展開） */
export function CardAddMenuAnchor({
  open,
  anchorRef,
  template,
  onSelect,
  onClose,
}: CardAddMenuAnchorProps) {
  const [pos, setPos] = useState({ x: 0, y: 0 });

  useLayoutEffect(() => {
    if (!open || !anchorRef.current) return;
    const rect = anchorRef.current.getBoundingClientRect();
    setPos({
      x: rect.left + rect.width / 2,
      y: rect.top,
    });
  }, [open, anchorRef]);

  return (
    <CardAddMenu
      open={open}
      x={pos.x}
      y={pos.y}
      template={template}
      onSelect={onSelect}
      onClose={onClose}
      excludeRef={anchorRef}
      placement="above"
      anchorCenterX
    />
  );
}
