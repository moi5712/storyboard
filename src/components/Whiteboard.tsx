import React, { useState, useRef, useEffect, useLayoutEffect, useCallback, startTransition } from 'react';
import { Card, Relationship, Character, WorldTerm, WhiteboardItem, TheoryTemplate } from '../types';
import {
  DEFAULT_PLOT_COLOR,
  DEFAULT_IDEA_COLOR,
  DEFAULT_RELATION_COLOR,
} from '../utils/cardColors';
import { applyStageToCard } from '../data/templates';
import { buildThemeVars } from '../design/theme';
import { Button, IconButton } from './ui';
import { CardAddMenu, type CardAddChoice } from './ui/CardAddMenu';
import { WB_IMAGE_DEFAULT_WIDTH } from './ui/WhiteboardItemCard';
import { WhiteboardDock } from './WhiteboardDock';
import {
  staggeredCardPosition,
  findCardPosition,
  type ViewportBounds,
} from '../utils/cardPlacement';
import { cn } from '../lib/cn';
import { RelationshipLayer } from './whiteboard/RelationshipLayer';
import { WhiteboardCardsLayer } from './whiteboard/WhiteboardCardsLayer';
import { WhiteboardItemsLayer } from './whiteboard/WhiteboardItemsLayer';
import {
  CARD_HEIGHT,
  CARD_WIDTH,
  GRID_BACKGROUND_IMAGE,
  GRID_STEP,
  compressImageFile,
  fitImageDisplaySize,
  getImageAspectRatio,
  getImageItemSize,
  scaleImageProportional,
} from './whiteboard/whiteboardUtils';
import { useWhiteboardZOrder } from './whiteboard/useWhiteboardZOrder';
import type { WhiteboardContextMenu, WhiteboardInteraction } from './whiteboard/whiteboardTypes';

interface WhiteboardProps {
  cards: Card[];
  relationships: Relationship[];
  characters: Character[];
  worldTerms: WorldTerm[];
  whiteboardItems: WhiteboardItem[];
  templates: TheoryTemplate[];
  activeTemplateId: string;
  themeColor: string;
  onUpdateCards: (updatedCards: Card[]) => void;
  onUpdateRelationships: (updatedRelations: Relationship[]) => void;
  onUpdateWhiteboardItems: (items: WhiteboardItem[]) => void;
  onOpenCardDetail: (card: Card) => void;
}

