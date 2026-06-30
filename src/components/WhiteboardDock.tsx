import React, { memo, useCallback, useRef, useState } from 'react';
import { Focus, ImagePlus, Layers, Scan, ZoomIn, ZoomOut } from 'lucide-react';
import type { Character, TemplateStage, WhiteboardItem, WorldTerm } from '../types';
import { Button, IconButton, PageDock, StageAddDropdown } from './ui';
import { WhiteboardPalette } from './ui/WhiteboardPalette';

type DockMenu = 'palette' | 'stage-add' | null;

export interface WhiteboardDockProps {
  themeColor: string;
  stages: TemplateStage[];
  characters: Character[];
  worldTerms: WorldTerm[];
  whiteboardItems: WhiteboardItem[];
  getCanvasCenter: () => { x: number; y: number };
  onAddWhiteboardItem: (item: Omit<WhiteboardItem, 'id'>) => void;
  onAddPlotCard: (stageId: string) => void;
  onAddIdeaCard: () => void;
  isLinkingMode: boolean;
  linkSourceId: string | null;
  onToggleLinkingMode: () => void;
  onCancelLinkingMode: () => void;
  imageUploading: boolean;
  onImageUploadClick: () => void;
  zoomLabelRef: React.RefObject<HTMLSpanElement | null>;
  onZoomOut: () => void;
  onZoomIn: () => void;
  onZoomReset: () => void;
  onFitAll: () => void;
}

function WhiteboardDockInner({
  themeColor,
  stages,
  characters,
  worldTerms,
  whiteboardItems,
  getCanvasCenter,
  onAddWhiteboardItem,
  onAddPlotCard,
  onAddIdeaCard,
  isLinkingMode,
  linkSourceId,
  onToggleLinkingMode,
  onCancelLinkingMode,
  imageUploading,
  onImageUploadClick,
  zoomLabelRef,
  onZoomOut,
  onZoomIn,
  onZoomReset,
  onFitAll,
}: WhiteboardDockProps) {
  const [dockMenu, setDockMenu] = useState<DockMenu>(null);
  const paletteAnchorElRef = useRef<HTMLElement | null>(null);

  const closeDockMenu = useCallback(() => setDockMenu(null), []);
  const handleStageOpenChange = useCallback(
    (open: boolean) => setDockMenu(open ? 'stage-add' : null),
    []
  );
  const handlePaletteToggle = useCallback((e: React.MouseEvent<HTMLButtonElement>) => {
    paletteAnchorElRef.current = e.currentTarget;
    setDockMenu((m) => (m === 'palette' ? null : 'palette'));
  }, []);

  const linkingLabel = isLinkingMode
    ? linkSourceId
      ? '選擇目標'
      : '選擇起點'
    : '關聯線';

  return (
    <>
      {dockMenu === 'palette' && (
        <WhiteboardPalette
          themeColor={themeColor}
          characters={characters}
          worldTerms={worldTerms}
          whiteboardItems={whiteboardItems}
          getCanvasCenter={getCanvasCenter}
          onAddItem={onAddWhiteboardItem}
          onClose={closeDockMenu}
          anchorEl={paletteAnchorElRef.current}
        />
      )}

      <PageDock
        aria-label="畫布工具"
        left={
          <Button
            variant={isLinkingMode ? 'primary' : 'secondary'}
            size="sm"
            onClick={isLinkingMode ? onCancelLinkingMode : onToggleLinkingMode}
          >
            {linkingLabel}
          </Button>
        }
        center={
          <div className="flex shrink-0 flex-nowrap items-center gap-2">
            <StageAddDropdown
              stages={stages}
              open={dockMenu === 'stage-add'}
              onOpenChange={handleStageOpenChange}
              onSelect={onAddPlotCard}
            />
            <Button size="sm" variant="secondary" onClick={onAddIdeaCard}>
              靈感卡
            </Button>
            <Button
              size="sm"
              variant={dockMenu === 'palette' ? 'primary' : 'secondary'}
              onClick={handlePaletteToggle}
              aria-label="素材庫"
              title="素材庫"
            >
              <Layers size={13} className="mr-1" />
              素材庫
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={imageUploading}
              onClick={onImageUploadClick}
              aria-label="上傳圖片"
              title="上傳圖片到畫布"
            >
              <ImagePlus size={13} className="mr-1" />
              {imageUploading ? '處理中…' : '圖片'}
            </Button>
          </div>
        }
        right={
          <div className="ui-dock-segmented">
            <IconButton aria-label="縮小" onClick={onZoomOut}>
              <ZoomOut size={14} strokeWidth={2} />
            </IconButton>
            <span ref={zoomLabelRef} className="ui-dock-segmented-label">
              100%
            </span>
            <IconButton aria-label="放大" onClick={onZoomIn}>
              <ZoomIn size={14} strokeWidth={2} />
            </IconButton>
            <IconButton
              aria-label="縮放至 100%"
              onClick={onZoomReset}
              className="border-l border-border"
            >
              <Focus size={14} strokeWidth={2} />
            </IconButton>
            <IconButton aria-label="全覽所有卡片" onClick={onFitAll} className="border-l border-border">
              <Scan size={14} strokeWidth={2} />
            </IconButton>
          </div>
        }
      />
    </>
  );
}

export const WhiteboardDock = memo(WhiteboardDockInner);
