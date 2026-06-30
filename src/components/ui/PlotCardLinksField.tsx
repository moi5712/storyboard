import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import type { PlotCardLink } from '../../types';
import { PLOT_LINK_TAGS, getPlotLinkTagLabel } from '../../data/plotLinkTags';
import { cn } from '../../lib/cn';
import { Label } from './Input';
import { AnchorDropdown, MenuItem } from './menu';
import { chipInlineInputClass } from './ChipTag';
import {
  InlineTagSelect,
  InlineTagSelectAddButton,
} from './InlineTagSelect';

export interface PlotCardLinkOption {
  id: string;
  label: string;
  color?: string;
  preview?: string;
}

export interface PlotCardLinksFieldProps {
  label?: string;
  links: PlotCardLink[];
  onChange: (links: PlotCardLink[]) => void;
  cardOptions: PlotCardLinkOption[];
  onNavigateToCard?: (cardId: string) => void;
  placeholder?: string;
  /** 卡片預覽 tooltip 位置（側欄等窄欄位建議用 left） */
  previewPlacement?: 'above' | 'left';
  /** 關聯卡片容器樣式（側欄可改 bg-surface） */
  linkCardClassName?: string;
  className?: string;
}

export interface PlotCardLinksFieldHandle {
  /** 將尚未確認的 draft 一併併入後回傳（供儲存前同步讀取） */
  commitPending: () => PlotCardLink[];
}