export default function Whiteboard({
  cards,
  relationships,
  characters,
  worldTerms,
  whiteboardItems,
  templates,
  activeTemplateId,
  themeColor,
  onUpdateCards,
  onUpdateRelationships,
  onUpdateWhiteboardItems,
  onOpenCardDetail,
}: WhiteboardProps) {
  // Infinite canvas variables
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 50, y: 50 });
  const [isPanning, setIsPanning] = useState(false);

  // Creation/Link Mode
  const [linkSourceId, setLinkSourceId] = useState<string | null>(null);
  const [isLinkingMode, setIsLinkingMode] = useState(false);
  const isLinkingModeRef = useRef(isLinkingMode);
  isLinkingModeRef.current = isLinkingMode;

  const [contextMenu, setContextMenu] = useState<WhiteboardContextMenu>(null);
  const cardClipboardRef = useRef<Omit<Card, 'id' | 'x' | 'y' | 'order'> | null>(null);
  const [canPaste, setCanPaste] = useState(false);
  const pendingCanvasPos = useRef<{ x: number; y: number } | null>(null);
  // References
  const canvasRef = useRef<HTMLDivElement>(null);
  const canvasInnerRef = useRef<HTMLDivElement>(null);
  const cardsRef = useRef(cards);
  const relationshipsRef = useRef(relationships);
  const panRef = useRef(pan);
  const zoomRef = useRef(zoom);
  const cardSizesRef = useRef<Record<string, { w: number; h: number }>>({});
  const relPathRef = useRef(new Map<string, SVGPathElement>());
  const relLabelFoRef = useRef(new Map<string, SVGForeignObjectElement>());
  const zoomLabelRef = useRef<HTMLSpanElement>(null);
  const viewportSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const viewportMountedRef = useRef(false);
  cardsRef.current = cards;
  relationshipsRef.current = relationships;

  const interactionRef = useRef<WhiteboardInteraction | null>(null);
  const dragRelatedRelsRef = useRef<Relationship[]>([]);

  // 拖曳中暫存位置：拖曳期間只改 DOM，不觸發 React 重繪
  const dragPosRef = useRef<{ cardId: string; x: number; y: number } | null>(null);

  // WhiteboardItem 拖曳
  const wbitemsRef = useRef(whiteboardItems);
  wbitemsRef.current = whiteboardItems;
  const {
    elementZOrderRef,
    dragLiftZRef,
    bringElementToFront,
    liftElementDom,
    persistElementZOrder,
    getCardFallbackZ,
    getWbItemFallbackZ,
    syncElementZDom,
  } = useWhiteboardZOrder(cardsRef, wbitemsRef);
  const wbItemElMap = useRef(new Map<string, HTMLDivElement>());
  const wbItemDragPosRef = useRef<{ itemId: string; x: number; y: number } | null>(null);
  const draggingWbItemIdRef = useRef<string | null>(null);
  const pendingWbItemDragRef = useRef<{ itemId: string; x: number; y: number; baseX: number; baseY: number } | null>(null);
  const wbItemDragRafRef = useRef<number | null>(null);
  const wbItemResizeRafRef = useRef<number | null>(null);
  const pendingWbItemResizeRef = useRef<{ itemId: string; width: number; height: number } | null>(null);
  const resizingWbItemIdRef = useRef<string | null>(null);

  // 圖片上傳
  const imageUploadRef = useRef<HTMLInputElement>(null);
  const [imageUploading, setImageUploading] = useState(false);

  const [cardSizes, setCardSizes] = useState<Record<string, { w: number; h: number }>>({});
  cardSizesRef.current = cardSizes;
  const cardElMap = useRef(new Map<string, HTMLDivElement>());
  const resizeObserverRef = useRef<ResizeObserver | null>(null);

  useEffect(() => {
    const observer = new ResizeObserver((entries) => {
      setCardSizes((prev) => {
        const next = { ...prev };
        let changed = false;
        for (const entry of entries) {
          const id = (entry.target as HTMLElement).id;
          if (!id) continue;
          const w = Math.round(entry.contentRect.width);
          const h = Math.round(entry.contentRect.height);
          if (prev[id]?.w !== w || prev[id]?.h !== h) {
            next[id] = { w, h };
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    });
    resizeObserverRef.current = observer;
    cardElMap.current.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const setCardEl = useCallback((id: string, el: HTMLDivElement | null) => {
    const observer = resizeObserverRef.current;
    const prev = cardElMap.current.get(id);
    if (prev && observer) observer.unobserve(prev);
    if (el) {
      cardElMap.current.set(id, el);
      observer?.observe(el);
    } else {
      cardElMap.current.delete(id);
    }
  }, []);

  const getCardCenter = useCallback((card: Card, pos?: { x: number; y: number }) => {
    const xy = pos ?? { x: card.x, y: card.y };
    const size = cardSizesRef.current[card.id];
    const w = size?.w ?? CARD_WIDTH;
    const h = size?.h ?? CARD_HEIGHT;
    return { x: xy.x + w / 2, y: xy.y + h / 2 };
  }, []);

  const applyCanvasTransform = useCallback((x: number, y: number, z: number) => {
    const inner = canvasInnerRef.current;
    const canvas = canvasRef.current;
    if (inner) {
      inner.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${z})`;
    }
    if (canvas) {
      canvas.style.backgroundPosition = `${x}px ${y}px`;
      canvas.style.backgroundSize = `${GRID_STEP * z}px ${GRID_STEP * z}px`;
      canvas.style.backgroundImage = GRID_BACKGROUND_IMAGE;
    }
    if (zoomLabelRef.current) {
      zoomLabelRef.current.textContent = `${Math.round(z * 100)}%`;
    }
  }, []);

  const commitViewportStateIfChanged = useCallback(() => {
    const p = panRef.current;
    const z = zoomRef.current;
    startTransition(() => {
      setPan((prev) => (prev.x === p.x && prev.y === p.y ? prev : { x: p.x, y: p.y }));
      setZoom((prev) => (prev === z ? prev : z));
    });
  }, []);

  const setViewport = useCallback(
    (nextPan: { x: number; y: number }, nextZoom: number) => {
      panRef.current = nextPan;
      zoomRef.current = nextZoom;
      applyCanvasTransform(nextPan.x, nextPan.y, nextZoom);
      setPan(nextPan);
      setZoom(nextZoom);
    },
    [applyCanvasTransform]
  );

  // 僅在 React state 刻意更新且與 ref 不同步時才重刷 DOM
  useLayoutEffect(() => {
    if (!viewportMountedRef.current) {
      viewportMountedRef.current = true;
      applyCanvasTransform(pan.x, pan.y, zoom);
      return;
    }
    const alreadySynced =
      Math.abs(zoomRef.current - zoom) < 0.001 &&
      Math.abs(panRef.current.x - pan.x) < 0.5 &&
      Math.abs(panRef.current.y - pan.y) < 0.5;
    panRef.current = pan;
    zoomRef.current = zoom;
    if (!alreadySynced) {
      applyCanvasTransform(pan.x, pan.y, zoom);
    }
  }, [zoom, pan, applyCanvasTransform]);

  const scheduleViewportSync = useCallback(() => {
    if (viewportSyncTimerRef.current) clearTimeout(viewportSyncTimerRef.current);
    viewportSyncTimerRef.current = setTimeout(() => {
      viewportSyncTimerRef.current = null;
      commitViewportStateIfChanged();
    }, 400);
  }, [commitViewportStateIfChanged]);

  const updateRelLineDom = useCallback((relId: string, x1: number, y1: number, x2: number, y2: number) => {
    const path = relPathRef.current.get(relId);
    const labelFo = relLabelFoRef.current.get(relId);
    if (path) path.setAttribute('d', `M ${x1} ${y1} L ${x2} ${y2}`);
    if (!labelFo) return;
    const labelX = (x1 + x2) / 2;
    const labelY = (y1 + y2) / 2;
    labelFo.setAttribute('x', String(labelX));
    labelFo.setAttribute('y', String(labelY));
  }, []);

  const updateLinesForCard = useCallback(
    (cardId: string, x: number, y: number) => {
      const cardList = cardsRef.current;
      const rels =
        dragRelatedRelsRef.current.length > 0
          ? dragRelatedRelsRef.current
          : relationshipsRef.current.filter((r) => r.fromId === cardId || r.toId === cardId);
      for (const rel of rels) {
        const fromCard = cardList.find((c) => c.id === rel.fromId);
        const toCard = cardList.find((c) => c.id === rel.toId);
        if (!fromCard || !toCard) continue;
        const fromPos = rel.fromId === cardId ? { x, y } : { x: fromCard.x, y: fromCard.y };
        const toPos = rel.toId === cardId ? { x, y } : { x: toCard.x, y: toCard.y };
        const from = getCardCenter(fromCard, fromPos);
        const to = getCardCenter(toCard, toPos);
        updateRelLineDom(rel.id, from.x, from.y, to.x, to.y);
      }
    },
    [getCardCenter, updateRelLineDom]
  );

  const cardDragRafRef = useRef<number | null>(null);
  const pendingCardDragRef = useRef<{
    cardId: string;
    x: number;
    y: number;
    baseX: number;
    baseY: number;
  } | null>(null);
  const draggingCardIdRef = useRef<string | null>(null);

  const cancelCardDragRaf = useCallback(() => {
    if (cardDragRafRef.current != null) {
      cancelAnimationFrame(cardDragRafRef.current);
      cardDragRafRef.current = null;
    }
  }, []);

  const applyPendingCardDrag = useCallback(() => {
    cardDragRafRef.current = null;
    const pending = pendingCardDragRef.current;
    if (!pending) return;
    const el = cardElMap.current.get(pending.cardId);
    if (el) {
      el.style.transform = `translate3d(${pending.x - pending.baseX}px, ${pending.y - pending.baseY}px, 0)`;
    }
    updateLinesForCard(pending.cardId, pending.x, pending.y);
  }, [updateLinesForCard]);

  const clearDragVisuals = useCallback(() => {
    dragPosRef.current = null;
  }, []);

  const revertDraggedCardDom = useCallback((cardId: string) => {
    const el = cardElMap.current.get(cardId);
    if (!el) return;
    el.style.transform = '';
    el.style.willChange = '';
    for (const rel of relationshipsRef.current) {
      if (rel.fromId !== cardId && rel.toId !== cardId) continue;
      const fromCard = cardsRef.current.find((c) => c.id === rel.fromId);
      const toCard = cardsRef.current.find((c) => c.id === rel.toId);
      if (!fromCard || !toCard) continue;
      const from = getCardCenter(fromCard);
      const to = getCardCenter(toCard);
      updateRelLineDom(rel.id, from.x, from.y, to.x, to.y);
    }
  }, [getCardCenter, updateRelLineDom]);

  const commitDraggedCard = useCallback(() => {
    cancelCardDragRaf();
    const pos = dragPosRef.current;
    if (!pos) return;
    const el = cardElMap.current.get(pos.cardId);
    if (el) {
      el.style.transform = '';
      el.style.willChange = '';
    }
    persistElementZOrder(pos.cardId);
    syncElementZDom(el, pos.cardId, getCardFallbackZ(pos.cardId));
    draggingCardIdRef.current = null;
    updateLinesForCard(pos.cardId, pos.x, pos.y);
    onUpdateCards(
      cardsRef.current.map((c) => (c.id === pos.cardId ? { ...c, x: pos.x, y: pos.y } : c))
    );
  }, [
    persistElementZOrder,
    syncElementZDom,
    getCardFallbackZ,
    cancelCardDragRaf,
    onUpdateCards,
    updateLinesForCard,
  ]);

  const setRelPathRef = useCallback(
    (relId: string) => (el: SVGPathElement | null) => {
      if (el) relPathRef.current.set(relId, el);
      else relPathRef.current.delete(relId);
    },
    []
  );

  const setRelLabelRef = useCallback(
    (relId: string) => (el: SVGForeignObjectElement | null) => {
      if (el) relLabelFoRef.current.set(relId, el);
      else relLabelFoRef.current.delete(relId);
    },
    []
  );

  // Constants
  const cardWidth = CARD_WIDTH;
  const cardHeight = CARD_HEIGHT;
  const activeTemplate = templates.find((t) => t.id === activeTemplateId) ?? templates[0];

  // Zoom limits
  const minZoom = 0.25;
  const maxZoom = 2;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const zoomFactor = 1.1;
      let newZoom = e.deltaY < 0 ? zoomRef.current * zoomFactor : zoomRef.current / zoomFactor;
      newZoom = Math.min(Math.max(newZoom, minZoom), maxZoom);
      newZoom = parseFloat(newZoom.toFixed(2));
      if (newZoom === zoomRef.current) return;

      zoomRef.current = newZoom;
      applyCanvasTransform(panRef.current.x, panRef.current.y, newZoom);
      scheduleViewportSync();
    };

    canvas.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      canvas.removeEventListener('wheel', onWheel);
      if (viewportSyncTimerRef.current) clearTimeout(viewportSyncTimerRef.current);
    };
  }, [applyCanvasTransform, scheduleViewportSync, minZoom, maxZoom]);

  const setInteractionCursor = useCallback((cursor: string) => {
    document.body.style.cursor = cursor;
    if (canvasRef.current) canvasRef.current.style.cursor = cursor;
  }, []);

  const cancelInteraction = useCallback(() => {
    cancelCardDragRaf();
    pendingCardDragRef.current = null;
    dragRelatedRelsRef.current = [];
    interactionRef.current = null;
    setIsPanning(false);
    if (draggingCardIdRef.current) {
      const cardId = draggingCardIdRef.current;
      const el = cardElMap.current.get(cardId);
      if (el) {
        el.style.willChange = '';
        if (dragLiftZRef.current?.elementId === cardId) {
          persistElementZOrder(cardId);
        }
        syncElementZDom(el, cardId, getCardFallbackZ(cardId));
      }
      draggingCardIdRef.current = null;
    }
    if (draggingWbItemIdRef.current) {
      const itemId = draggingWbItemIdRef.current;
      const el = wbItemElMap.current.get(itemId);
      if (el) {
        el.style.willChange = '';
        if (dragLiftZRef.current?.elementId === itemId) {
          persistElementZOrder(itemId);
        }
        syncElementZDom(el, itemId, getWbItemFallbackZ(itemId));
      }
      draggingWbItemIdRef.current = null;
    }
    wbItemDragPosRef.current = null;
    pendingWbItemDragRef.current = null;
    if (wbItemResizeRafRef.current != null) {
      cancelAnimationFrame(wbItemResizeRafRef.current);
      wbItemResizeRafRef.current = null;
    }
    pendingWbItemResizeRef.current = null;
    if (resizingWbItemIdRef.current) {
      const itemId = resizingWbItemIdRef.current;
      const el = wbItemElMap.current.get(itemId);
      if (el) {
        el.style.width = '';
        el.style.height = '';
        el.style.willChange = '';
        if (dragLiftZRef.current?.elementId === itemId) {
          persistElementZOrder(itemId);
        }
        syncElementZDom(el, itemId, getWbItemFallbackZ(itemId));
      }
      resizingWbItemIdRef.current = null;
    }
    dragLiftZRef.current = null;
    clearDragVisuals();
    if (isLinkingModeRef.current) {
      setInteractionCursor('crosshair');
    } else {
      setInteractionCursor('');
    }
  }, [
    cancelCardDragRaf,
    clearDragVisuals,
    persistElementZOrder,
    syncElementZDom,
    getCardFallbackZ,
    getWbItemFallbackZ,
    setInteractionCursor,
  ]);

  const applyPendingCardDragRef = useRef(applyPendingCardDrag);
  applyPendingCardDragRef.current = applyPendingCardDrag;
  const commitDraggedCardRef = useRef(commitDraggedCard);
  commitDraggedCardRef.current = commitDraggedCard;
  const cancelInteractionRef = useRef(cancelInteraction);
  cancelInteractionRef.current = cancelInteraction;
  const revertDraggedCardDomRef = useRef(revertDraggedCardDom);
  revertDraggedCardDomRef.current = revertDraggedCardDom;
  const applyCanvasTransformRef = useRef(applyCanvasTransform);
  applyCanvasTransformRef.current = applyCanvasTransform;
  const cancelCardDragRafRef = useRef(cancelCardDragRaf);
  cancelCardDragRafRef.current = cancelCardDragRaf;

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const state = interactionRef.current;
      if (!state || e.pointerId !== state.pointerId) return;

      if (state.kind === 'pan') {
        const x = e.clientX - state.panStartX;
        const y = e.clientY - state.panStartY;
        panRef.current = { x, y };
        applyCanvasTransformRef.current(x, y, zoomRef.current);
        return;
      }

      if (state.kind === 'card') {
        const canvasX =
          (e.clientX - state.canvasLeft - panRef.current.x) / zoomRef.current - state.offsetX;
        const canvasY =
          (e.clientY - state.canvasTop - panRef.current.y) / zoomRef.current - state.offsetY;
        const x = Math.round(canvasX);
        const y = Math.round(canvasY);
        const card = cardsRef.current.find((c) => c.id === state.cardId);
        if (!card) return;
        dragPosRef.current = { cardId: state.cardId, x, y };
        pendingCardDragRef.current = { cardId: state.cardId, x, y, baseX: card.x, baseY: card.y };
        if (cardDragRafRef.current == null) {
          cardDragRafRef.current = requestAnimationFrame(() => applyPendingCardDragRef.current());
        }
        return;
      }

      if (state.kind === 'wbitem') {
        const canvasX =
          (e.clientX - state.canvasLeft - panRef.current.x) / zoomRef.current - state.offsetX;
        const canvasY =
          (e.clientY - state.canvasTop - panRef.current.y) / zoomRef.current - state.offsetY;
        const x = Math.round(canvasX);
        const y = Math.round(canvasY);
        const item = wbitemsRef.current.find((it) => it.id === state.itemId);
        if (!item) return;
        wbItemDragPosRef.current = { itemId: state.itemId, x, y };
        pendingWbItemDragRef.current = { itemId: state.itemId, x, y, baseX: item.x, baseY: item.y };
        if (wbItemDragRafRef.current == null) {
          wbItemDragRafRef.current = requestAnimationFrame(() => applyPendingWbItemDragRef.current());
        }
        return;
      }

      if (state.kind === 'wbitem-resize') {
        const dx = (e.clientX - state.startClientX) / zoomRef.current;
        const dy = (e.clientY - state.startClientY) / zoomRef.current;
        const { width: newW, height: newH } = scaleImageProportional(
          state.startWidth,
          state.aspectRatio,
          dx,
          dy
        );
        pendingWbItemResizeRef.current = { itemId: state.itemId, width: newW, height: newH };
        if (wbItemResizeRafRef.current == null) {
          wbItemResizeRafRef.current = requestAnimationFrame(() =>
            applyPendingWbItemResizeRef.current()
          );
        }
        return;
      }
    };

    const finish = (e: PointerEvent) => {
      const state = interactionRef.current;
      if (!state || e.pointerId !== state.pointerId) return;
      if (state.kind === 'pan') {
        setPan(panRef.current);
      } else if (state.kind === 'card') {
        cancelCardDragRafRef.current();
        applyPendingCardDragRef.current();
        commitDraggedCardRef.current();
      } else if (state.kind === 'wbitem') {
        cancelWbItemDragRafRef.current();
        applyPendingWbItemDragRef.current();
        commitDraggedWbItemRef.current();
      } else if (state.kind === 'wbitem-resize') {
        cancelWbItemResizeRafRef.current();
        const preview = pendingWbItemResizeRef.current;
        pendingWbItemResizeRef.current = null;
        const el = wbItemElMap.current.get(state.itemId);
        if (el) {
          el.style.width = '';
          el.style.height = '';
          el.style.willChange = '';
        }
        resizingWbItemIdRef.current = null;
        if (preview && preview.itemId === state.itemId) {
          commitResizeWbItemRef.current(state.itemId, preview.width, preview.height);
        }
      }
      cancelInteractionRef.current();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const state = interactionRef.current;
      if (state?.kind === 'card') revertDraggedCardDomRef.current(state.cardId);
      cancelInteractionRef.current();
    };

    const onBlur = () => {
      const state = interactionRef.current;
      if (state?.kind === 'card') {
        cancelCardDragRafRef.current();
        applyPendingCardDragRef.current();
        commitDraggedCardRef.current();
      } else if (state?.kind === 'wbitem') {
        cancelWbItemDragRafRef.current();
        applyPendingWbItemDragRef.current();
        commitDraggedWbItemRef.current();
      } else if (state?.kind === 'pan') setPan(panRef.current);
      cancelInteractionRef.current();
    };

    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', finish);
    document.addEventListener('pointercancel', finish);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('blur', onBlur);

    return () => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', finish);
      document.removeEventListener('pointercancel', finish);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  const cancelLinkingMode = useCallback(() => {
    setIsLinkingMode(false);
    setLinkSourceId(null);
  }, []);

  useEffect(() => {
    if (!isLinkingMode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cancelLinkingMode();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isLinkingMode, cancelLinkingMode]);

  useEffect(() => {
    if (!isLinkingMode) return;
    document.body.style.cursor = 'crosshair';
    if (canvasRef.current) canvasRef.current.style.cursor = 'crosshair';
    return () => {
      document.body.style.cursor = '';
      if (canvasRef.current) canvasRef.current.style.cursor = '';
    };
  }, [isLinkingMode]);

  const isInteractiveTarget = (target: HTMLElement) =>
    Boolean(
      target.closest('[data-whiteboard-card]') ||
        target.closest('[data-wbitem]') ||
        target.closest('button') ||
        target.closest('input') ||
        target.closest('.pointer-events-auto')
    );

  // Dragging canvas pan behavior
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || isInteractiveTarget(e.target as HTMLElement)) return;

    interactionRef.current = {
      kind: 'pan',
      pointerId: e.pointerId,
      panStartX: e.clientX - pan.x,
      panStartY: e.clientY - pan.y,
    };
    setIsPanning(true);
    setInteractionCursor('grabbing');
  };

  // Card sub-dragging handler (pointer)
  const startDragCard = (e: React.PointerEvent, cardId: string) => {
    if (isLinkingMode) return;
    if (e.button !== 0) return;
    e.stopPropagation();
    if ((e.target as HTMLElement).closest('button') || (e.target as HTMLElement).closest('input')) {
      return;
    }
    const card = cardsRef.current.find((c) => c.id === cardId);
    if (!card || !canvasRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const mouseCanvasX = (e.clientX - rect.left - panRef.current.x) / zoomRef.current;
    const mouseCanvasY = (e.clientY - rect.top - panRef.current.y) / zoomRef.current;

    interactionRef.current = {
      kind: 'card',
      pointerId: e.pointerId,
      cardId,
      offsetX: mouseCanvasX - card.x,
      offsetY: mouseCanvasY - card.y,
      canvasLeft: rect.left,
      canvasTop: rect.top,
    };
    dragRelatedRelsRef.current = relationshipsRef.current.filter(
      (r) => r.fromId === cardId || r.toId === cardId
    );
    draggingCardIdRef.current = cardId;
    setInteractionCursor('grabbing');

    const el = cardElMap.current.get(cardId);
    if (el) {
      el.style.willChange = 'transform';
      liftElementDom(cardId, el);
    }
  };

  // ── WhiteboardItem drag helpers ────────────────────────────────────
  const cancelWbItemDragRaf = useCallback(() => {
    if (wbItemDragRafRef.current != null) {
      cancelAnimationFrame(wbItemDragRafRef.current);
      wbItemDragRafRef.current = null;
    }
  }, []);

  const cancelWbItemResizeRaf = useCallback(() => {
    if (wbItemResizeRafRef.current != null) {
      cancelAnimationFrame(wbItemResizeRafRef.current);
      wbItemResizeRafRef.current = null;
    }
  }, []);

  const applyPendingWbItemResize = useCallback(() => {
    wbItemResizeRafRef.current = null;
    const pending = pendingWbItemResizeRef.current;
    if (!pending) return;
    const el = wbItemElMap.current.get(pending.itemId);
    if (el) {
      el.style.width = `${pending.width}px`;
      el.style.height = `${pending.height}px`;
    }
  }, []);

  const applyPendingWbItemDrag = useCallback(() => {
    wbItemDragRafRef.current = null;
    const pending = pendingWbItemDragRef.current;
    if (!pending) return;
    const el = wbItemElMap.current.get(pending.itemId);
    if (el) {
      el.style.transform = `translate3d(${pending.x - pending.baseX}px, ${pending.y - pending.baseY}px, 0)`;
    }
  }, []);

  const commitDraggedWbItem = useCallback(() => {
    cancelWbItemDragRaf();
    const pos = wbItemDragPosRef.current;
    if (!pos) return;
    const el = wbItemElMap.current.get(pos.itemId);
    if (el) {
      el.style.transform = '';
      el.style.willChange = '';
    }
    persistElementZOrder(pos.itemId);
    syncElementZDom(el, pos.itemId, getWbItemFallbackZ(pos.itemId));
    draggingWbItemIdRef.current = null;
    wbItemDragPosRef.current = null;
    onUpdateWhiteboardItems(
      wbitemsRef.current.map((it) =>
        it.id === pos.itemId ? { ...it, x: pos.x, y: pos.y } : it
      )
    );
  }, [
    persistElementZOrder,
    syncElementZDom,
    getWbItemFallbackZ,
    cancelWbItemDragRaf,
    onUpdateWhiteboardItems,
  ]);

  const commitResizeWbItem = useCallback(
    (itemId: string, newWidth: number, newHeight: number) => {
      const el = wbItemElMap.current.get(itemId);
      persistElementZOrder(itemId);
      syncElementZDom(el, itemId, getWbItemFallbackZ(itemId));
      onUpdateWhiteboardItems(
        wbitemsRef.current.map((it) =>
          it.id === itemId
            ? {
                ...it,
                width: newWidth,
                height: newHeight,
                aspectRatio: newWidth / newHeight,
              }
            : it
        )
      );
    },
    [onUpdateWhiteboardItems, persistElementZOrder, syncElementZDom, getWbItemFallbackZ]
  );

  const startDragWbItem = (e: React.PointerEvent, itemId: string) => {
    if (isLinkingMode) return;
    if (e.button !== 0) return;
    e.stopPropagation();
    if ((e.target as HTMLElement).closest('button')) return;
    const item = wbitemsRef.current.find((it) => it.id === itemId);
    if (!item || !canvasRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const mouseCanvasX = (e.clientX - rect.left - panRef.current.x) / zoomRef.current;
    const mouseCanvasY = (e.clientY - rect.top - panRef.current.y) / zoomRef.current;

    interactionRef.current = {
      kind: 'wbitem',
      pointerId: e.pointerId,
      itemId,
      offsetX: mouseCanvasX - item.x,
      offsetY: mouseCanvasY - item.y,
      canvasLeft: rect.left,
      canvasTop: rect.top,
    };
    draggingWbItemIdRef.current = itemId;
    setInteractionCursor('grabbing');

    const el = wbItemElMap.current.get(itemId);
    if (el) {
      el.style.willChange = 'transform';
      liftElementDom(itemId, el);
    }
  };

  const startResizeWbItem = (e: React.PointerEvent, itemId: string) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const item = wbitemsRef.current.find((it) => it.id === itemId);
    if (!item) return;
    const { width: startWidth } = getImageItemSize(item);
    pendingWbItemResizeRef.current = null;
    resizingWbItemIdRef.current = itemId;
    interactionRef.current = {
      kind: 'wbitem-resize',
      pointerId: e.pointerId,
      itemId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startWidth,
      aspectRatio: getImageAspectRatio(item),
    };
    setInteractionCursor('se-resize');

    const el = wbItemElMap.current.get(itemId);
    if (el) {
      el.style.willChange = 'width, height';
      liftElementDom(itemId, el);
    }
  };

  const handleImageAspectRatio = useCallback(
    (itemId: string, aspectRatio: number) => {
      if (!Number.isFinite(aspectRatio) || aspectRatio <= 0) return;
      onUpdateWhiteboardItems(
        wbitemsRef.current.map((it) => {
          if (it.id !== itemId || it.type !== 'image') return it;
          if (it.aspectRatio) return it;
          const width = it.width ?? WB_IMAGE_DEFAULT_WIDTH;
          return {
            ...it,
            aspectRatio,
            height: Math.round(width / aspectRatio),
          };
        })
      );
    },
    [onUpdateWhiteboardItems]
  );

  const handleRemoveWhiteboardItem = useCallback(
    (itemId: string) => {
      onUpdateWhiteboardItems(wbitemsRef.current.filter((it) => it.id !== itemId));
    },
    [onUpdateWhiteboardItems]
  );

  const addWhiteboardItem = useCallback(
    (itemData: Omit<WhiteboardItem, 'id'>) => {
      const newItem: WhiteboardItem = { ...itemData, id: `wbitem-${Date.now()}` };
      onUpdateWhiteboardItems([...wbitemsRef.current, newItem]);
      bringElementToFront(newItem.id);
    },
    [onUpdateWhiteboardItems, bringElementToFront]
  );

  const setWbItemEl = useCallback((id: string, el: HTMLDivElement | null) => {
    if (el) {
      wbItemElMap.current.set(id, el);
    } else {
      wbItemElMap.current.delete(id);
    }
  }, []);

  // stable refs for use inside useEffect closures
  const applyPendingWbItemDragRef = useRef(applyPendingWbItemDrag);
  applyPendingWbItemDragRef.current = applyPendingWbItemDrag;
  const commitDraggedWbItemRef = useRef(commitDraggedWbItem);
  commitDraggedWbItemRef.current = commitDraggedWbItem;
  const cancelWbItemDragRafRef = useRef(cancelWbItemDragRaf);
  cancelWbItemDragRafRef.current = cancelWbItemDragRaf;
  const cancelWbItemResizeRafRef = useRef(cancelWbItemResizeRaf);
  cancelWbItemResizeRafRef.current = cancelWbItemResizeRaf;
  const applyPendingWbItemResizeRef = useRef(applyPendingWbItemResize);
  applyPendingWbItemResizeRef.current = applyPendingWbItemResize;
  const commitResizeWbItemRef = useRef(commitResizeWbItem);
  commitResizeWbItemRef.current = commitResizeWbItem;

  useLayoutEffect(() => {
    const itemId = resizingWbItemIdRef.current;
    const pending = pendingWbItemResizeRef.current;
    if (!itemId || !pending || pending.itemId !== itemId) return;
    const el = wbItemElMap.current.get(itemId);
    if (!el) return;
    el.style.width = `${pending.width}px`;
    el.style.height = `${pending.height}px`;
  });

  const getDefaultCanvasCenter = () => {
    const rect = canvasRef.current?.getBoundingClientRect();
    const vw = rect?.width ?? window.innerWidth;
    const vh = rect?.height ?? window.innerHeight;
    return {
      x: (vw / 2 - pan.x) / zoom - cardWidth / 2,
      y: (vh / 2 - pan.y) / zoom - cardHeight / 2,
    };
  };

  /** 視窗中心的 canvas 座標（不帶 card 尺寸偏移） */
  const getCanvasCenter = useCallback(() => {
    const rect = canvasRef.current?.getBoundingClientRect();
    const vw = rect?.width ?? window.innerWidth;
    const vh = rect?.height ?? window.innerHeight;
    return {
      x: (vw / 2 - panRef.current.x) / zoomRef.current,
      y: (vh / 2 - panRef.current.y) / zoomRef.current,
    };
  }, []);

  const handleImageFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      e.target.value = '';
      setImageUploading(true);
      try {
        const { dataUrl, width: naturalW, height: naturalH } = await compressImageFile(file);
        const { width, height, aspectRatio } = fitImageDisplaySize(naturalW, naturalH);
        const center = getCanvasCenter();
        addWhiteboardItem({
          type: 'image',
          imageData: dataUrl,
          imageAlt: file.name.replace(/\.[^.]+$/, ''),
          x: center.x - width / 2,
          y: center.y - height / 2,
          width,
          height,
          aspectRatio,
        });
      } finally {
        setImageUploading(false);
      }
    },
    [addWhiteboardItem, getCanvasCenter]
  );

  /** 取得目前可視區域在 canvas 座標系統中的邊界 */
  const getViewportBounds = (): ViewportBounds => {
    const rect = canvasRef.current?.getBoundingClientRect();
    const vw = rect?.width ?? window.innerWidth;
    const vh = rect?.height ?? window.innerHeight;
    return {
      left: -pan.x / zoom,
      top: -pan.y / zoom,
      right: (vw - pan.x) / zoom,
      bottom: (vh - pan.y) / zoom,
    };
  };

  const addCardFromChoice = (choice: CardAddChoice, xPos?: number, yPos?: number) => {
    const fallback = getDefaultCanvasCenter();
    const preferred = { x: xPos ?? fallback.x, y: yPos ?? fallback.y };
    const { x, y } = findCardPosition(preferred, cardWidth, cardHeight, cards, getViewportBounds());

    if (choice.type === 'idea') {
      const newCard: Card = {
        id: `card-${Date.now()}`,
        title: '新筆記',
        content: '',
        type: 'idea',
        color: DEFAULT_IDEA_COLOR,
        label: '筆記',
        x,
        y,
        width: cardWidth,
        height: cardHeight,
        characterTags: [],
        worldTags: [],
        order: cards.length + 1,
      };
      onUpdateCards([...cards, newCard]);
      bringElementToFront(newCard.id);
      return;
    }

    const stage = activeTemplate.stages.find((s) => s.id === choice.stageId);
    const stageName = stage?.name ?? '情節';
    const newCard: Card = applyStageToCard(
      {
        id: `card-${Date.now()}`,
        title: '新場景',
        content: '',
        type: 'plot',
        color: DEFAULT_PLOT_COLOR,
        label: stageName,
        x,
        y,
        width: cardWidth,
        height: cardHeight,
        stageId: choice.stageId,
        characterTags: [],
        worldTags: [],
        order: cards.length + 1,
        durationMinutes: 10,
      },
      activeTemplateId,
      choice.stageId,
      stageName
    );
    onUpdateCards([...cards, newCard]);
    bringElementToFront(newCard.id);
  };

  const addCardFromChoiceRef = useRef(addCardFromChoice);
  addCardFromChoiceRef.current = addCardFromChoice;

  const handleAddPlotCard = useCallback(
    (stageId: string) => addCardFromChoiceRef.current({ type: 'plot', stageId }),
    []
  );
  const handleAddIdeaCard = useCallback(
    () => addCardFromChoiceRef.current({ type: 'idea' }),
    []
  );
  const handleToggleLinkingMode = useCallback(() => {
    setIsLinkingMode(true);
    setLinkSourceId(null);
  }, []);
  const handleImageUploadClick = useCallback(() => {
    imageUploadRef.current?.click();
  }, []);
  const handleZoomOut = useCallback(() => {
    setViewport(
      panRef.current,
      parseFloat(Math.max(zoomRef.current - 0.1, 0.25).toFixed(2))
    );
  }, [setViewport]);
  const handleZoomIn = useCallback(() => {
    setViewport(
      panRef.current,
      parseFloat(Math.min(zoomRef.current + 0.1, 2).toFixed(2))
    );
  }, [setViewport]);
  const handleZoomReset = useCallback(() => {
    setViewport(panRef.current, 1);
  }, [setViewport]);

  const handleContextMenu = (e: React.MouseEvent) => {
    if (isInteractiveTarget(e.target as HTMLElement)) return;
    e.preventDefault();
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const localX = (e.clientX - rect.left - pan.x) / zoom - cardWidth / 2;
    const localY = (e.clientY - rect.top - pan.y) / zoom - cardHeight / 2;
    pendingCanvasPos.current = { x: localX, y: localY };
    setContextMenu({ kind: 'canvas', x: e.clientX, y: e.clientY });
  };

  const handleCardContextMenu = (e: React.MouseEvent, cardId: string) => {
    e.preventDefault();
    e.stopPropagation();
    pendingCanvasPos.current = null;
    setContextMenu({ kind: 'card', x: e.clientX, y: e.clientY, cardId });
  };

  const closeContextMenu = () => {
    setContextMenu(null);
    pendingCanvasPos.current = null;
  };

  const handleCopyCard = (cardId: string) => {
    const card = cards.find((c) => c.id === cardId);
    if (!card) return;
    const { id: _id, x: _x, y: _y, order: _order, ...rest } = card;
    cardClipboardRef.current = rest;
    setCanPaste(true);
  };

  const handleDuplicateCard = (cardId: string) => {
    const source = cards.find((c) => c.id === cardId);
    if (!source) return;
    // 以來源卡偏移 (30, 30) 為偏好位置，確保不超出畫面且不重疊
    const preferred = { x: source.x + 30, y: source.y + 30 };
    const { x, y } = findCardPosition(
      preferred,
      cardWidth,
      cardHeight,
      cards,
      getViewportBounds()
    );
    const duplicate: Card = {
      ...source,
      id: `card-${Date.now()}`,
      x,
      y,
      order: cards.length + 1,
    };
    onUpdateCards([...cards, duplicate]);
    bringElementToFront(duplicate.id);
  };

  const handlePasteCard = () => {
    const clip = cardClipboardRef.current;
    if (!clip) return;
    const raw = pendingCanvasPos.current ?? getDefaultCanvasCenter();
    const { x, y } = findCardPosition(raw, cardWidth, cardHeight, cards, getViewportBounds());
    const base: Card = {
      ...clip,
      id: `card-${Date.now()}`,
      x,
      y,
      order: cards.length + 1,
    };
    const pasted =
      base.type === 'plot' && base.stageId
        ? applyStageToCard(base, activeTemplateId, base.stageId, base.label)
        : base;
    onUpdateCards([...cards, pasted]);
    bringElementToFront(pasted.id);
  };

  const handleAddMenuSelect = (choice: CardAddChoice) => {
    const pos = pendingCanvasPos.current ?? getDefaultCanvasCenter();
    addCardFromChoice(choice, pos.x, pos.y);
    pendingCanvasPos.current = null;
    setContextMenu(null);
  };

  // Card toggle sync (plot <-> idea)
  const handleToggleCardType = (cardId: string) => {
    onUpdateCards(
      cards.map((c) => {
        if (c.id !== cardId) return c;

        if (c.type === 'plot') {
          return {
            ...c,
            type: 'idea' as const,
            color: DEFAULT_IDEA_COLOR,
          };
        }

        const template = activeTemplate;
        const stageId = c.stageId ?? template?.stages[0]?.id ?? '';
        const stageName = template?.stages.find((s) => s.id === stageId)?.name;

        return applyStageToCard(
          {
            ...c,
            type: 'plot',
            color: DEFAULT_PLOT_COLOR,
          },
          activeTemplateId,
          stageId,
          stageName
        );
      })
    );
  };

  // Delete Card & cleans related connections
  const handleDeleteCard = (cardId: string) => {
    onUpdateCards(cards.filter((c) => c.id !== cardId));
    onUpdateRelationships(relationships.filter((r) => r.fromId !== cardId && r.toId !== cardId));
  };

  // Toggle relationships creation
  const handleCardClickForLink = (cardId: string) => {
    if (!isLinkingMode) return;

    if (!linkSourceId) {
      setLinkSourceId(cardId);
    } else {
      if (linkSourceId !== cardId) {
        // Prevent duplicate lines
        const exists = relationships.some(
          (r) => (r.fromId === linkSourceId && r.toId === cardId) || (r.fromId === cardId && r.toId === linkSourceId)
        );
        if (!exists) {
          const newRel: Relationship = {
            id: `line-${Date.now()}`,
            fromId: linkSourceId,
            toId: cardId,
            label: '因果推進',
            color: DEFAULT_RELATION_COLOR,
          };
          onUpdateRelationships([...relationships, newRel]);
        }
      }
      // Reset linking settings
      setLinkSourceId(null);
      setIsLinkingMode(false);
    }
  };

  // Edit relationship labels
  const handleUpdateRelLabel = (relId: string, labelText: string) => {
    onUpdateRelationships(
      relationships.map((r) => (r.id === relId ? { ...r, label: labelText } : r))
    );
  };

  const handleDeleteRel = (relId: string) => {
    onUpdateRelationships(relationships.filter((r) => r.id !== relId));
  };

  const fitAllCards = () => {
    const hasCards = cards.length > 0;
    const hasItems = whiteboardItems.length > 0;
    if (!hasCards && !hasItems) {
      setViewport({ x: 50, y: 50 }, 1);
      return;
    }
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const card of cards) {
      const size = cardSizes[card.id];
      const w = size?.w ?? cardWidth;
      const h = size?.h ?? cardHeight;
      minX = Math.min(minX, card.x);
      minY = Math.min(minY, card.y);
      maxX = Math.max(maxX, card.x + w);
      maxY = Math.max(maxY, card.y + h);
    }
    for (const item of whiteboardItems) {
      const w = item.width ?? 220;
      const h = item.height ?? 160;
      minX = Math.min(minX, item.x);
      minY = Math.min(minY, item.y);
      maxX = Math.max(maxX, item.x + w);
      maxY = Math.max(maxY, item.y + h);
    }

    const pad = 48;
    const bw = maxX - minX + pad * 2;
    const bh = maxY - minY + pad * 2;
    const scaleX = rect.width / bw;
    const scaleY = rect.height / bh;
    const newZoom = Math.min(Math.max(Math.min(scaleX, scaleY), minZoom), maxZoom);

    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const finalZoom = parseFloat(newZoom.toFixed(2));
    setViewport(
      {
        x: rect.width / 2 - cx * finalZoom,
        y: rect.height / 2 - cy * finalZoom,
      },
      finalZoom
    );
  };

  const fitAllCardsRef = useRef(fitAllCards);
  fitAllCardsRef.current = fitAllCards;
  const handleFitAll = useCallback(() => fitAllCardsRef.current(), []);

  return (
    <div
      className="flex flex-col h-full bg-app overflow-hidden select-none relative"
      style={buildThemeVars(themeColor)}
    >
      {/* Infinite Canvas Window */}
      <div
        ref={canvasRef}
        aria-label="故事畫布"
        onPointerDown={handlePointerDown}
        onContextMenu={handleContextMenu}
        className={cn(
          'flex-1 overflow-hidden relative select-none w-full h-full bg-canvas touch-none',
          isLinkingMode
            ? 'cursor-crosshair'
            : isPanning
              ? 'cursor-grabbing'
              : 'cursor-grab'
        )}
      >
        {/* Helper linking banner if active */}
        {/* Translation Scale Node Container */}
        <div
          ref={canvasInnerRef}
          style={{
            transformOrigin: '0 0',
            position: 'absolute',
            width: '1px',
            height: '1px',
            left: 0,
            top: 0,
          }}
        >
          <RelationshipLayer
            relationships={relationships}
            cards={cards}
            getCardCenter={getCardCenter}
            setRelPathRef={setRelPathRef}
            setRelLabelRef={setRelLabelRef}
            onUpdateRelLabel={handleUpdateRelLabel}
            onDeleteRel={handleDeleteRel}
          />

          <WhiteboardCardsLayer
            cards={cards}
            cardWidth={cardWidth}
            cardHeight={cardHeight}
            activeTemplate={activeTemplate}
            characters={characters}
            worldTerms={worldTerms}
            linkSourceId={linkSourceId}
            isLinkingMode={isLinkingMode}
            zOrder={elementZOrderRef.current}
            onCardRef={setCardEl}
            onCardPointerDown={(event, cardId) => {
              handleCardClickForLink(cardId);
              startDragCard(event, cardId);
            }}
            onCardContextMenu={handleCardContextMenu}
            onToggleCardType={handleToggleCardType}
            onDeleteCard={handleDeleteCard}
            onOpenCardDetail={onOpenCardDetail}
          />
          <WhiteboardItemsLayer
            cardsCount={cards.length}
            characters={characters}
            worldTerms={worldTerms}
            whiteboardItems={whiteboardItems}
            zOrder={elementZOrderRef.current}
            onRemove={handleRemoveWhiteboardItem}
            onPointerDown={startDragWbItem}
            onResizeStart={startResizeWbItem}
            onImageAspectRatio={handleImageAspectRatio}
            onRef={setWbItemEl}
          />        </div>

        {isLinkingMode && (
          <div className="pointer-events-none absolute top-4 left-1/2 z-20 -translate-x-1/2 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs text-foreground-secondary shadow-card">
            {linkSourceId ? '點選目標卡片完成連線' : '點選起點卡片'} · Esc 取消
          </div>
        )}

        <CardAddMenu
          open={contextMenu !== null}
          x={contextMenu?.x ?? 0}
          y={contextMenu?.y ?? 0}
          mode={contextMenu?.kind === 'card' ? 'card' : 'canvas'}
          cardId={contextMenu?.kind === 'card' ? contextMenu.cardId : undefined}
          template={activeTemplate}
          onSelect={handleAddMenuSelect}
          canPaste={canPaste}
          onPaste={handlePasteCard}
          onCopyCard={handleCopyCard}
          onDuplicateCard={handleDuplicateCard}
          onDeleteCard={handleDeleteCard}
          onClose={closeContextMenu}
        />
      </div>

      <WhiteboardDock
        themeColor={themeColor}
        stages={activeTemplate.stages}
        characters={characters}
        worldTerms={worldTerms}
        whiteboardItems={whiteboardItems}
        getCanvasCenter={getCanvasCenter}
        onAddWhiteboardItem={addWhiteboardItem}
        onAddPlotCard={handleAddPlotCard}
        onAddIdeaCard={handleAddIdeaCard}
        isLinkingMode={isLinkingMode}
        linkSourceId={linkSourceId}
        onToggleLinkingMode={handleToggleLinkingMode}
        onCancelLinkingMode={cancelLinkingMode}
        imageUploading={imageUploading}
        onImageUploadClick={handleImageUploadClick}
        zoomLabelRef={zoomLabelRef}
        onZoomOut={handleZoomOut}
        onZoomIn={handleZoomIn}
        onZoomReset={handleZoomReset}
        onFitAll={handleFitAll}
      />

      {/* Hidden image upload input */}
      <input
        ref={imageUploadRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleImageFileChange}
      />
    </div>
  );
}
