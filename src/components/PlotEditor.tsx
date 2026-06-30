import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { Card, TheoryTemplate, Character, WorldTerm, Script } from '../types';
import { applyStageToCard, MEDIA_LEVELS } from '../data/templates';
import { buildThemeVars, resolveThemeColor } from '../design/theme';
import { Trash2 } from 'lucide-react';
import { DEFAULT_PLOT_COLOR, DEFAULT_IDEA_COLOR, isDarkCardColor, cardUiClasses, cardUiOverlays } from '../utils/cardColors';
import { staggeredCardPosition } from '../utils/cardPlacement';
import { getCardPreviewText } from '../utils/bodyExport';
import { estimateBodyDuration } from '../utils/bodyBlocks';
import {
  getPlotCardsForScript,
  getPlotCardsAvailableForScript,
  assignPlotCardToStage,
  overlayFieldsFromEffectiveCard,
  reorderScriptPlotCards,
  removeCardFromAllScripts,
  DEFAULT_TIMELINE_TOTAL,
} from '../utils/scriptCards';
import { ToggleGroup, Input, Button, PageDock, EmptyState, StageAddDropdown, ScriptSwitcher } from './ui';
import { PlotDocumentEditor } from './plot-document';
import { CharacterAvatar } from './CharacterAvatar';
import { cn } from '../lib/cn';
import {
  getPlotEditorView,
  setPlotEditorView,
  type PlotEditorView,
} from '../lib/plotEditorView';

const CONFLICT_LEVEL_COLORS = [
  'bg-emerald-500/80',
  'bg-yellow-400/80',
  'bg-amber-500/80',
  'bg-orange-500/80',
  'bg-red-500/80',
];

type DragState = {
  cardId: string;
  pointerId: number;
  offsetX: number;
  offsetY: number;
  width: number;
  height: number;
  startClientX: number;
  startClientY: number;
  activated: boolean;
};

const DRAG_THRESHOLD_PX = 5;

type DropPreview = {
  stageId: string;
  index: number;
};

type WorkAreaPanDrag = {
  pointerId: number;
  captureEl: HTMLElement;
  sectionEl: HTMLElement;
  startX: number;
  startY: number;
  startScrollLeft: number;
  columnEl: HTMLDivElement | null;
  startScrollTop: number;
  mode: 'pending' | 'horizontal' | 'vertical';
};

const WORK_AREA_PAN_THRESHOLD_PX = 5;

/** findDropPreview 回傳的是「排除拖曳中卡片」後的索引，需轉成完整列表的 seqIndex */
function resolveDropLineIndex(
  stageScenes: Card[],
  draggedCardId: string | undefined,
  filteredIndex: number
): number | null {
  const filtered = draggedCardId
    ? stageScenes.filter((c) => c.id !== draggedCardId)
    : stageScenes;
  if (filteredIndex < 0 || filteredIndex >= filtered.length) return null;
  const targetId = filtered[filteredIndex]!.id;
  return stageScenes.findIndex((c) => c.id === targetId);
}

function isDropAtEnd(
  stageScenes: Card[],
  draggedCardId: string | undefined,
  filteredIndex: number
): boolean {
  const filtered = draggedCardId
    ? stageScenes.filter((c) => c.id !== draggedCardId)
    : stageScenes;
  return filteredIndex >= filtered.length;
}

type TimelineTooltipAlign = 'start' | 'center' | 'end';

/** 依場景在時間軸上的中心位置，避免 hover 卡左右被裁切（max-w 16rem ≈ 14%） */
function getTimelineTooltipAlign(centerPercent: number): TimelineTooltipAlign {
  const edgeMargin = 14;
  if (centerPercent < edgeMargin) return 'start';
  if (centerPercent > 100 - edgeMargin) return 'end';
  return 'center';
}

const TIMELINE_TOOLTIP_ALIGN_CLASS: Record<TimelineTooltipAlign, string> = {
  start: 'left-0 translate-x-0',
  center: 'left-1/2 -translate-x-1/2',
  end: 'right-0 left-auto translate-x-0',
};

