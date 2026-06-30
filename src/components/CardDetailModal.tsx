import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Card, Character, MediaType, WorldTerm, TheoryTemplate, PlotGuide, PlotCardLink, Script } from '../types';
import {
  EditModalShell,
  EditModalTabBar,
  TagPickerField,
  PlotCardLinksField,
  type PlotCardLinksFieldHandle,
  RangeSlider,
  ColorSwatchPicker,
  AutoResizeTextarea,
  InlineTitleInput,
  AnchorDropdown,
  MenuItem,
  LevelSegmentField,
  CONFLICT_LEVEL_SEGMENTS,
  CONFLICT_LEVEL_LABELS,
  IMPORTANCE_LEVEL_SEGMENTS,
  IMPORTANCE_LEVEL_LABELS,
} from './ui';
import { CharacterTagIcon, WorldTermTagIcon } from './ui/SolidSvgIcon';
import CardBodyEditor from './CardBodyEditor';
import CharacterEditModal from './CharacterEditModal';
import WorldTermEditModal from './WorldTermEditModal';
import {
  getPlotLinkTargetIds,
  sanitizePlotLinks,
  applyPlotLinksToCard,
} from '../utils/scriptCards';
import { getCardPalette, migrateCardColor, IDEA_CARD_COLOR, cardColorToDisplay } from '../utils/cardColors';
import { applyStageToCard } from '../data/templates';
import { normalizeCardBody, ensureBodyHasBlock, previewBodyText } from '../utils/bodyBlocks';
import type { CardBody } from '../data/bodyBlocks';
import { cn } from '../lib/cn';
import { ChevronLeft, ChevronRight, ChevronDown } from 'lucide-react';

type PlotEditorTab = 'outline' | 'body';

const PLOT_EDITOR_TABS: { value: PlotEditorTab; label: string }[] = [
  { value: 'outline', label: '大綱' },
  { value: 'body', label: '正文' },
];

interface CardDetailModalProps {
  card: Card;
  onClose: () => void;
  onSave: (result: {
    card: Card;
    scriptBodies?: { scriptId: string; body?: CardBody }[];
    scriptPlotLinks?: { scriptId: string; plotLinks?: PlotCardLink[] }[];
  }) => void;
  onDelete?: () => void;
  onNavigate?: (card: Card) => void;
  characters: Character[];
  worldTerms: WorldTerm[];
  templates: TheoryTemplate[];
  activeTemplateId: string;
  mediaType: MediaType;
  allCards?: Card[];
  scripts?: Script[];
  activeScriptId?: string;
  onSaveCharacter?: (char: Character) => void;
  onSaveWorldTerm?: (term: WorldTerm) => void;
}

