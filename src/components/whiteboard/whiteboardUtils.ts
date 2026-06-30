import type { Card, TheoryTemplate, WhiteboardItem } from '../../types';
import {
  WB_IMAGE_DEFAULT_HEIGHT,
  WB_IMAGE_DEFAULT_WIDTH,
} from '../ui/WhiteboardItemCard';

export const GRID_STEP = 24;
const GRID_DOT_PERCENT = `${(1.5 / GRID_STEP) * 100}%`;
export const GRID_BACKGROUND_IMAGE = `radial-gradient(circle, var(--color-canvas-grid) ${GRID_DOT_PERCENT}, transparent ${GRID_DOT_PERCENT})`;
export const CARD_WIDTH = 260;
export const CARD_HEIGHT = 150;

const GENERIC_PLOT_LABELS = new Set(['結構情節', '情節', '情節點', '自由筆記']);
const IMG_MAX_PX = 1024;
const IMG_QUALITY = 0.82;

function isGenericPlotLabel(label?: string): boolean {
  return !label || GENERIC_PLOT_LABELS.has(label);
}

export function getCardRibbonLabel(card: Card, template?: TheoryTemplate): string {
  if (card.type === 'idea') {
    if (card.label && !isGenericPlotLabel(card.label)) return card.label;
    return '筆記';
  }

  const stageName =
    card.stageId && template?.stages.find((stage) => stage.id === card.stageId)?.name;

  if (stageName && isGenericPlotLabel(card.label)) {
    return stageName;
  }

  return card.label || stageName || '情節點';
}

export function relationLine(x1: number, y1: number, x2: number, y2: number) {
  return {
    pathD: `M ${x1} ${y1} L ${x2} ${y2}`,
    labelX: (x1 + x2) / 2,
    labelY: (y1 + y2) / 2,
  };
}

export function fitImageDisplaySize(
  naturalWidth: number,
  naturalHeight: number,
  maxWidth = WB_IMAGE_DEFAULT_WIDTH,
  maxHeight = WB_IMAGE_DEFAULT_HEIGHT
): { width: number; height: number; aspectRatio: number } {
  const aspectRatio = naturalWidth / naturalHeight;
  let width = maxWidth;
  let height = width / aspectRatio;
  if (height > maxHeight) {
    height = maxHeight;
    width = height * aspectRatio;
  }
  return {
    width: Math.round(width),
    height: Math.round(height),
    aspectRatio,
  };
}

export function scaleImageProportional(
  startWidth: number,
  aspectRatio: number,
  dx: number,
  dy: number,
  minSize = 48
): { width: number; height: number } {
  const startHeight = startWidth / aspectRatio;
  const widthFromDx = startWidth + dx;
  const heightFromDy = startHeight + dy;

  let width: number;
  let height: number;

  if (Math.abs(dx / startWidth) >= Math.abs(dy / startHeight)) {
    width = Math.max(minSize, Math.round(widthFromDx));
    height = Math.max(minSize, Math.round(width / aspectRatio));
  } else {
    height = Math.max(minSize, Math.round(heightFromDy));
    width = Math.max(minSize, Math.round(height * aspectRatio));
  }

  if (width / height > aspectRatio) {
    width = Math.round(height * aspectRatio);
  } else {
    height = Math.round(width / aspectRatio);
  }

  return { width, height };
}

export function getImageAspectRatio(item: WhiteboardItem): number {
  if (item.aspectRatio && item.aspectRatio > 0) return item.aspectRatio;
  const width = item.width ?? WB_IMAGE_DEFAULT_WIDTH;
  const height = item.height ?? WB_IMAGE_DEFAULT_HEIGHT;
  return width / height;
}

export function compressImageFile(
  file: File
): Promise<{ dataUrl: string; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const src = ev.target?.result as string;
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, IMG_MAX_PX / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d')!.drawImage(img, 0, 0, w, h);
        resolve({
          dataUrl: canvas.toDataURL('image/jpeg', IMG_QUALITY),
          width: w,
          height: h,
        });
      };
      img.onerror = reject;
      img.src = src;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function getImageItemSize(item: WhiteboardItem): { width: number; height: number } {
  const aspectRatio = getImageAspectRatio(item);
  const width = item.width ?? WB_IMAGE_DEFAULT_WIDTH;
  const height = item.height ?? Math.round(width / aspectRatio);
  return { width, height };
}
