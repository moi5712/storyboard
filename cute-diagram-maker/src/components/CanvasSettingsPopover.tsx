import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { LayoutTemplate } from "lucide-react";
import type { CanvasBackground, CanvasPatternType } from "../constants";
import { CANVAS_LIGHT_COLORS, CANVAS_PATTERN_OPTIONS } from "../constants";
import { ColorSwatchButton } from "./ColorSwatchButton";
import { SectionBlock } from "./SectionBlock";
import { SegmentedOptionGroup } from "./SegmentedOptionGroup";

export interface CanvasSettingsPopoverProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  canvasBackground: CanvasBackground;
  setCanvasBackground: (next: CanvasBackground | ((prev: CanvasBackground) => CanvasBackground)) => void;
  diagramTitle: string;
  setDiagramTitle: (v: string) => void;
  diagramDescription: string;
  setDiagramDescription: (v: string) => void;
  showDiagramTitle: boolean;
  setShowDiagramTitle: (v: boolean) => void;
  showDiagramDescription: boolean;
  setShowDiagramDescription: (v: boolean) => void;
}

export function CanvasSettingsPopover({
  open,
  onOpenChange,
  canvasBackground,
  setCanvasBackground,
  diagramTitle,
  setDiagramTitle,
  diagramDescription,
  setDiagramDescription,
  showDiagramTitle,
  setShowDiagramTitle,
  showDiagramDescription,
  setShowDiagramDescription,
}: CanvasSettingsPopoverProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [panelPos, setPanelPos] = useState<{ left: number; top: number } | null>(null);

  const close = useCallback(() => onOpenChange(false), [onOpenChange]);

  useEffect(() => {
    if (!open) return;
    const updatePanelPosition = () => {
      const btn = buttonRef.current;
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      const panelWidth = Math.min(320, window.innerWidth - 16);
      const minCenter = 8 + panelWidth / 2;
      const maxCenter = window.innerWidth - 8 - panelWidth / 2;
      const rawCenter = rect.left + rect.width / 2;
      const left = Math.max(minCenter, Math.min(maxCenter, rawCenter));
      const top = rect.bottom + 8;
      setPanelPos({ left, top });
    };
    updatePanelPosition();

    /** capture：在 React Flow pane 等元件 stopPropagation 之前仍能收到，才能像 Editor 一樣點空白關閉 */
    const onPointerDownCapture = (e: PointerEvent) => {
      const target = e.target as Node;
      const inButtonArea = rootRef.current?.contains(target);
      const inPanel = panelRef.current?.contains(target);
      if (!inButtonArea && !inPanel) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    const onWindowChange = () => updatePanelPosition();

    document.addEventListener("pointerdown", onPointerDownCapture, true);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onWindowChange);
    window.addEventListener("scroll", onWindowChange, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDownCapture, true);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onWindowChange);
      window.removeEventListener("scroll", onWindowChange, true);
    };
  }, [open, close]);

  const patchBg = (patch: Partial<CanvasBackground>) => {
    setCanvasBackground((prev) => ({ ...prev, ...patch }));
  };

  return (
    <div className="relative shrink-0" ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => onOpenChange(!open)}
        className="ui-btn px-3 py-2 shrink-0 gap-2 border-2 border-gray-200 bg-white hover:bg-gray-50 text-gray-700"
        aria-expanded={open}
        aria-haspopup="dialog"
      >
        <LayoutTemplate size={20} className="shrink-0 text-gray-600" />
        <span className="whitespace-nowrap ui-tight-text text-sm font-extrabold">畫布</span>
      </button>

      {open && panelPos
        ? createPortal(
        <div
          ref={panelRef}
          className="fixed z-[50] w-[min(20rem,calc(100vw-1rem))] -translate-x-1/2 ui-card ui-layer-panel bg-white/70 backdrop-blur-xl p-4"
          style={{ left: panelPos.left, top: panelPos.top }}
          role="dialog"
          aria-label="畫布與標題設定"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <div className="space-y-4">
            <SectionBlock label="背景顏色">
              <div className="flex flex-wrap gap-2">
                {CANVAS_LIGHT_COLORS.map((c) => (
                  <div key={c.name}>
                    <ColorSwatchButton
                      color={c.color}
                      title={c.name}
                      selected={canvasBackground.fillColor === c.color}
                      sizeClassName="h-8 w-8"
                      onClick={() => patchBg({ fillColor: c.color })}
                    />
                  </div>
                ))}
              </div>
            </SectionBlock>

            <SectionBlock label="背景圖案">
              <SegmentedOptionGroup<CanvasPatternType>
                columnsClassName="grid-cols-3"
                buttonClassName="px-2 py-2 text-xs"
                value={canvasBackground.pattern}
                onChange={(pattern) => patchBg({ pattern })}
                options={[...CANVAS_PATTERN_OPTIONS].map((o) => ({
                  value: o.pattern,
                  label: o.name,
                }))}
              />
            </SectionBlock>

            <div className="space-y-3">
              <input
                type="text"
                value={diagramTitle}
                onChange={(e) => setDiagramTitle(e.target.value)}
                className="ui-input"
                placeholder="關係圖標題"
                maxLength={120}
              />
              <input
                type="text"
                value={diagramDescription}
                onChange={(e) => setDiagramDescription(e.target.value)}
                className="ui-input"
                placeholder="關係圖副標題"
                maxLength={500}
              />
              <label className="flex cursor-pointer items-center gap-2 text-sm font-bold text-[var(--ui-color-brand)]">
                <input
                  type="checkbox"
                  checked={showDiagramTitle || showDiagramDescription}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setShowDiagramTitle(checked);
                    setShowDiagramDescription(checked);
                  }}
                  className="ui-checkbox-cute"
                />
                在關係圖中顯示標題與說明
              </label>
            </div>
          </div>
        </div>
        , document.body)
        : null}
    </div>
  );
}