export default function CardDetailModal({
  card,
  onClose,
  onSave,
  onDelete,
  onNavigate,
  characters,
  worldTerms,
  templates,
  activeTemplateId,
  mediaType,
  allCards,
  scripts = [],
  activeScriptId,
  onSaveCharacter,
  onSaveWorldTerm,
}: CardDetailModalProps) {
  const isPlot = card.type === 'plot';
  const hasScriptBodies = isPlot && scripts.length > 0;
  const [editorTab, setEditorTab] = useState<PlotEditorTab>('outline');
  const [editingScriptId, setEditingScriptId] = useState(activeScriptId ?? scripts[0]?.id ?? '');
  const [bodiesByScriptId, setBodiesByScriptId] = useState<Record<string, CardBody>>({});
  const [title, setTitle] = useState(card.title);
  const [content, setContent] = useState(card.content || '');
  const [body, setBody] = useState<CardBody>(() => normalizeCardBody(card.body, mediaType));
  const [color, setColor] = useState(() => migrateCardColor(card.color, card.type));
  const [stageId, setStageId] = useState(card.stageId || '');
  const [selectedChars, setSelectedChars] = useState<string[]>(card.characterTags || []);
  const [selectedWorld, setSelectedWorld] = useState<string[]>(card.worldTags || []);
  const [duration, setDuration] = useState(card.durationMinutes || 5);
  const [plotGuide, setPlotGuide] = useState<PlotGuide>(() => card.plotGuide || {});
  const [colorOpen, setColorOpen] = useState(false);
  const [stageOpen, setStageOpen] = useState(false);
  const [conflictLevel, setConflictLevel] = useState<number>(card.conflictLevel ?? 0);
  const [importanceLevel, setImportanceLevel] = useState<number>(card.importanceLevel ?? 0);
  const [plotLinks, setPlotLinks] = useState<PlotCardLink[]>([]);
  const plotLinksFieldRef = useRef<PlotCardLinksFieldHandle>(null);
  const [subCharModal, setSubCharModal] = useState<Character | null>(null);
  const [subTermModal, setSubTermModal] = useState<WorldTerm | null>(null);
  const [bodyScriptOpen, setBodyScriptOpen] = useState(false);

  const resolvedActiveScriptId = activeScriptId ?? scripts[0]?.id;

  const handleEditorTabChange = (tab: PlotEditorTab) => {
    setEditorTab(tab);
  };

  useEffect(() => {
    setEditorTab('outline');
    setTitle(card.title);
    setContent(card.content || '');
    setColor(migrateCardColor(card.color, card.type));
    setStageId(card.stageId || '');
    setSelectedChars(card.characterTags || []);
    setSelectedWorld(card.worldTags || []);
    setDuration(card.durationMinutes || 5);
    setPlotGuide(card.plotGuide || {});
    setConflictLevel(card.conflictLevel ?? 0);
    setImportanceLevel(card.importanceLevel ?? 0);

    const script = scripts.find((s) => s.id === resolvedActiveScriptId);
    const rawLinks = script?.cardOverlays[card.id]?.plotLinks ?? card.plotLinks;
    const validIds = allCards ? getPlotLinkTargetIds(allCards, card.id) : new Set<string>();
    setPlotLinks(sanitizePlotLinks(rawLinks, validIds) ?? []);

    if (!hasScriptBodies) {
      setBody(normalizeCardBody(card.body, mediaType));
      return;
    }

    const nextBodies: Record<string, CardBody> = {};
    for (const script of scripts) {
      const overlay = script.cardOverlays[card.id];
      const overlayBody = overlay?.included ? overlay.body : overlay?.body ?? card.body;
      nextBodies[script.id] = normalizeCardBody(overlayBody, script.mediaType);
    }
    setBodiesByScriptId(nextBodies);
    setEditingScriptId(activeScriptId ?? scripts[0]!.id);
  }, [card, mediaType, scripts, activeScriptId, hasScriptBodies, resolvedActiveScriptId, allCards]);

  const activeTemplate = templates.find((t) => t.id === activeTemplateId);

  const sortedPlotCards = useMemo(() => {
    if (!allCards || !activeTemplate) return [];
    return allCards
      .filter((c) => c.type === 'plot')
      .sort((a, b) => {
        const stageA = activeTemplate.stages.findIndex((s) => s.id === a.stageId);
        const stageB = activeTemplate.stages.findIndex((s) => s.id === b.stageId);
        if (stageA !== stageB) return stageA - stageB;
        return a.order - b.order;
      });
  }, [allCards, activeTemplate]);

  const currentIndex = sortedPlotCards.findIndex((c) => c.id === card.id);
  const prevCard = currentIndex > 0 ? sortedPlotCards[currentIndex - 1] : null;
  const nextCard = currentIndex < sortedPlotCards.length - 1 ? sortedPlotCards[currentIndex + 1] : null;

  const linkablePlotCards = useMemo(() => {
    if (!allCards) return [];
    return allCards
      .filter((c) => c.type === 'plot' && c.id !== card.id)
      .map((c) => ({
        id: c.id,
        label: c.title,
        color: c.color,
        preview: previewBodyText(c.body) || c.content?.trim() || '',
      }));
  }, [allCards, card.id]);

  const editingScript = scripts.find((s) => s.id === editingScriptId);
  const editingMediaType = editingScript?.mediaType ?? mediaType;
  const editingBody = hasScriptBodies
    ? bodiesByScriptId[editingScriptId] ?? normalizeCardBody(undefined, editingMediaType)
    : body;

  useEffect(() => {
    if (editorTab !== 'body') return;
    if (hasScriptBodies) {
      if (editingBody.blocks.length === 0) {
        setBodiesByScriptId((prev) => ({
          ...prev,
          [editingScriptId]: ensureBodyHasBlock(editingBody, editingMediaType),
        }));
      }
      return;
    }
    if (body.blocks.length === 0) {
      setBody(ensureBodyHasBlock(body, mediaType));
    }
  }, [editorTab, body, mediaType, hasScriptBodies, editingBody, editingMediaType, editingScriptId]);

  const hasTags = characters.length > 0 || worldTerms.length > 0;
  const plotSwatches = getCardPalette('plot');
  const colorDisplay =
    plotSwatches.find((s) => s.value.toUpperCase() === color.toUpperCase())?.display ??
    cardColorToDisplay(color);
  const selectedStageName = activeTemplate?.stages.find((s) => s.id === stageId)?.name;

  const bodyScriptSwitcher =
    hasScriptBodies && scripts.length > 1 ? (
      <AnchorDropdown
        open={bodyScriptOpen}
        onOpenChange={setBodyScriptOpen}
        align="start"
        panelClassName="min-w-[8rem]"
        trigger={
          <button
            type="button"
            aria-label="切換劇本正文"
            aria-expanded={bodyScriptOpen}
            onClick={() => setBodyScriptOpen((open) => !open)}
            className="inline-flex max-w-[8rem] shrink-0 items-center gap-1 truncate rounded-md px-2 py-1 text-xs text-muted hover:bg-surface-hover hover:text-foreground"
          >
            <span className="truncate">{editingScript?.name ?? '劇本'}</span>
            <ChevronDown size={12} className="shrink-0 opacity-60" strokeWidth={2} />
          </button>
        }
      >
        {scripts.map((script) => (
          <MenuItem
            key={script.id}
            className={cn(script.id === editingScriptId && 'bg-surface-muted font-semibold')}
            onClick={() => {
              setEditingScriptId(script.id);
              setBodyScriptOpen(false);
            }}
          >
            {script.name}
          </MenuItem>
        ))}
      </AnchorDropdown>
    ) : null;

  const buildSavedResult = (linksToSave: PlotCardLink[] = plotLinks): {
    card: Card;
    scriptBodies?: { scriptId: string; body?: CardBody }[];
    scriptPlotLinks?: { scriptId: string; plotLinks?: PlotCardLink[] }[];
  } => {
    const stageName =
      card.type === 'plot'
        ? activeTemplate?.stages.find((s) => s.id === stageId)?.name
        : undefined;

    const savedGuide = isPlot
      ? Object.values(plotGuide).some((v) => v?.trim())
        ? plotGuide
        : undefined
      : undefined;

    let globalCard: Card = {
      ...card,
      title: title.trim() || '未命名卡片',
      content,
      color: card.type === 'idea' ? IDEA_CARD_COLOR : color,
      characterTags: selectedChars,
      worldTags: selectedWorld,
    };

    if (isPlot) {
      globalCard = applyPlotLinksToCard(
        {
          ...globalCard,
          plotGuide: savedGuide,
          durationMinutes: duration,
          conflictLevel: conflictLevel > 0 ? conflictLevel : undefined,
          importanceLevel: importanceLevel > 0 ? importanceLevel : undefined,
        },
        linksToSave.length > 0 ? linksToSave : undefined
      );
      if (stageId) {
        globalCard = applyStageToCard(globalCard, activeTemplateId, stageId, stageName);
      }
    }

    if (!hasScriptBodies) {
      const savedBody = isPlot && body.blocks.length > 0 ? body : undefined;
      const result: {
        card: Card;
        scriptPlotLinks?: { scriptId: string; plotLinks?: PlotCardLink[] }[];
      } = {
        card: isPlot ? { ...globalCard, body: savedBody } : globalCard,
      };
      if (isPlot && resolvedActiveScriptId) {
        result.scriptPlotLinks = [
          {
            scriptId: resolvedActiveScriptId,
            plotLinks: linksToSave.length > 0 ? linksToSave : undefined,
          },
        ];
      }
      return result;
    }

    const scriptBodies = scripts.map((script) => {
      const scriptBody = bodiesByScriptId[script.id];
      const savedBody =
        scriptBody && scriptBody.blocks.length > 0 ? scriptBody : undefined;
      return { scriptId: script.id, body: savedBody };
    });

    return {
      card: globalCard,
      scriptBodies,
      scriptPlotLinks: resolvedActiveScriptId
        ? [
            {
              scriptId: resolvedActiveScriptId,
              plotLinks: linksToSave.length > 0 ? linksToSave : undefined,
            },
          ]
        : undefined,
    };
  };

  const resolveLinksForSave = () =>
    plotLinksFieldRef.current?.commitPending() ?? plotLinks;

  const handleSave = () => {
    const linksToSave = resolveLinksForSave();
    setPlotLinks(linksToSave);
    onSave(buildSavedResult(linksToSave));
    onClose();
  };

  const handleNavigateTo = (targetCard: Card) => {
    const linksToSave = resolveLinksForSave();
    setPlotLinks(linksToSave);
    onSave(buildSavedResult(linksToSave));
    onNavigate?.(targetCard);
  };

  const handleNavigateToLinkedCard = (cardId: string) => {
    const target = allCards?.find((c) => c.id === cardId);
    if (target) handleNavigateTo(target);
  };

  const tagPickerSection = hasTags ? (
    <div className="space-y-1">
      {characters.length > 0 && (
        <TagPickerField
          label="角色"
          icon={<CharacterTagIcon />}
          options={characters.map((char) => ({
            id: char.id,
            label: char.name,
          }))}
          selected={selectedChars}
          onChange={setSelectedChars}
          placeholder="搜尋角色…"
        />
      )}
      {worldTerms.length > 0 && (
        <TagPickerField
          label="關聯標籤"
          icon={<WorldTermTagIcon />}
          options={worldTerms.map((term) => ({
            id: term.id,
            label: term.name,
          }))}
          selected={selectedWorld}
          onChange={setSelectedWorld}
          placeholder="搜尋設定詞…"
        />
      )}
    </div>
  ) : null;

  const plotLinksSection = isPlot ? (
    <PlotCardLinksField
      ref={plotLinksFieldRef}
      links={plotLinks}
      onChange={setPlotLinks}
      cardOptions={linkablePlotCards}
      onNavigateToCard={onNavigate ? handleNavigateToLinkedCard : undefined}
    />
  ) : null;

  // Plot 卡的側欄
  const plotAsideContent = isPlot ? (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div className="flex flex-col gap-2">
        <RangeSlider
          label="時長"
          inputId="card-duration"
          value={duration}
          onChange={setDuration}
          min={1}
          max={60}
          suffix="分鐘"
        />

        <LevelSegmentField
          label="衝突等級"
          value={conflictLevel}
          onChange={setConflictLevel}
          segments={CONFLICT_LEVEL_SEGMENTS}
          levelLabels={CONFLICT_LEVEL_LABELS}
        />

        <LevelSegmentField
          label="重要等級"
          value={importanceLevel}
          onChange={setImportanceLevel}
          segments={IMPORTANCE_LEVEL_SEGMENTS}
          levelLabels={IMPORTANCE_LEVEL_LABELS}
        />
      </div>

      {(prevCard || nextCard) && (
        <div className="mt-auto space-y-3 border-t border-border pt-4">
          {prevCard && (
            <button
              type="button"
              onClick={() => handleNavigateTo(prevCard)}
              className="group w-full rounded-md py-1 text-left"
            >
              <div className="mb-0.5 flex items-center gap-1 text-[10px] text-muted group-hover:text-foreground-secondary">
                <ChevronLeft size={11} className="shrink-0" strokeWidth={2} />
                <span>接續</span>
              </div>
              <p className="break-words text-xs font-medium leading-snug text-foreground-secondary group-hover:text-foreground">
                {prevCard.title}
              </p>
            </button>
          )}
          {nextCard && (
            <button
              type="button"
              onClick={() => handleNavigateTo(nextCard)}
              className="group w-full rounded-md py-1 text-left"
            >
              <div className="mb-0.5 flex items-center gap-1 text-[10px] text-muted group-hover:text-foreground-secondary">
                <ChevronRight size={11} className="shrink-0" strokeWidth={2} />
                <span>發展</span>
              </div>
              <p className="break-words text-xs font-medium leading-snug text-foreground-secondary group-hover:text-foreground">
                {nextCard.title}
              </p>
            </button>
          )}
        </div>
      )}
    </div>
  ) : null;

  return (
    <>
    <EditModalShell
      ariaLabel="卡片詳情"
      modalClassName={isPlot ? 'max-w-3xl' : 'max-w-lg'}
      onClose={onClose}
      onSave={handleSave}
      onDelete={onDelete}
      headerLeading={
        isPlot ? (
          <AnchorDropdown
            open={colorOpen}
            onOpenChange={setColorOpen}
            align="start"
            panelClassName="w-max min-w-0 p-2"
            trigger={
              <button
                type="button"
                aria-label="卡片色彩"
                aria-expanded={colorOpen}
                onClick={() => setColorOpen((open) => !open)}
                className="size-5 shrink-0 rounded-full"
                style={{ backgroundColor: colorDisplay }}
              />
            }
          >
            <ColorSwatchPicker
              nowrap
              swatches={plotSwatches}
              value={color}
              onChange={(next) => {
                setColor(next);
                setColorOpen(false);
              }}
            />
          </AnchorDropdown>
        ) : undefined
      }
      title={
        <InlineTitleInput
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="h-7 w-full py-0 text-xl font-semibold leading-7"
        />
      }
      tabs={
        isPlot ? (
          <EditModalTabBar items={PLOT_EDITOR_TABS} value={editorTab} onChange={handleEditorTabChange} />
        ) : undefined
      }
      headerExtra={
        isPlot && activeTemplate ? (
          <AnchorDropdown
            open={stageOpen}
            onOpenChange={setStageOpen}
            align="end"
            panelClassName="min-w-[10rem]"
            trigger={
              <button
                type="button"
                aria-label="結構定位"
                aria-expanded={stageOpen}
                onClick={() => setStageOpen((open) => !open)}
                className="inline-flex h-7 max-w-[9rem] items-center truncate rounded-full border border-transparent bg-surface-hover px-3 text-xs leading-none text-foreground transition-none"
              >
                {selectedStageName || '未指定'}
              </button>
            }
          >
            <MenuItem
              className={cn(!stageId && 'bg-surface-muted font-semibold')}
              onClick={() => {
                setStageId('');
                setStageOpen(false);
              }}
            >
              未指定
            </MenuItem>
            {activeTemplate.stages.map((stage) => (
              <MenuItem
                key={stage.id}
                className={cn(stageId === stage.id && 'bg-surface-muted font-semibold')}
                onClick={() => {
                  setStageId(stage.id);
                  setStageOpen(false);
                }}
              >
                {stage.name}
              </MenuItem>
            ))}
          </AnchorDropdown>
        ) : undefined
      }
      aside={isPlot ? plotAsideContent : undefined}
    >
      {isPlot && editorTab === 'body' ? (
        <CardBodyEditor
          key={editingScriptId}
          headerPrefix={bodyScriptSwitcher}
          body={editingBody}
          onChange={(next) => {
            if (hasScriptBodies) {
              setBodiesByScriptId((prev) => ({ ...prev, [editingScriptId]: next }));
            } else {
              setBody(next);
            }
          }}
          characters={characters}
          linkedCharacterIds={selectedChars}
          worldTerms={worldTerms}
          mediaType={editingMediaType}
          onOpenCharacter={onSaveCharacter ? (char) => setSubCharModal(char) : undefined}
          onOpenTerm={onSaveWorldTerm ? (term) => setSubTermModal(term) : undefined}
        />
      ) : (
        <div className="space-y-4">
          {tagPickerSection}

          <AutoResizeTextarea
            id="card-content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="min-h-[200px] flex-1 leading-relaxed"
            placeholder={isPlot ? '規劃用摘要、情節要點…' : undefined}
          />

          {isPlot && (
            <div className="overflow-hidden rounded-lg bg-surface-muted">
              <div className="divide-y divide-border/40">
                {(
                  [
                    { key: 'cause',   label: '起因', placeholder: '什麼事件或動機觸發了這段劇情？' },
                    { key: 'process', label: '經過', placeholder: '中間發生了哪些衝突或轉折？' },
                    { key: 'result',  label: '結果', placeholder: '最終如何收尾？目標是否達成？' },
                    { key: 'impact',  label: '影響', placeholder: '對故事、角色或世界觀造成什麼改變？' },
                    { key: 'climax',  label: '高潮', placeholder: '這段劇情張力最強的一刻是什麼？' },
                  ] as const
                ).map(({ key, label, placeholder }) => (
                  <div key={key} className="flex items-start gap-2 px-3 py-2">
                    <span className="w-8 shrink-0 pt-0.5 text-sm font-normal leading-5 text-foreground-secondary">{label}</span>
                    <AutoResizeTextarea
                      value={plotGuide[key] || ''}
                      onChange={(e) => setPlotGuide((prev) => ({ ...prev, [key]: e.target.value }))}
                      className="flex-1 rounded-none border-0 bg-transparent p-0 text-sm leading-5 text-foreground shadow-none outline-none placeholder:text-muted focus:outline-none focus-visible:ring-0"
                      placeholder={placeholder}
                      minRows={1}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {plotLinksSection}
        </div>
      )}
    </EditModalShell>

    {subCharModal && onSaveCharacter && (
      <CharacterEditModal
        character={subCharModal}
        isNew={false}
        characters={characters}
        onSave={(updated) => { onSaveCharacter(updated); setSubCharModal(null); }}
        onDelete={undefined}
        onClose={() => setSubCharModal(null)}
      />
    )}

    {subTermModal && onSaveWorldTerm && (
      <WorldTermEditModal
        term={subTermModal}
        isNew={false}
        characters={characters}
        worldTerms={worldTerms}
        onSave={(updated) => { onSaveWorldTerm(updated); setSubTermModal(null); }}
        onDelete={undefined}
        onClose={() => setSubTermModal(null)}
      />
    )}
  </>
  );
}
