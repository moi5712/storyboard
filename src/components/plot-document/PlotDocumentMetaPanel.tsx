import { RefreshCw, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Card, Character, PlotCardLink, PlotGuide, TemplateStage, WorldTerm } from '../../types';
import {
  AnchorDropdown,
  AutoResizeTextarea,
  LevelSegmentField,
  CONFLICT_LEVEL_SEGMENTS,
  CONFLICT_LEVEL_LABELS,
  IMPORTANCE_LEVEL_SEGMENTS,
  IMPORTANCE_LEVEL_LABELS,
  MenuItem,
  PlotCardLinksField,
  RangeSlider,
  TagPickerField,
} from '../ui';
import { CharacterTagIcon, WorldTermTagIcon } from '../ui/SolidSvgIcon';
import { getCardPalette, cardColorToDisplay } from '../../utils/cardColors';
import { ColorSwatchPicker } from '../ui/ColorSwatchPicker';
import { cn } from '../../lib/cn';

type OverlayPatch = Partial<
  Pick<
    Card,
    | 'durationMinutes'
    | 'conflictLevel'
    | 'importanceLevel'
    | 'plotGuide'
    | 'content'
    | 'characterTags'
    | 'worldTags'
    | 'color'
    | 'stageId'
  >
>;

const PLOT_GUIDE_FIELDS = [
  { key: 'cause', label: '起因', placeholder: '什麼事件或動機觸發了這段劇情？' },
  { key: 'process', label: '經過', placeholder: '中間發生了哪些衝突或轉折？' },
  { key: 'result', label: '結果', placeholder: '最終如何收尾？目標是否達成？' },
  { key: 'impact', label: '影響', placeholder: '對故事、角色或世界觀造成什麼改變？' },
  { key: 'climax', label: '高潮', placeholder: '這段劇情張力最強的一刻是什麼？' },
] as const;

const metaActionBtnClass =
  'inline-flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-xs text-muted hover:bg-surface-hover hover:text-foreground';

export interface PlotDocumentMetaPanelProps {
  card: Card;
  stages: TemplateStage[];
  characters: Character[];
  worldTerms: WorldTerm[];
  plotLinks: PlotCardLink[];
  linkablePlotCards: { id: string; label: string; preview?: string }[];
  onDelete: () => void;
  onToggleType: () => void;
  onPatch: (patch: Partial<Card>, overlayPatch?: OverlayPatch) => void;
  onPlotLinksChange: (links: PlotCardLink[]) => void;
  onNavigateLinkedCard?: (cardId: string) => void;
  /** 是否已收錄於目前劇本（未收錄時結構定位顯示「未指定」） */
  isIncludedInScript?: boolean;
  /** 指定結構定位並收錄進目前劇本；空字串表示改回未收錄 */
  onStageChange?: (stageId: string) => void;
  className?: string;
}