interface PlotEditorProps {
  project: { id: string; themeColor?: string };
  activeScript: Script;
  scripts: Script[];
  cards: Card[];
  relationships: any[];
  characters: Character[];
  worldTerms: WorldTerm[];
  templates: TheoryTemplate[];
  onUpdateCards: (updatedCards: Card[]) => void;
  onUpdateScripts: (scripts: Script[]) => void;
  onSelectScript: (id: string) => void;
  onScriptTemplateChange: (scriptId: string, fromId: string, toId: string) => void;
  onOpenCardDetail: (card: Card) => void;
}

export default function PlotEditor({
  project,
  activeScript,
  scripts,
  cards,
  relationships,
  characters,
  worldTerms,
  templates,
  onUpdateCards,
  onUpdateScripts,
  onSelectScript,
  onScriptTemplateChange,
  onOpenCardDetail,
}: PlotEditorProps) {
  const [editorView, setEditorViewState] = useState<PlotEditorView>(() =>
    getPlotEditorView(project.id)
  );
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [dropPreview, setDropPreview] = useState<DropPreview | null>(null);
  const [ghostPos, setGhostPos] = useState({ x: 0, y: 0 });
  const [workAreaPanning, setWorkAreaPanning] = useState(false);
  const columnRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const workAreaPanRef = useRef<WorkAreaPanDrag | null>(null);
  const workAreaRef = useRef<HTMLElement>(null);
  const cardsRef = useRef(cards);
  cardsRef.current = cards;
  const scriptsRef = useRef(scripts);
  scriptsRef.current = scripts;
  const activeScriptRef = useRef(activeScript);
  activeScriptRef.current = activeScript;
  const dragStateRef = useRef(dragState);
  dragStateRef.current = dragState;

  const cancelDrag = useCallback(() => {
    setDragState(null);
    setDropPreview(null);
  }, []);

  useEffect(() => {
    setEditorViewState(getPlotEditorView(project.id));
  }, [project.id]);

  const setEditorView = useCallback(
    (view: PlotEditorView) => {
      setEditorViewState(view);
      setPlotEditorView(project.id, view);
    },
    [project.id]
  );

  // Get active template from current script
  const currentTemplate = templates.find((t) => t.id === activeScript.templateId) || templates[0];
  const media = MEDIA_LEVELS[activeScript.mediaType];
  const timelineTotal = activeScript.timelineTotal ?? DEFAULT_TIMELINE_TOTAL;

  const updateTimelineTotal = (raw: string) => {
    const parsed = parseInt(raw, 10);
    const next = Math.max(30, Math.min(480, Number.isFinite(parsed) ? parsed : DEFAULT_TIMELINE_TOTAL));
    onUpdateScripts(
      scripts.map((s) => (s.id === activeScript.id ? { ...s, timelineTotal: next } : s))
    );
  };

  const plotCards = useMemo(
    () => getPlotCardsForScript(cards, activeScript),
    [cards, activeScript]
  );

  const availablePlotCards = useMemo(
    () => getPlotCardsAvailableForScript(cards, activeScript),
    [cards, activeScript]
  );

  const existingPlotCardOptions = useMemo(
    () => availablePlotCards.map((c) => ({ id: c.id, title: c.title })),
    [availablePlotCards]
  );

  // Add scene card directly into a specific Stage
  const appendSceneToStage = (stageId: string): string => {
    const { x, y } = staggeredCardPosition(plotCards.length);
    const newCard: Card = {
      id: `card-${Date.now()}`,
      title: media.defaultSceneTitle,
      content: '',
      type: 'plot',
      color: DEFAULT_PLOT_COLOR,
      label: currentTemplate.stages.find((s) => s.id === stageId)?.name || '未命名階段',
      x,
      y,
      width: 260,
      height: 150,
      stageId,
      characterTags: [],
      worldTags: [],
      order: plotCards.length + 1,
      durationMinutes: 10, // Default to a standard 10 minutes scene
    };
    onUpdateCards([...cards, newCard]);
    const staged = applyStageToCard(newCard, activeScript.templateId, stageId, newCard.label);
    const overlay = overlayFieldsFromEffectiveCard(staged, activeScript.templateId, newCard.label);
    onUpdateScripts(
      scripts.map((s) =>
        s.id === activeScript.id
          ? { ...s, cardOverlays: { ...s.cardOverlays, [newCard.id]: overlay } }
          : s
      )
    );
    return newCard.id;
  };

  const appendIdeaCard = (): string => {
    const { x, y } = staggeredCardPosition(cards.length);
    const newCard: Card = {
      id: `card-${Date.now()}`,
      title: '新筆記',
      content: '',
      type: 'idea',
      color: DEFAULT_IDEA_COLOR,
      label: '筆記',
      x,
      y,
      width: 260,
      height: 150,
      characterTags: [],
      worldTags: [],
      order: cards.length + 1,
    };
    onUpdateCards([...cards, newCard]);
    return newCard.id;
  };

  const assignExistingPlotCardToStage = (cardId: string, stageId: string): string => {
    const { script, cards: nextCards } = assignPlotCardToStage(
      activeScript,
      cards,
      currentTemplate.stages,
      cardId,
      stageId
    );
    onUpdateCards(nextCards);
    onUpdateScripts(scripts.map((s) => (s.id === activeScript.id ? script : s)));
    return cardId;
  };

  const findDropPreview = useCallback(
    (clientX: number, clientY: number): DropPreview | null => {
      for (const stage of currentTemplate.stages) {
        const col = columnRefs.current.get(stage.id);
        if (!col) continue;

        const rect = col.getBoundingClientRect();
        const pad = 12;
        if (
          clientX < rect.left - pad ||
          clientX > rect.right + pad ||
          clientY < rect.top - pad ||
          clientY > rect.bottom + pad
        ) {
          continue;
        }

        const cardEls = col.querySelectorAll<HTMLElement>(
          '[data-scene-card]:not([data-dragging="true"])'
        );
        let index = cardEls.length;
        for (let i = 0; i < cardEls.length; i++) {
          const cardRect = cardEls[i].getBoundingClientRect();
          if (clientY < cardRect.top + cardRect.height / 2) {
            index = i;
            break;
          }
        }
        return { stageId: stage.id, index };
      }
      return null;
    },
    [currentTemplate.stages]
  );

  useEffect(() => {
    if (!dragState) return;

    const onMove = (e: PointerEvent) => {
      const active = dragStateRef.current;
      if (!active || e.pointerId !== active.pointerId) return;

      const dx = e.clientX - active.startClientX;
      const dy = e.clientY - active.startClientY;
      if (!active.activated) {
        if (Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
        const next = { ...active, activated: true };
        dragStateRef.current = next;
        setDragState(next);
      }

      setGhostPos({ x: e.clientX - active.offsetX, y: e.clientY - active.offsetY });
      setDropPreview(findDropPreview(e.clientX, e.clientY));
    };

    const finish = (e: PointerEvent) => {
      const active = dragStateRef.current;
      if (!active || e.pointerId !== active.pointerId) return;

      if (!active.activated) {
        const card = cardsRef.current.find((c) => c.id === active.cardId);
        if (card) onOpenCardDetail(card);
      } else {
        const preview = findDropPreview(e.clientX, e.clientY);
        if (preview) {
          const nextScript = reorderScriptPlotCards(
            activeScriptRef.current,
            cardsRef.current,
            currentTemplate.stages,
            active.cardId,
            preview.stageId,
            preview.index
          );
          onUpdateScripts(
            scriptsRef.current.map((s) => (s.id === nextScript.id ? nextScript : s))
          );
        }
      }
      setDragState(null);
      setDropPreview(null);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cancelDrag();
    };

    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', finish);
    document.addEventListener('pointercancel', finish);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('blur', cancelDrag);
    return () => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', finish);
      document.removeEventListener('pointercancel', finish);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('blur', cancelDrag);
    };
  }, [dragState, findDropPreview, currentTemplate.stages, onUpdateScripts, onOpenCardDetail, cancelDrag]);

  const handleScenePointerDown = (e: React.PointerEvent<HTMLDivElement>, sceneId: string) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button')) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const next: DragState = {
      cardId: sceneId,
      pointerId: e.pointerId,
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top,
      width: rect.width,
      height: rect.height,
      startClientX: e.clientX,
      startClientY: e.clientY,
      activated: false,
    };
    dragStateRef.current = next;
    setDragState(next);
    setGhostPos({ x: rect.left, y: rect.top });
    setDropPreview(null);
  };

  const handleWorkAreaPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (editorView !== 'stages') return;
    if (e.button !== 0) return;
    if (
      (e.target as HTMLElement).closest(
        '[data-scene-card], [data-no-pan], [data-stage-add-menu], [data-page-dock], [data-anchor-dropdown-menu]'
      )
    ) {
      return;
    }

    const sectionEl = e.currentTarget;

    e.preventDefault();
    sectionEl.setPointerCapture(e.pointerId);
    workAreaPanRef.current = {
      pointerId: e.pointerId,
      captureEl: sectionEl,
      sectionEl,
      startX: e.clientX,
      startY: e.clientY,
      startScrollLeft: sectionEl.scrollLeft,
      columnEl: null,
      startScrollTop: 0,
      mode: 'pending',
    };
  };

  const handlePanPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const pan = workAreaPanRef.current;
    if (!pan || pan.pointerId !== e.pointerId) return;

    const dx = e.clientX - pan.startX;
    const dy = e.clientY - pan.startY;

    if (pan.mode === 'pending') {
      if (Math.hypot(dx, dy) < WORK_AREA_PAN_THRESHOLD_PX) return;

      if (pan.sectionEl.scrollWidth > pan.sectionEl.clientWidth) {
        pan.mode = 'horizontal';
        setWorkAreaPanning(true);
      } else {
        return;
      }
    }

    if (pan.mode === 'horizontal') {
      pan.sectionEl.scrollLeft = pan.startScrollLeft - dx;
    } else if (pan.mode === 'vertical' && pan.columnEl) {
      pan.columnEl.scrollTop = pan.startScrollTop - dy;
    }
  };

  const finishPan = (e: React.PointerEvent<HTMLElement>) => {
    const pan = workAreaPanRef.current;
    if (!pan || pan.pointerId !== e.pointerId) return;

    pan.captureEl.releasePointerCapture(e.pointerId);
    workAreaPanRef.current = null;
    setWorkAreaPanning(false);
  };

  useEffect(() => {
    if (!workAreaPanning && !dragState?.activated) return;
    document.body.style.cursor = 'grabbing';
    return () => {
      document.body.style.cursor = '';
    };
  }, [workAreaPanning, dragState?.activated]);

  const deleteScene = (cardId: string) => {
    onUpdateCards(cards.filter((c) => c.id !== cardId));
    onUpdateScripts(removeCardFromAllScripts(scripts, cardId));
  };

  // Timeline Statistics Calculations
  let currentAccumulatedTime = 0;
  const orderedPlotSequence = [...plotCards].sort((a, b) => {
    // Sort by template stages order first, then secondary order inside stage
    const stageA = currentTemplate.stages.findIndex((s) => s.id === a.stageId);
    const stageB = currentTemplate.stages.findIndex((s) => s.id === b.stageId);
    if (stageA !== stageB) return stageA - stageB;
    return a.order - b.order;
  });

  const timelineSceneRows = useMemo(() => {
    let elapsed = 0;
    return orderedPlotSequence.map((scene, index) => {
      const dur = scene.durationMinutes || 5;
      const widthPercent = (dur / timelineTotal) * 100;
      const startPercent = (elapsed / timelineTotal) * 100;
      const centerPercent = startPercent + widthPercent / 2;
      elapsed += dur;
      return {
        scene,
        index,
        dur,
        widthPercent,
        isLast: index === orderedPlotSequence.length - 1,
        tooltipAlign: getTimelineTooltipAlign(centerPercent),
      };
    });
  }, [orderedPlotSequence, timelineTotal]);

  const draggedScene =
    dragState?.activated ? cards.find((c) => c.id === dragState.cardId) : null;
  const draggedUi = draggedScene ? cardUiClasses(draggedScene.color) : null;

  const handleWorkAreaWheel = useCallback((e: WheelEvent) => {
    if (editorView !== 'stages') return;

    const columnScroll = (e.target as HTMLElement).closest('[data-stage-scroll]');
    if (columnScroll instanceof HTMLElement && columnScroll.scrollHeight > columnScroll.clientHeight) {
      return;
    }

    const el = workAreaRef.current;
    if (!el || el.scrollWidth <= el.clientWidth) return;
    if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;

    el.scrollLeft += e.deltaY;
    e.preventDefault();
  }, [editorView]);

  useEffect(() => {
    const el = workAreaRef.current;
    if (!el) return;
    el.addEventListener('wheel', handleWorkAreaWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWorkAreaWheel);
  }, [handleWorkAreaWheel]);

  return (
    <div
      className="relative flex h-full min-h-0 flex-col overflow-hidden bg-app text-foreground"
      style={buildThemeVars(resolveThemeColor(project))}
    >
      {editorView === 'document' ? (
        <PlotDocumentEditor
          className="min-h-0 flex-1"
          projectId={project.id}
          activeTemplateId={activeScript.templateId}
          plotCards={plotCards}
          cards={cards}
          activeScript={activeScript}
          scripts={scripts}
          mediaType={activeScript.mediaType}
          characters={characters}
          worldTerms={worldTerms}
          onUpdateCards={onUpdateCards}
          onUpdateScripts={onUpdateScripts}
          onDeleteCard={deleteScene}
          stages={currentTemplate.stages}
          existingPlotCards={existingPlotCardOptions}
          onAddPlotCard={appendSceneToStage}
          onAssignExistingPlotCard={assignExistingPlotCardToStage}
          onAddIdeaCard={appendIdeaCard}
        />
      ) : (
      <section
        ref={workAreaRef}
        aria-label="情節編輯區"
        className={`min-h-0 flex-1 overflow-x-auto overflow-y-auto py-5 pb-dock md:py-6 ui-scroll-drag ${
          workAreaPanning ? 'ui-scroll-drag-active' : ''
        }`}
        onPointerDown={handleWorkAreaPointerDown}
        onPointerMove={handlePanPointerMove}
        onPointerUp={finishPan}
        onPointerCancel={finishPan}
      >
        {editorView === 'stages' ? (
          <>
          <div className="flex items-stretch gap-5 h-full min-h-full w-max px-5 md:px-6">
            {currentTemplate.stages.map((stage) => {
              const stageScenes = plotCards
                .filter((c) => c.stageId === stage.id)
                .sort((a, b) => a.order - b.order);

              const stageDuration = stageScenes.reduce(
                (acc, current) => acc + (current.durationMinutes || 0),
                0
              );

              const draggedId = dragState?.activated ? dragState.cardId : undefined;
              const dropFilteredIndex =
                dragState?.activated && dropPreview?.stageId === stage.id ? dropPreview.index : null;
              const dropLineIndex =
                dropFilteredIndex != null
                  ? resolveDropLineIndex(stageScenes, draggedId, dropFilteredIndex)
                  : null;
              const dropAtEnd =
                dropFilteredIndex != null && isDropAtEnd(stageScenes, draggedId, dropFilteredIndex);

              return (
                <div
                  key={stage.id}
                  data-stage-column
                  className={`w-80 shrink-0 flex flex-col min-h-0 h-full bg-surface-muted/50 rounded-xl overflow-hidden ${
                    dragState?.activated && dropPreview?.stageId === stage.id ? 'ring-1 ring-accent/30' : ''
                  }`}
                >
                  <div className="px-4 pt-4 pb-3 mb-3 border-b border-border shrink-0">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-semibold truncate leading-snug" title={stage.nameEn}>
                          {stage.name}
                        </h3>
                        <p className="text-xs text-muted font-mono mt-1">
                          {stageScenes.length} {media.unit}
                          {stageDuration > 0 && ` · ${stageDuration} ${media.durationUnit}`}
                          {` · ${stage.positionRatio}%`}
                        </p>
                      </div>
                      <StageAddDropdown
                        variant="column"
                        mode="all"
                        fixedStageId={stage.id}
                        stages={currentTemplate.stages}
                        onSelectNew={appendSceneToStage}
                        existingPlotCards={existingPlotCardOptions}
                        onSelectExisting={assignExistingPlotCardToStage}
                      />
                    </div>
                  </div>

                  <div
                    ref={(el) => {
                      if (el) columnRefs.current.set(stage.id, el);
                      else columnRefs.current.delete(stage.id);
                    }}
                    data-stage-scroll
                    className={`flex-1 min-h-0 space-y-3 overflow-y-auto px-4 ${
                      workAreaPanning ? 'ui-scroll-drag-active' : ''
                    }`}
                  >
                    {stageScenes.map((scene, seqIndex) => {
                      const taggedChars = characters.filter((c) => scene.characterTags?.includes(c.id));
                      const previewText = getCardPreviewText(scene);
                      const ui = cardUiClasses(scene.color);
                      const overlays = cardUiOverlays(scene.color);
                      const isDragging = dragState?.activated && dragState.cardId === scene.id;
                      const showDropLine = dropLineIndex != null && dropLineIndex === seqIndex;

                      return (
                        <React.Fragment key={scene.id}>
                          {showDropLine && <div className="h-0.5 rounded-full bg-accent shrink-0" />}

                          {isDragging ? (
                            <div data-dragging="true" className="h-0 overflow-hidden" aria-hidden />
                          ) : (
                          <div className="relative">
                            <div
                              data-scene-card={scene.id}
                              aria-label={`場景：${scene.title}`}
                              onPointerDown={(e) => handleScenePointerDown(e, scene.id)}
                              className={`group relative rounded-lg p-3 text-left flex flex-col gap-2 min-w-0 cursor-pointer active:cursor-grabbing touch-none select-none`}
                              style={{ backgroundColor: scene.color }}
                            >
                              <div className="flex items-center gap-2 min-h-[22px] min-w-0">
                                <h4
                                  className={`flex-1 min-w-0 text-sm font-medium leading-5 break-words ${ui.title}`}
                                >
                                  {scene.title}
                                </h4>
                                <button
                                  type="button"
                                  onMouseDown={(e) => e.stopPropagation()}
                                  onClick={() => deleteScene(scene.id)}
                                  className={`flex size-[22px] shrink-0 items-center justify-center rounded ${ui.iconBtnDanger}`}
                                  aria-label="刪除場景"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>

                              {previewText && (
                                <p className={`text-xs leading-relaxed break-words whitespace-pre-line ${ui.body}`}>
                                  {previewText}
                                </p>
                              )}

                              {(taggedChars.length > 0 || scene.durationMinutes) && (
                                <div className={`flex items-center justify-between text-xs ${ui.meta}`}>
                                  <div className="flex -space-x-1.5 shrink-0">
                                    {taggedChars.slice(0, 3).map((ch, i) => (
                                      <CharacterAvatar
                                        key={ch.id}
                                        name={ch.name}
                                        avatarColor={ch.avatarColor}
                                        avatarImage={ch.avatarImage}
                                        size="xs"
                                        className={cn('relative', `z-[${i}]`)}
                                        stackRingColor={scene.color}
                                        title={ch.name}
                                      />
                                    ))}
                                    {taggedChars.length > 3 && (
                                      <div
                                        className={`relative size-5 shrink-0 rounded-full flex items-center justify-center text-xs leading-none font-mono ${ui.overflowBadge}`}
                                        style={{
                                          zIndex: 3,
                                          backgroundColor: overlays.solidChip,
                                          boxShadow: `0 0 0 2px ${scene.color}`,
                                        }}
                                      >
                                        +{taggedChars.length - 3}
                                      </div>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    {scene.conflictLevel && (
                                      <div className="relative w-10 h-1.5 rounded-full bg-black/10 overflow-hidden" title={`衝突：${['','平靜','輕微','中等','激烈','高峰'][scene.conflictLevel]}`}>
                                        <div
                                          className={`absolute inset-y-0 left-0 rounded-full ${CONFLICT_LEVEL_COLORS[scene.conflictLevel - 1]}`}
                                          style={{ width: `${scene.conflictLevel * 20}%` }}
                                        />
                                      </div>
                                    )}
                                    {scene.importanceLevel && (
                                      <div className="relative w-10 h-1.5 rounded-full bg-black/10 overflow-hidden" title={`重要：${['','普通','次要','重要','關鍵','核心'][scene.importanceLevel]}`}>
                                        <div
                                          className="absolute inset-y-0 left-0 rounded-full bg-black/35"
                                          style={{ width: `${scene.importanceLevel * 20}%` }}
                                        />
                                      </div>
                                    )}
                                    {scene.durationMinutes ? (
                                      <span className="font-mono">
                                        {scene.body?.blocks?.length
                                          ? `${estimateBodyDuration(scene.body.blocks)}${media.durationUnit} / `
                                          : null}
                                        {scene.durationMinutes}
                                        {media.durationUnit}
                                      </span>
                                    ) : null}
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                          )}
                        </React.Fragment>
                      );
                    })}

                    {dropAtEnd && <div className="h-0.5 rounded-full bg-accent shrink-0" />}

                    {stageScenes.length === 0 && dragState?.activated && dropPreview?.stageId === stage.id && (
                      <div className="py-8 border border-dashed border-border rounded-lg" />
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {draggedScene && dragState && draggedUi && (
            <div
              className="fixed top-0 left-0 z-[100] pointer-events-none rounded-lg shadow-elevated p-3 will-change-transform"
              style={{
                width: dragState.width,
                transform: `translate3d(${ghostPos.x}px, ${ghostPos.y}px, 0)`,
                backgroundColor: draggedScene.color,
              }}
            >
              <h5 className={`text-sm font-medium line-clamp-2 ${draggedUi.title}`}>
                {draggedScene.title}
              </h5>
            </div>
          )}
          </>
        ) : (
          /* Linear Timeline beat visualizer */
          <div className="px-5 md:px-6 max-w-6xl mx-auto space-y-6">
            <h3 className="text-base font-semibold">節奏時間軸</h3>

            {orderedPlotSequence.length === 0 ? (
              <EmptyState title={`尚無${media.secondLevel}`} />
            ) : (
              <div className="space-y-1 pb-10">
                <div className="relative min-h-[7rem]">
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-1.5 rounded-full bg-surface-inset" />
                  {currentTemplate.stages.map((stage) => {
                    const ratio = stage.positionRatio;
                    const targetMinute = Math.round((ratio / 100) * timelineTotal);

                    return (
                      <div
                        key={stage.id}
                        className="absolute bottom-0 flex flex-col items-center -translate-x-1/2"
                        style={{ left: `${ratio}%` }}
                      >
                        <span className="text-xs text-foreground-secondary font-medium mb-1 max-w-[5.5rem] break-words text-center leading-snug">
                          {stage.name}
                        </span>
                        <span className="text-xs text-muted font-mono mb-1.5 whitespace-nowrap">
                          {targetMinute}
                          {media.durationUnit} · {ratio}%
                        </span>
                        <div className="flex flex-col items-center shrink-0">
                          <div className="size-2 rounded-full bg-surface-inset shrink-0" />
                          <div className="h-4 w-[2px] rounded-full bg-surface-inset shrink-0 -mt-1" />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="relative">
                  <div className="overflow-hidden rounded-xl border border-border bg-surface-inset">
                    <div className="flex h-14">
                      {timelineSceneRows.map(({ scene, dur, widthPercent, isLast }) => {
                        const dark = isDarkCardColor(scene.color);
                        return (
                          <div
                            key={scene.id}
                            className={`flex h-full min-w-0 shrink flex-col justify-center px-2 ${
                              isLast ? '' : 'border-r border-border/60'
                            }`}
                            style={{
                              width: `${widthPercent}%`,
                              flexBasis: `${widthPercent}%`,
                              backgroundColor: scene.color,
                            }}
                          >
                            <span
                              className={`text-xs font-semibold block truncate text-center leading-snug ${
                                dark ? 'text-white' : 'text-foreground'
                              }`}
                            >
                              {scene.title}
                            </span>
                            <span
                              className={`text-xs block text-center font-mono mt-1 ${
                                dark ? 'text-white/75' : 'text-foreground-secondary'
                              }`}
                            >
                              {dur}
                              {media.durationUnit}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="absolute inset-x-0 top-0 flex h-14">
                    {timelineSceneRows.map(({ scene, widthPercent, tooltipAlign }) => {
                      const previewText = getCardPreviewText(scene);
                      return (
                      <div
                        key={`hover-${scene.id}`}
                        className="group/scene relative h-full min-w-0 shrink"
                        style={{
                          width: `${widthPercent}%`,
                          flexBasis: `${widthPercent}%`,
                        }}
                      >
                        <button
                          type="button"
                          aria-label={`開啟場景：${scene.title}`}
                          className="absolute inset-0 z-10 cursor-pointer opacity-0"
                          onClick={() => onOpenCardDetail(scene)}
                        />
                        <div
                          role="tooltip"
                          className={`pointer-events-none absolute top-full z-30 mt-2 w-max max-w-[16rem] invisible opacity-0 group-hover/scene:visible group-hover/scene:opacity-100 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs text-left text-foreground shadow-elevated transition-opacity ${TIMELINE_TOOLTIP_ALIGN_CLASS[tooltipAlign]}`}
                        >
                          <p className="font-semibold leading-snug break-words">{scene.title}</p>
                          {previewText && (
                            <p className="text-foreground-secondary leading-relaxed break-words whitespace-pre-line mt-1">
                              {previewText}
                            </p>
                          )}
                        </div>
                      </div>
                    );})}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </section>
      )}

      <PageDock
        aria-label="情節編輯工具"
        left={
          <ToggleGroup<'stages' | 'timeline' | 'document'>
            aria-label="編輯檢視"
            items={[
              { value: 'stages', label: '結構' },
              { value: 'timeline', label: '時間軸' },
              { value: 'document', label: '文稿' },
            ]}
            value={editorView}
            onChange={setEditorView}
          />
        }
        center={
          <ScriptSwitcher
            scripts={scripts}
            activeScriptId={activeScript.id}
            templates={templates}
            onSelectScript={onSelectScript}
            onUpdateScripts={onUpdateScripts}
            onScriptTemplateChange={onScriptTemplateChange}
          />
        }
        right={
          <div className="flex items-center gap-2">
            <Input
              type="number"
              min={30}
              max={480}
              value={timelineTotal}
              onChange={(e) => updateTimelineTotal(e.target.value)}
              aria-label={`${media.timelineTotalLabel}總長`}
              className="ui-input-dock w-16 text-center font-mono"
              data-no-pan
              data-page-dock
            />
            <span className="text-xs text-muted whitespace-nowrap">{media.timelineTotalLabel}</span>
          </div>
        }
      />
    </div>
  );
}
