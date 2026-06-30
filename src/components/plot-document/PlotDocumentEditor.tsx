import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { Clapperboard } from 'lucide-react';
import type { Card, Character, MediaType, PlotCardLink, Script, TemplateStage, WorldTerm } from '../../types';
import type { CardBody } from '../../data/bodyBlocks';
import CardBodyEditor from '../CardBodyEditor';
import {
  EmptyState,
  AutoResizeTextarea,
  InlineTitleInput,
  Input,
  NavListItem,
  Sidebar,
  Button,
  StageAddDropdown,
  type ExistingPlotCardOption,
} from '../ui';
import { cn } from '../../lib/cn';
import { ensureBodyHasBlock, normalizeCardBody } from '../../utils/bodyBlocks';
import {
  getPlotCardsAvailableForScript,
  getEffectivePlotCard,
  getPlotLinkTargetIds,
  sanitizePlotLinks,
  updateScriptCardBody,
  excludePlotCardFromScript,
} from '../../utils/scriptCards';
import { applyStageToCard, MEDIA_LEVELS } from '../../data/templates';
import { DEFAULT_IDEA_COLOR, DEFAULT_PLOT_COLOR } from '../../utils/cardColors';
import { PlotDocumentMetaPanel } from './PlotDocumentMetaPanel';
import { PlotDocumentMetaToggle } from './PlotDocumentMetaToggle';
import { patchDocumentCard } from './patchDocumentCard';

const metaOpenKey = (projectId: string) => `plot_doc_meta_open_${projectId}`;

function readMetaOpen(projectId: string) {
  try {
    return localStorage.getItem(metaOpenKey(projectId)) === '1';
  } catch {
    return false;
  }
}

function writeMetaOpen(projectId: string, open: boolean) {
  try {
    localStorage.setItem(metaOpenKey(projectId), open ? '1' : '0');
  } catch {
    /* ignore */
  }
}

export interface PlotDocumentEditorProps {
  projectId: string;
  activeTemplateId: string;
  plotCards: Card[];
  cards: Card[];
  activeScript: Script;
  scripts: Script[];
  mediaType: MediaType;
  characters: Character[];
  worldTerms: WorldTerm[];
  onUpdateCards: (cards: Card[]) => void;
  onUpdateScripts: (scripts: Script[]) => void;
  onDeleteCard: (cardId: string) => void;
  stages: TemplateStage[];
  existingPlotCards?: ExistingPlotCardOption[];
  onAddPlotCard?: (stageId: string) => string;
  onAssignExistingPlotCard?: (cardId: string, stageId: string) => string;
  onAddIdeaCard?: () => string;
  className?: string;
}