export function PlotDocumentMetaPanel({
  card,
  stages,
  characters,
  worldTerms,
  plotLinks,
  linkablePlotCards,
  onDelete,
  onToggleType,
  onPatch,
  onPlotLinksChange,
  onNavigateLinkedCard,
  isIncludedInScript = true,
  onStageChange,
  className,
}: PlotDocumentMetaPanelProps) {
  const isPlot = card.type === 'plot';
  const hasTags = characters.length > 0 || worldTerms.length > 0;
  const [colorOpen, setColorOpen] = useState(false);
  const [stageOpen, setStageOpen] = useState(false);
  const plotSwatches = getCardPalette('plot');
  const colorDisplay =
    plotSwatches.find((s) => s.value.toUpperCase() === card.color.toUpperCase())?.display ??
    cardColorToDisplay(card.color);
  const scriptStageId = isIncludedInScript ? card.stageId : undefined;
  const selectedStageName = scriptStageId
    ? stages.find((s) => s.id === scriptStageId)?.name
    : undefined;

  useEffect(() => {
    setColorOpen(false);
    setStageOpen(false);
  }, [card.id]);

  const patchBoth = (patch: Partial<Card>, overlayPatch?: OverlayPatch) => {
    onPatch(patch, isPlot ? overlayPatch ?? patch : undefined);
  };

  const handleStageSelect = (stageId: string) => {
    setStageOpen(false);
    if (!stageId) {
      if (isIncludedInScript) {
        onStageChange?.('');
      }
      return;
    }
    onStageChange?.(stageId);
  };

  const updatePlotGuide = (key: keyof PlotGuide, value: string) => {
    const nextGuide = { ...(card.plotGuide ?? {}), [key]: value };
    patchBoth({ plotGuide: nextGuide }, { plotGuide: nextGuide });
  };

  return (
    <aside
      aria-label="卡片資訊"
      className={cn(
        'flex min-h-0 w-64 shrink-0 flex-col overflow-hidden border-l border-border bg-surface-muted/40 p-3',
        className
      )}
    >
      <div className="mb-3 flex h-6 shrink-0 items-center justify-between gap-1.5">
        <span className="shrink-0 text-xs font-medium leading-none text-foreground-secondary">
          卡片資訊
        </span>
        {isPlot && (
          <div className="flex min-w-0 items-center justify-end gap-1.5">
            <AnchorDropdown
              open={stageOpen}
              onOpenChange={setStageOpen}
              portal
              align="end"
              panelClassName="min-w-[9rem]"
              className="min-w-0 shrink"
              trigger={
                <button
                  type="button"
                  aria-label="結構定位"
                  aria-expanded={stageOpen}
                  onClick={() => setStageOpen((open) => !open)}
                  className="inline-flex h-6 max-w-full min-w-0 shrink items-center whitespace-nowrap rounded-full bg-surface px-2 text-xs leading-none text-foreground-secondary hover:bg-surface-hover hover:text-foreground"
                >
                  <span className="truncate">{selectedStageName || '未指定'}</span>
                </button>
              }
            >
              <MenuItem
                className={cn(!scriptStageId && 'bg-surface-muted font-semibold')}
                onClick={() => handleStageSelect('')}
              >
                未指定
              </MenuItem>
              {stages.map((stage) => (
                <MenuItem
                  key={stage.id}
                  className={cn(scriptStageId === stage.id && 'bg-surface-muted font-semibold')}
                  onClick={() => handleStageSelect(stage.id)}
                >
                  {stage.name}
                </MenuItem>
              ))}
            </AnchorDropdown>
            <AnchorDropdown
              open={colorOpen}
              onOpenChange={setColorOpen}
              portal
              align="end"
              panelClassName="w-max min-w-0 p-2"
              className="shrink-0"
              trigger={
                <button
                  type="button"
                  aria-label="卡片色彩"
                  aria-expanded={colorOpen}
                  onClick={() => setColorOpen((open) => !open)}
                  className="size-6 shrink-0 rounded-full"
                  style={{ backgroundColor: colorDisplay }}
                />
              }
            >
              <ColorSwatchPicker
                nowrap
                swatches={plotSwatches}
                value={card.color}
                onChange={(next) => {
                  patchBoth({ color: next }, { color: next });
                  setColorOpen(false);
                }}
              />
            </AnchorDropdown>
          </div>
        )}
      </div>

      <div className="ui-scrollbar-hide min-h-0 flex-1 overflow-x-hidden overflow-y-auto">
        <div className="flex flex-col gap-5 pb-1">
          {(hasTags || isPlot) && (
            <div className="flex flex-col gap-4">
              {hasTags && (
                <div className="space-y-2">
                  {characters.length > 0 && (
                    <TagPickerField
                      label="角色"
                      icon={<CharacterTagIcon />}
                      options={characters.map((char) => ({ id: char.id, label: char.name }))}
                      selected={card.characterTags ?? []}
                      onChange={(selected) =>
                        patchBoth({ characterTags: selected }, { characterTags: selected })
                      }
                      placeholder="搜尋角色…"
                    />
                  )}
                  {worldTerms.length > 0 && (
                    <TagPickerField
                      label="關聯標籤"
                      icon={<WorldTermTagIcon />}
                      options={worldTerms.map((term) => ({ id: term.id, label: term.name }))}
                      selected={card.worldTags ?? []}
                      onChange={(selected) =>
                        patchBoth({ worldTags: selected }, { worldTags: selected })
                      }
                      placeholder="搜尋設定詞…"
                    />
                  )}
                </div>
              )}

              {isPlot && (
                <div className="flex flex-col gap-2">
                  <RangeSlider
                    label="時長"
                    inputId={`doc-duration-${card.id}`}
                    value={card.durationMinutes ?? 5}
                    onChange={(value) =>
                      patchBoth({ durationMinutes: value }, { durationMinutes: value })
                    }
                    min={1}
                    max={60}
                    suffix="分鐘"
                  />

                  <LevelSegmentField
                    label="衝突等級"
                    value={card.conflictLevel ?? 0}
                    onChange={(value) =>
                      patchBoth(
                        { conflictLevel: value > 0 ? value : undefined },
                        { conflictLevel: value > 0 ? value : undefined }
                      )
                    }
                    segments={CONFLICT_LEVEL_SEGMENTS}
                    levelLabels={CONFLICT_LEVEL_LABELS}
                  />

                  <LevelSegmentField
                    label="重要等級"
                    value={card.importanceLevel ?? 0}
                    onChange={(value) =>
                      patchBoth(
                        { importanceLevel: value > 0 ? value : undefined },
                        { importanceLevel: value > 0 ? value : undefined }
                      )
                    }
                    segments={IMPORTANCE_LEVEL_SEGMENTS}
                    levelLabels={IMPORTANCE_LEVEL_LABELS}
                  />
                </div>
              )}
            </div>
          )}

          {isPlot && (
            <div className="flex flex-col gap-4 border-t border-border pt-5">
              <AutoResizeTextarea
                variant="body"
                value={card.content ?? ''}
                onChange={(e) => patchBoth({ content: e.target.value }, { content: e.target.value })}
                aria-label="規劃摘要"
                className="min-h-[4rem] rounded-lg bg-surface px-3 py-2 text-xs leading-relaxed"
                placeholder="規劃用摘要、情節要點…"
              />

              <div className="overflow-hidden rounded-lg bg-surface">
                <div className="divide-y divide-border/40">
                  {PLOT_GUIDE_FIELDS.map(({ key, label, placeholder }) => (
                    <div key={key} className="flex flex-col gap-1 px-2.5 py-2">
                      <span className="text-xs text-foreground-secondary">{label}</span>
                      <AutoResizeTextarea
                        variant="body"
                        value={card.plotGuide?.[key] ?? ''}
                        onChange={(e) => updatePlotGuide(key, e.target.value)}
                        className="w-full text-xs leading-5 shadow-none focus-visible:ring-0"
                        placeholder={placeholder}
                        minRows={1}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {isPlot && (
            <div className="border-t border-border pt-5">
              <PlotCardLinksField
                links={plotLinks}
                onChange={onPlotLinksChange}
                cardOptions={linkablePlotCards}
                onNavigateToCard={onNavigateLinkedCard}
                previewPlacement="left"
                linkCardClassName="bg-surface"
              />
            </div>
          )}
        </div>
      </div>

      <div className="mt-3 shrink-0 space-y-0.5 border-t border-border pt-3">
        <button type="button" onClick={onToggleType} className={metaActionBtnClass}>
          <RefreshCw size={12} className="shrink-0" />
          {isPlot ? '轉為靈感卡' : '轉為情節卡'}
        </button>
        <button
          type="button"
          onClick={onDelete}
          className={cn(metaActionBtnClass, 'hover:bg-destructive/10 hover:text-destructive')}
        >
          <Trash2 size={12} className="shrink-0" />
          刪除卡片
        </button>
      </div>
    </aside>
  );
}