function newLinkId() {
  return `plink-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function PlotLinkTagSelect({
  tags,
  onToggle,
}: {
  tags: string[];
  onToggle: (tagId: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const availableTags = PLOT_LINK_TAGS.filter((tag) => !tags.includes(tag.id));

  return (
    <InlineTagSelect
      items={tags.map((tagId) => ({
        id: tagId,
        label: getPlotLinkTagLabel(tagId),
      }))}
      onRemove={onToggle}
      addTrigger={
        <AnchorDropdown
          open={open}
          onOpenChange={setOpen}
          portal
          placement="top"
          align="start"
          panelClassName="min-w-[8rem]"
          className="shrink-0"
          trigger={
            <InlineTagSelectAddButton
              open={open}
              onClick={() => setOpen((v) => !v)}
              emptyLabel="加入標籤"
              showEmptyLabel={tags.length === 0}
              aria-label="選擇標籤"
            />
          }
        >
          {availableTags.length === 0 ? (
            <div className="px-3 py-2 text-xs text-muted">已選全部標籤</div>
          ) : (
            availableTags.map((tag) => (
              <MenuItem
                key={tag.id}
                onClick={() => {
                  onToggle(tag.id);
                  setOpen(false);
                }}
              >
                {tag.label}
              </MenuItem>
            ))
          )}
        </AnchorDropdown>
      }
    />
  );
}

function PlotLinkCard({
  title,
  preview,
  tags,
  note,
  previewPlacement = 'above',
  onToggleTag,
  onNoteChange,
  onRemove,
  onOpen,
  onNoteEnter,
  className,
}: {
  title: string;
  preview?: string;
  tags: string[];
  note: string;
  previewPlacement?: 'above' | 'left';
  onToggleTag: (tagId: string) => void;
  onNoteChange: (note: string) => void;
  onRemove: () => void;
  onOpen?: () => void;
  onNoteEnter?: () => void;
  className?: string;
}) {
  const previewText = preview?.trim() ?? '';
  const showHoverPreview = Boolean(previewText || onOpen);
  const [hoverTooltip, setHoverTooltip] = useState<{
    x: number;
    y: number;
    placement: 'above' | 'left';
    visible: boolean;
  } | null>(null);
  const tooltipTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hideTooltip = useCallback(() => {
    setHoverTooltip((prev) => (prev ? { ...prev, visible: false } : null));
    tooltipTimerRef.current = setTimeout(() => setHoverTooltip(null), 180);
  }, []);

  const showTooltip = useCallback(
    (anchor: HTMLElement) => {
      if (!showHoverPreview) return;
      if (tooltipTimerRef.current) clearTimeout(tooltipTimerRef.current);
      const rect = anchor.getBoundingClientRect();
      const position =
        previewPlacement === 'left'
          ? { x: rect.left - 8, y: rect.top + rect.height / 2, placement: 'left' as const }
          : { x: rect.left, y: rect.top - 6, placement: 'above' as const };
      setHoverTooltip({ ...position, visible: false });
      requestAnimationFrame(() =>
        setHoverTooltip((prev) => (prev && !prev.visible ? { ...prev, visible: true } : prev))
      );
    },
    [showHoverPreview, previewPlacement]
  );

  const scheduleHideTooltip = useCallback(() => {
    if (tooltipTimerRef.current) clearTimeout(tooltipTimerRef.current);
    tooltipTimerRef.current = setTimeout(hideTooltip, 120);
  }, [hideTooltip]);

  useEffect(
    () => () => {
      if (tooltipTimerRef.current) clearTimeout(tooltipTimerRef.current);
    },
    []
  );

  return (
    <div
      className={cn(
        'min-w-0 space-y-1 rounded-lg py-2.5 pl-2.5 pr-2',
        className || 'bg-surface-muted'
      )}
    >
      <div className="flex min-w-0 items-center gap-1.5">
        <span
          className="line-clamp-2 flex min-h-5 min-w-0 flex-1 items-center text-xs font-medium leading-5 text-foreground"
          onMouseEnter={
            showHoverPreview
              ? (e) => showTooltip(e.currentTarget)
              : undefined
          }
          onMouseLeave={showHoverPreview ? scheduleHideTooltip : undefined}
        >
          {title}
        </span>
        <button
          type="button"
          onClick={onRemove}
          className="inline-flex size-5 shrink-0 items-center justify-center rounded text-muted hover:text-foreground"
          aria-label={`移除 ${title}`}
        >
          <X size={12} />
        </button>
      </div>

      <PlotLinkTagSelect tags={tags} onToggle={onToggleTag} />

      <input
        type="text"
        value={note}
        onChange={(e) => onNoteChange(e.target.value)}
        placeholder="備註"
        className={cn(chipInlineInputClass, 'w-full min-w-0 basis-full')}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            onNoteEnter?.();
          }
        }}
      />

      {hoverTooltip &&
        createPortal(
          <div
            className={cn(
              'fixed z-[200] max-w-[18rem] rounded-lg bg-surface-muted px-3 py-2 text-xs leading-relaxed shadow-elevated transition-opacity duration-150',
              hoverTooltip.visible ? 'opacity-100' : 'pointer-events-none opacity-0'
            )}
            style={{
              top: hoverTooltip.y,
              left: hoverTooltip.x,
              transform:
                hoverTooltip.placement === 'left'
                  ? 'translate(-100%, -50%)'
                  : 'translateY(-100%)',
            }}
            onMouseEnter={() => {
              if (tooltipTimerRef.current) clearTimeout(tooltipTimerRef.current);
            }}
            onMouseLeave={scheduleHideTooltip}
          >
            {previewText && (
              <p className="text-foreground-secondary line-clamp-4">{previewText}</p>
            )}
            {onOpen && (
              <div className={cn(previewText && 'mt-1.5', 'flex justify-end')}>
                <button
                  type="button"
                  className="text-xs text-muted transition-none hover:text-foreground"
                  onClick={onOpen}
                >
                  更多…
                </button>
              </div>
            )}
          </div>,
          document.body
        )}
    </div>
  );
}

export const PlotCardLinksField = forwardRef<PlotCardLinksFieldHandle, PlotCardLinksFieldProps>(
  function PlotCardLinksField(
    {
      label = '關聯劇情',
      links,
      onChange,
      cardOptions,
      onNavigateToCard,
      placeholder = '加入關聯劇情',
      previewPlacement = 'above',
      linkCardClassName,
      className,
    },
    ref
  ) {
  const [pickerOpen, setPickerOpen] = useState(false);

  const linkedIds = useMemo(() => new Set(links.map((l) => l.targetCardId)), [links]);
  const availableOptions = cardOptions.filter((o) => !linkedIds.has(o.id));

  const toggleLinkTag = (linkId: string, tagId: string) => {
    onChange(
      links.map((link) => {
        if (link.id !== linkId) return link;
        const tags = link.tags.includes(tagId)
          ? link.tags.filter((t) => t !== tagId)
          : [...link.tags, tagId];
        return { ...link, tags };
      })
    );
  };

  const updateLinkNote = (linkId: string, note: string) => {
    onChange(
      links.map((link) =>
        link.id === linkId ? { ...link, note: note.trim() || undefined } : link
      )
    );
  };

  const removeLink = (linkId: string) => {
    onChange(links.filter((l) => l.id !== linkId));
  };

  const buildLink = (targetCardId: string): PlotCardLink => ({
    id: newLinkId(),
    targetCardId,
    tags: [],
    note: undefined,
  });

  const pickTarget = (id: string) => {
    if (linkedIds.has(id)) return;
    onChange([...links, buildLink(id)]);
    setPickerOpen(false);
  };

  useImperativeHandle(
    ref,
    () => ({
      commitPending: () => links,
    }),
    [links]
  );

  return (
    <div className={cn('min-w-0 space-y-1.5', className)} data-body-menu-root>
      <div className="flex items-center justify-between gap-2">
        <Label className="shrink-0">{label}</Label>
        <AnchorDropdown
          open={pickerOpen}
          onOpenChange={setPickerOpen}
          portal
          placement="bottom"
          align="end"
          panelClassName="min-w-[10rem] max-h-60 overflow-y-auto"
          className="shrink-0"
          trigger={
            <button
              type="button"
              aria-expanded={pickerOpen}
              aria-label={placeholder}
              disabled={availableOptions.length === 0}
              onClick={() => setPickerOpen((open) => !open)}
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs text-muted hover:bg-surface-hover hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
            >
              {`+ ${placeholder}`}
            </button>
          }
        >
          {availableOptions.length === 0 ? (
            <div className="px-3 py-2 text-xs text-muted">沒有可選劇情</div>
          ) : (
            availableOptions.map((item) => (
              <MenuItem
                key={item.id}
                onClick={() => pickTarget(item.id)}
              >
                <span className="truncate">{item.label}</span>
              </MenuItem>
            ))
          )}
        </AnchorDropdown>
      </div>

      {links.length > 0 && (
        <div className="space-y-1.5">
          {links.map((link) => {
            const target = cardOptions.find((o) => o.id === link.targetCardId);
            if (!target) return null;

            return (
              <PlotLinkCard
                key={link.id}
                title={target.label}
                preview={target.preview}
                tags={link.tags}
                note={link.note ?? ''}
                previewPlacement={previewPlacement}
                className={linkCardClassName}
                onToggleTag={(tagId) => toggleLinkTag(link.id, tagId)}
                onNoteChange={(note) => updateLinkNote(link.id, note)}
                onRemove={() => removeLink(link.id)}
                onOpen={onNavigateToCard ? () => onNavigateToCard(target.id) : undefined}
              />
            );
          })}
        </div>
      )}
    </div>
  );
  }
);