export function PlotDocumentEditor({
  projectId,
  activeTemplateId,
  plotCards,
  cards,
  activeScript,
  scripts,
  mediaType,
  characters,
  worldTerms,
  onUpdateCards,
  onUpdateScripts,
  onDeleteCard,
  stages,
  existingPlotCards = [],
  onAddPlotCard,
  onAssignExistingPlotCard,
  onAddIdeaCard,
  className,
}: PlotDocumentEditorProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [metaOpen, setMetaOpen] = useState(() => readMetaOpen(projectId));
  const [query, setQuery] = useState('');
  const [titleDraft, setTitleDraft] = useState('');
  const [contentDraft, setContentDraft] = useState('');

  useEffect(() => {
    setMetaOpen(readMetaOpen(projectId));
  }, [projectId]);

  const setMetaPanelOpen = useCallback(
    (open: boolean) => {
      setMetaOpen(open);
      writeMetaOpen(projectId, open);
    },
    [projectId]
  );

  const includedPlotCards = useMemo(
    () => [...plotCards].sort((a, b) => a.order - b.order),
    [plotCards]
  );

  const availablePlotCards = useMemo(
    () => getPlotCardsAvailableForScript(cards, activeScript),
    [cards, activeScript]
  );

  const ideaCards = useMemo(
    () =>
      cards
        .filter((c) => c.type === 'idea')
        .sort((a, b) => a.title.localeCompare(b.title, 'zh-Hant')),
    [cards]
  );

  const sidebarSections = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matches = (card: Card) => !q || card.title.toLowerCase().includes(q);
    return [
      { id: 'included', label: '本劇情節', cards: includedPlotCards.filter(matches) },
      { id: 'available', label: '未收錄情節', cards: availablePlotCards.filter(matches) },
      { id: 'idea', label: '靈感卡', cards: ideaCards.filter(matches) },
    ].filter((section) => section.cards.length > 0);
  }, [includedPlotCards, availablePlotCards, ideaCards, query]);

  const allSidebarCards = useMemo(
    () => [...includedPlotCards, ...availablePlotCards, ...ideaCards],
    [includedPlotCards, availablePlotCards, ideaCards]
  );

  useEffect(() => {
    if (!allSidebarCards.length) {
      setSelectedId(null);
      return;
    }
    if (!selectedId || !allSidebarCards.some((card) => card.id === selectedId)) {
      setSelectedId(allSidebarCards[0]!.id);
    }
  }, [allSidebarCards, selectedId]);

  const selectedCard = useMemo(() => {
    const base = cards.find((card) => card.id === selectedId);
    if (!base) return null;
    const overlay = activeScript.cardOverlays[base.id];
    if (base.type === 'plot' && overlay?.included) {
      return getEffectivePlotCard(base, overlay);
    }
    return base;
  }, [cards, selectedId, activeScript]);

  const isIncludedPlot =
    selectedCard?.type === 'plot' && Boolean(activeScript.cardOverlays[selectedCard.id]?.included);

  const linkablePlotCards = useMemo(() => {
    if (!selectedCard) return [];
    return cards
      .filter((c) => c.type === 'plot' && c.id !== selectedCard.id)
      .map((c) => ({
        id: c.id,
        label: c.title,
        preview: c.content?.trim() || '',
      }));
  }, [cards, selectedCard]);

  const plotLinks = useMemo(() => {
    if (!selectedCard || selectedCard.type !== 'plot') return [];
    const validIds = getPlotLinkTargetIds(cards, selectedCard.id);
    return sanitizePlotLinks(selectedCard.plotLinks, validIds) ?? [];
  }, [selectedCard, cards]);

  useEffect(() => {
    setTitleDraft(selectedCard?.title ?? '');
    setContentDraft(selectedCard?.content ?? '');
  }, [selectedCard?.id, selectedCard?.title, selectedCard?.content]);

  const handlePatch = useCallback(
    (
      patch: Partial<Card>,
      overlayPatch?: Partial<
        Pick<
          Card,
          | 'stageId'
          | 'durationMinutes'
          | 'conflictLevel'
          | 'importanceLevel'
          | 'plotGuide'
          | 'content'
          | 'characterTags'
          | 'worldTags'
          | 'color'
        >
      > & { plotLinks?: PlotCardLink[] }
    ) => {
      if (!selectedId) return;
      const result = patchDocumentCard(
        cards,
        scripts,
        activeScript,
        selectedId,
        patch,
        overlayPatch
      );
      onUpdateCards(result.cards);
      onUpdateScripts(result.scripts);
    },
    [selectedId, cards, scripts, activeScript, onUpdateCards, onUpdateScripts]
  );

  const commitTitle = (raw: string) => {
    if (!selectedCard) return;
    const nextTitle = raw.trim() || '未命名';
    if (nextTitle === selectedCard.title) return;
    handlePatch({ title: nextTitle });
  };

  const commitContent = (raw: string) => {
    if (!selectedCard || selectedCard.type !== 'idea') return;
    if (raw === (selectedCard.content ?? '')) return;
    handlePatch({ content: raw });
  };

  const body = useMemo(
    () => normalizeCardBody(selectedCard?.body, mediaType),
    [selectedCard?.body, mediaType]
  );

  const editingBody = useMemo(
    () => (body.blocks.length > 0 ? body : ensureBodyHasBlock(body, mediaType)),
    [body, mediaType]
  );

  const handleBodyChange = (nextBody: CardBody) => {
    if (!selectedCard || selectedCard.type !== 'plot') return;
    if (isIncludedPlot) {
      const nextScript = updateScriptCardBody(activeScript, selectedCard.id, selectedCard, nextBody);
      onUpdateScripts(scripts.map((s) => (s.id === activeScript.id ? nextScript : s)));
      return;
    }
    onUpdateCards(
      cards.map((card) => (card.id === selectedCard.id ? { ...card, body: nextBody } : card))
    );
  };

  const handlePlotLinksChange = (links: PlotCardLink[]) => {
    if (!selectedCard || selectedCard.type !== 'plot') return;
    handlePatch({}, { plotLinks: links });
  };

  const handleToggleType = () => {
    if (!selectedCard) return;
    if (selectedCard.type === 'plot') {
      onUpdateCards(
        cards.map((c) =>
          c.id === selectedCard.id ? { ...c, type: 'idea' as const, color: DEFAULT_IDEA_COLOR } : c
        )
      );
      return;
    }
    const stageId = selectedCard.stageId ?? stages[0]?.id ?? '';
    const stageName = stages.find((s) => s.id === stageId)?.name;
    onUpdateCards(
      cards.map((c) => {
        if (c.id !== selectedCard.id) return c;
        return applyStageToCard(
          { ...c, type: 'plot', color: DEFAULT_PLOT_COLOR },
          activeTemplateId,
          stageId,
          stageName
        );
      })
    );
  };

  const handleStageChange = useCallback(
    (stageId: string) => {
      if (!selectedId) return;
      if (!stageId) {
        if (!isIncludedPlot) return;
        const nextScript = excludePlotCardFromScript(activeScript, cards, selectedId);
        onUpdateScripts(scripts.map((s) => (s.id === activeScript.id ? nextScript : s)));
        return;
      }
      onAssignExistingPlotCard?.(selectedId, stageId);
    },
    [
      selectedId,
      isIncludedPlot,
      activeScript,
      cards,
      scripts,
      onUpdateScripts,
      onAssignExistingPlotCard,
    ]
  );

  const handleDelete = () => {
    if (!selectedId || !selectedCard) return;
    if (!window.confirm(`確定刪除「${selectedCard.title}」？`)) return;
    onDeleteCard(selectedId);
  };

  const media = MEDIA_LEVELS[mediaType];

  useLayoutEffect(() => {
    if (!selectedId || selectedCard?.type !== 'idea') return;
    const raf = requestAnimationFrame(() => {
      const el = document.querySelector<HTMLTextAreaElement>('[data-idea-content]');
      if (!el) return;
      el.focus({ preventScroll: false });
      const len = el.value.length;
      el.setSelectionRange(len, len);
    });
    return () => cancelAnimationFrame(raf);
  }, [selectedId, selectedCard?.type]);

  const metaToggle = selectedCard ? (
    <PlotDocumentMetaToggle open={metaOpen} onToggle={() => setMetaPanelOpen(!metaOpen)} />
  ) : null;

  return (
    <div className={cn('relative flex h-full min-h-0 overflow-hidden bg-app text-foreground', className)}>
      <Sidebar
        aria-label="情節列表"
        className="hidden w-72 shrink-0 flex-col gap-3 border-r bg-surface-muted/40 p-3 md:flex"
      >
        <div className="shrink-0 space-y-2">
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜尋情節…"
          />
          {(onAddPlotCard || onAddIdeaCard) && (
            <div
              className={cn(
                'grid gap-2',
                onAddPlotCard && onAddIdeaCard ? 'grid-cols-2' : 'grid-cols-1'
              )}
            >
              {onAddPlotCard && (
                <StageAddDropdown
                  fullWidth
                  variant="dock"
                  mode="all"
                  stages={stages}
                  buttonLabel="+ 新增情節"
                  triggerClassName="w-full"
                  triggerVariant="primary"
                  onSelectNew={(stageId) => {
                    setSelectedId(onAddPlotCard(stageId));
                  }}
                  existingPlotCards={existingPlotCards}
                  onSelectExisting={(cardId, stageId) => {
                    const id = onAssignExistingPlotCard?.(cardId, stageId) ?? cardId;
                    setSelectedId(id);
                  }}
                />
              )}
              {onAddIdeaCard && (
                <Button
                  size="sm"
                  className="w-full min-w-0"
                  onClick={() => setSelectedId(onAddIdeaCard())}
                >
                  + 靈感卡
                </Button>
              )}
            </div>
          )}
        </div>

        <div className="ui-scrollbar-hide min-h-0 flex-1 overflow-y-auto">
          {sidebarSections.length === 0 ? (
            <p className="px-2 py-4 text-center text-xs text-muted">沒有符合的卡片</p>
          ) : (
            <div className="space-y-3">
              {sidebarSections.map((section) => (
                <div key={section.id} className="space-y-0.5">
                  <p className="ui-label-section px-2 py-1">{section.label}</p>
                  {section.cards.map((card) => (
                    <NavListItem
                      key={card.id}
                      active={card.id === selectedId}
                      trailing={
                        card.type === 'plot' && card.durationMinutes
                          ? `${card.durationMinutes}分`
                          : undefined
                      }
                      onClick={() => setSelectedId(card.id)}
                    >
                      {card.title}
                    </NavListItem>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      </Sidebar>

      <div className="flex min-h-0 min-w-0 flex-1 overflow-hidden">
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <section
            aria-label="文稿編輯"
            className="ui-scrollbar-hide flex-1 overflow-y-auto p-4 pb-dock"
          >
            {selectedCard?.type === 'plot' ? (
              <div className="mx-auto w-full max-w-3xl">
                <div className="mb-4 flex min-w-0 items-center gap-2">
                  <InlineTitleInput
                    value={titleDraft}
                    onChange={(e) => setTitleDraft(e.target.value)}
                    onBlur={() => commitTitle(titleDraft)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        (e.target as HTMLInputElement).blur();
                      }
                    }}
                    aria-label="情節標題"
                    placeholder="未命名"
                    className="h-7 min-w-0 flex-1 py-0 text-lg font-semibold leading-7"
                  />
                  {metaToggle}
                </div>

                <CardBodyEditor
                  key={selectedCard.id}
                  body={editingBody}
                  onChange={handleBodyChange}
                  characters={characters}
                  linkedCharacterIds={selectedCard.characterTags ?? []}
                  worldTerms={worldTerms}
                  mediaType={mediaType}
                  focusSelectionKey={selectedId}
                />
              </div>
            ) : selectedCard?.type === 'idea' ? (
              <div className="mx-auto w-full max-w-3xl">
                <div className="mb-4 flex min-w-0 items-center gap-2">
                  <InlineTitleInput
                    value={titleDraft}
                    onChange={(e) => setTitleDraft(e.target.value)}
                    onBlur={() => commitTitle(titleDraft)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        (e.target as HTMLInputElement).blur();
                      }
                    }}
                    aria-label="靈感卡標題"
                    placeholder="未命名"
                    className="h-7 min-w-0 flex-1 py-0 text-lg font-semibold leading-7"
                  />
                  {metaToggle}
                </div>
                <div className="ui-body-editor">
                  <div className="space-y-0.5">
                    <div className="ui-body-block group">
                      <div className="ui-body-block-grip w-5 shrink-0 self-start" aria-hidden />
                      <div className="ui-body-block-content min-w-0 flex-1">
                        <AutoResizeTextarea
                          variant="body"
                          data-idea-content
                          value={contentDraft}
                          onChange={(e) => setContentDraft(e.target.value)}
                          onBlur={() => commitContent(contentDraft)}
                          placeholder="記下靈感、片段、備註…"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <EmptyState
                icon={<Clapperboard size={28} className="text-muted" />}
                title={`尚無${media.secondLevel}`}
                hint="請在結構視圖新增情節後再編輯正文"
              />
            )}
          </section>
        </div>

        {metaOpen && selectedCard && (
          <PlotDocumentMetaPanel
            card={selectedCard}
            stages={stages}
            characters={characters}
            worldTerms={worldTerms}
            plotLinks={plotLinks}
            linkablePlotCards={linkablePlotCards}
            isIncludedInScript={isIncludedPlot}
            onStageChange={handleStageChange}
            onDelete={handleDelete}
            onToggleType={handleToggleType}
            onPatch={handlePatch}
            onPlotLinksChange={handlePlotLinksChange}
            onNavigateLinkedCard={setSelectedId}
          />
        )}
      </div>
    </div>
  );
}
