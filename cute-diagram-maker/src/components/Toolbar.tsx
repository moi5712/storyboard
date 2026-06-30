import { useRef, type ChangeEvent } from "react";
import { Download, FolderInput, Plus, Link, Save } from "lucide-react";
import type { CanvasBackground } from "../constants";
import { CanvasSettingsPopover } from "./CanvasSettingsPopover";
import { ToolbarActionButton } from "./ToolbarActionButton";

interface ToolbarProps {
  onAddNode: () => void;
  onExport: () => void;
  onExportProject: () => void;
  onImportProjectFromFile: (file: File) => void;
  canvasSettingsOpen: boolean;
  setCanvasSettingsOpen: (open: boolean) => void;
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
  isConnectingMode: boolean;
  toggleConnectingMode: () => void;
}

export function Toolbar({
  onAddNode,
  onExport,
  onExportProject,
  onImportProjectFromFile,
  canvasSettingsOpen,
  setCanvasSettingsOpen,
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
  isConnectingMode,
  toggleConnectingMode,
}: ToolbarProps) {
  const importInputRef = useRef<HTMLInputElement>(null);

  const onImportInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) onImportProjectFromFile(file);
  };

  return (
    <div className="absolute top-4 left-1/2 flex w-max max-w-[calc(100vw-1rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-3 overflow-visible px-6 py-3 ui-card ui-layer-toolbar z-[15]">
      <ToolbarActionButton label="新增人物" icon={<Plus size={20} />} onClick={onAddNode} tone="pink" />
      <ToolbarActionButton
        label={isConnectingMode ? "請點擊人物" : "新增關係"}
        icon={<Link size={20} />}
        onClick={toggleConnectingMode}
        tone="pink"
      />

      <div className="w-px h-8 bg-gray-200 mx-1 shrink-0" />

      <CanvasSettingsPopover
        open={canvasSettingsOpen}
        onOpenChange={setCanvasSettingsOpen}
        canvasBackground={canvasBackground}
        setCanvasBackground={setCanvasBackground}
        diagramTitle={diagramTitle}
        setDiagramTitle={setDiagramTitle}
        diagramDescription={diagramDescription}
        setDiagramDescription={setDiagramDescription}
        showDiagramTitle={showDiagramTitle}
        setShowDiagramTitle={setShowDiagramTitle}
        showDiagramDescription={showDiagramDescription}
        setShowDiagramDescription={setShowDiagramDescription}
      />

      <div className="w-px h-8 bg-gray-200 mx-1 shrink-0" />

      <input
        ref={importInputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={onImportInputChange}
      />
      <ToolbarActionButton label="匯出專案" icon={<Save size={20} />} onClick={onExportProject} tone="blue" />
      <ToolbarActionButton
        label="匯入專案"
        icon={<FolderInput size={20} />}
        onClick={() => importInputRef.current?.click()}
        tone="blue"
      />

      <ToolbarActionButton label="儲存圖片" icon={<Download size={20} />} onClick={onExport} tone="blue" />
    </div>
  );
}
