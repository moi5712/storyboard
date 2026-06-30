import { PALETTE_COLORS, ICONS, UI_COLORS } from "../constants";
import { Eraser, Trash2, Upload, X } from "lucide-react";
import { cn } from "../lib/utils";
import { getEdgeIcon, EDGE_ICON_KEYS } from "./CustomEdge";
import { ColorPaletteGrid } from "./ColorPaletteGrid";
import { SectionBlock } from "./SectionBlock";
import { SegmentedOptionGroup } from "./SegmentedOptionGroup";
import { DangerActionButton } from "./DangerActionButton";
import type { ChangeEvent } from "react";

interface EditorPanelProps {
  selectedElement: any; // Node or Edge
  elementType: 'node' | 'edge' | null;
  onUpdateNode: (id: string, data: any) => void;
  onUpdateEdge: (id: string, data: any) => void;
  onDeleteNode: (id: string) => void;
  onDeleteEdge: (id: string) => void;
  onClose: () => void;
}

export function EditorPanel({ 
  selectedElement, 
  elementType, 
  onUpdateNode, 
  onUpdateEdge, 
  onDeleteNode, 
  onDeleteEdge,
  onClose 
}: EditorPanelProps) {
  if (!selectedElement) return null;

  const edgeStyleOptions = [
    { value: "straight", label: "直線" },
    { value: "zigzag", label: "波浪" },
    { value: "jagged", label: "鋸齒" },
  ] as const;

  const strokePatternOptions = [
    { value: "solid", label: "實線" },
    { value: "dashed", label: "虛線" },
  ] as const;

  const relationLabelPresets = ["朋友", "喜歡", "討厭", "敵人", "信賴", "在意", "親情", "複雜"] as const;

  const handleImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          onUpdateNode(selectedElement.id, { icon: event.target.result as string });
        }
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="absolute top-auto bottom-0 md:bottom-auto left-0 md:left-auto md:right-4 md:top-24 w-full md:w-80 ui-card ui-layer-panel max-h-[50vh] md:max-h-[80vh] overflow-y-auto">
      <div className="flex justify-between items-center mb-6 p-6 pb-0">
        <h3 className="font-bold text-lg ui-text-brand">
          {elementType === 'node' ? '編輯人物' : '編輯關係線'}
        </h3>
        <button onClick={onClose} className="ui-btn ui-btn-icon p-2 bg-gray-100 hover:bg-gray-200 text-gray-600">
          <X size={16} />
        </button>
      </div>

      <div className="p-6 pt-4">
        {elementType === 'node' && (
          <div className="space-y-6">
            <SectionBlock label="名字">
              <input 
                type="text" 
                value={selectedElement.data.label || ''}
                onChange={(e) => onUpdateNode(selectedElement.id, { label: e.target.value })}
                className="ui-input"
                placeholder="輸入名字..."
              />
            </SectionBlock>

            <SectionBlock label="頭像">
              <div className="grid grid-cols-6 gap-2">
                <button
                  onClick={() => onUpdateNode(selectedElement.id, { icon: 'none' })}
                  className={cn(
                    "w-10 h-10 ui-option-btn text-sm text-gray-400",
                    (!selectedElement.data.icon || selectedElement.data.icon === 'none') ? "bg-gray-200 text-gray-600" : "bg-transparent hover:bg-gray-100"
                  )}
                  title="無頭像 (顯示名字首字)"
                >
                  無
                </button>
                <label
                  className={cn(
                    "w-10 h-10 ui-option-btn text-sm text-gray-400 cursor-pointer overflow-hidden",
                    selectedElement.data.icon?.startsWith('data:image/') ? "bg-gray-200 ui-text-brand" : "bg-transparent hover:bg-gray-100"
                  )}
                  title="上傳圖片 (支援 JPG, PNG 透明底)"
                >
                  <Upload size={16} />
                  <input 
                    type="file" 
                    accept="image/jpeg, image/png" 
                    className="hidden" 
                    onChange={handleImageUpload} 
                  />
                </label>
                {ICONS.map(icon => (
                  <button
                    key={icon}
                    onClick={() => onUpdateNode(selectedElement.id, { icon })}
                    className={cn(
                      "w-10 h-10 ui-option-btn text-xl",
                      selectedElement.data.icon === icon ? "bg-gray-200" : "bg-transparent hover:bg-gray-100"
                    )}
                  >
                    {icon}
                  </button>
                ))}
              </div>
            </SectionBlock>

            <SectionBlock label="背景色">
              <ColorPaletteGrid
                colors={PALETTE_COLORS}
                selectedValue={selectedElement.data.bgColor}
                onSelect={(value) => onUpdateNode(selectedElement.id, { bgColor: value })}
                showCustomPicker
              />
            </SectionBlock>
            
            <DangerActionButton
              onClick={() => { onDeleteNode(selectedElement.id); onClose(); }}
              label="刪除人物"
              icon={<Trash2 size={18} />}
            />
          </div>
        )}

        {elementType === 'edge' && (
          <div className="space-y-6">
            <SectionBlock label="關係說明">
              <div className="flex gap-2 items-center mb-2">
                <input
                  type="text"
                  value={selectedElement.data?.label || ''}
                  onChange={(e) => onUpdateEdge(selectedElement.id, { label: e.target.value })}
                  className="ui-input flex-1 min-w-0 mb-0"
                  placeholder="輸入說明..."
                />
                <button
                  type="button"
                  onClick={() => onUpdateEdge(selectedElement.id, { label: '' })}
                  className="shrink-0 p-2 rounded-lg border border-[var(--ui-color-card-border)] bg-white text-gray-500 hover:bg-gray-50 hover:text-gray-700"
                  title="清除文字"
                  aria-label="清除關係說明"
                >
                  <Eraser size={16} strokeWidth={2} />
                </button>
              </div>
              <div className="flex flex-wrap gap-2.5 mb-3">
                {relationLabelPresets.map((word) => (
                  <button
                    key={word}
                    type="button"
                    onClick={() => onUpdateEdge(selectedElement.id, { label: word })}
                    className={cn(
                      "ui-option-btn border-2 shrink-0 px-3 py-1.5 text-xs",
                      selectedElement.data?.label === word ? "ui-option-selected" : "ui-option-unselected"
                    )}
                  >
                    {word}
                  </button>
                ))}
              </div>

              <SectionBlock label="標籤圖示" className="mt-4">
              <div className="grid grid-cols-6 gap-2">
                <button
                  onClick={() => onUpdateEdge(selectedElement.id, { labelIcon: null })}
                  className={cn(
                    "w-10 h-10 ui-option-btn text-xs text-gray-400",
                    !selectedElement.data?.labelIcon ? "bg-gray-200 text-gray-600" : "bg-transparent hover:bg-gray-100"
                  )}
                  title="無圖示"
                >
                  無
                </button>
                {EDGE_ICON_KEYS.map(iconKey => (
                  <button
                    key={iconKey}
                    onClick={() => onUpdateEdge(selectedElement.id, { labelIcon: iconKey })}
                    className={cn(
                      "w-10 h-10 ui-option-btn",
                      selectedElement.data?.labelIcon === iconKey ? "bg-gray-200" : "bg-transparent hover:bg-gray-100"
                    )}
                  >
                    {getEdgeIcon(iconKey, UI_COLORS.mutedIcon)}
                  </button>
                ))}
              </div>
              </SectionBlock>
            </SectionBlock>

            <SectionBlock label="線條樣式">
              <SegmentedOptionGroup
                columnsClassName="grid-cols-3"
                buttonClassName="px-2 py-2 text-xs"
                options={edgeStyleOptions}
                value={(selectedElement.data?.edgeStyle || "straight") as "straight" | "zigzag" | "jagged"}
                onChange={(value) => onUpdateEdge(selectedElement.id, { edgeStyle: value })}
              />
            </SectionBlock>

            <SectionBlock label="線條畫法">
              <SegmentedOptionGroup
                options={strokePatternOptions}
                value={(selectedElement.data?.strokePattern || "solid") as "solid" | "dashed"}
                onChange={(value) => onUpdateEdge(selectedElement.id, { strokePattern: value })}
              />
            </SectionBlock>
            
            <SectionBlock label="箭頭方向">
              <SegmentedOptionGroup
                columnsClassName="grid-cols-3"
                buttonClassName="px-2 py-2 text-xs"
                options={[
                  { value: "none", label: "無" },
                  {
                    value: "one-way",
                    selected: selectedElement.data?.direction === "one-way" || selectedElement.data?.direction === "one-way-reverse",
                    onClick: () => {
                      const currentDir = selectedElement.data?.direction;
                      const newDir = currentDir === "one-way" ? "one-way-reverse" : "one-way";
                      onUpdateEdge(selectedElement.id, { direction: newDir });
                    },
                    label: (
                      <span className="inline-flex items-center gap-1">
                        單向
                        {selectedElement.data?.direction === "one-way-reverse" ? (
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M5 12L12 19M5 12L12 5"/></svg>
                        ) : (
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M19 12l-7 7M19 12l-7-7"/></svg>
                        )}
                      </span>
                    ),
                  },
                  { value: "bidirectional", label: "雙向" },
                ]}
                value={(selectedElement.data?.direction || "none") as "none" | "one-way" | "bidirectional"}
                onChange={(value) => onUpdateEdge(selectedElement.id, { direction: value })}
              />
            </SectionBlock>

            <SectionBlock label="線條顏色">
              <ColorPaletteGrid
                colors={PALETTE_COLORS}
                selectedValue={selectedElement.data?.color}
                onSelect={(value) => onUpdateEdge(selectedElement.id, { color: value })}
                showCustomPicker
              />
            </SectionBlock>

            <button
              onClick={() => onUpdateEdge(selectedElement.id, { curvature: 0 })}
              className="w-full ui-btn py-2 bg-gray-100 text-gray-600 hover:bg-gray-200"
            >
              重設曲度
            </button>
            
            <DangerActionButton
              onClick={() => { onDeleteEdge(selectedElement.id); onClose(); }}
              label="刪除關係"
              icon={<Trash2 size={18} />}
            />
          </div>
        )}
      </div>
    </div>
  );
}
