/** 新增卡片時的錯位步進（與情節頁一致，避免完全重疊） */
export const CARD_STAGGER_STEP = 30;

export const CARD_DEFAULT_ORIGIN = { x: 100, y: 150 } as const;

export function staggeredCardPosition(
  index: number,
  origin: { x: number; y: number } = CARD_DEFAULT_ORIGIN,
  step = CARD_STAGGER_STEP
): { x: number; y: number } {
  return {
    x: Math.round(origin.x + index * step),
    y: Math.round(origin.y + index * step),
  };
}

/** 故事板新增卡片：以現有卡片總數錯位，場景與筆記共用同一序列 */
export function staggerIndexForNewCanvasCard(cards: { id: string }[]): number {
  return cards.length;
}

// ─── 智慧放置：不跑出畫面、不重疊 ────────────────────────────────────────────

/** 卡片間最小間距 (px，canvas 座標) */
const CARD_GAP = 16;

/** 放置卡片時四周保留的安全邊距 */
const VIEWPORT_PADDING = 20;

export interface ViewportBounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

interface CardRect {
  x: number;
  y: number;
  width?: number;
  height?: number;
}

/** 將座標限制在可視區域內 */
function clampToViewport(
  x: number,
  y: number,
  cardWidth: number,
  cardHeight: number,
  vp: ViewportBounds
): { x: number; y: number } {
  const pad = VIEWPORT_PADDING;
  return {
    x: Math.round(Math.max(vp.left + pad, Math.min(x, vp.right - pad - cardWidth))),
    y: Math.round(Math.max(vp.top + pad, Math.min(y, vp.bottom - pad - cardHeight))),
  };
}

/** 檢查候選位置是否與任一既有卡片重疊（含間距） */
function overlapsAny(
  x: number,
  y: number,
  cardWidth: number,
  cardHeight: number,
  existing: CardRect[]
): boolean {
  return existing.some((c) => {
    const cw = c.width ?? cardWidth;
    const ch = c.height ?? cardHeight;
    return (
      x < c.x + cw + CARD_GAP &&
      x + cardWidth + CARD_GAP > c.x &&
      y < c.y + ch + CARD_GAP &&
      y + cardHeight + CARD_GAP > c.y
    );
  });
}

/**
 * 為新卡片找出最佳放置位置：
 * 1. 優先使用偏好位置（限制在 viewport 內）
 * 2. 若有重疊，在 viewport 內以網格方式搜尋最近的空位
 * 3. 若 viewport 內所有格子都滿了，回退到偏好位置（至少不跑出螢幕）
 */
export function findCardPosition(
  preferredPos: { x: number; y: number },
  cardWidth: number,
  cardHeight: number,
  existingCards: CardRect[],
  viewport: ViewportBounds
): { x: number; y: number } {
  const pad = VIEWPORT_PADDING;

  // viewport 可用寬高
  const vpW = viewport.right - viewport.left - pad * 2;
  const vpH = viewport.bottom - viewport.top - pad * 2;

  // 如果 viewport 太小連一張卡都放不下，只做 clamp 不搜尋
  if (vpW < cardWidth || vpH < cardHeight) {
    return clampToViewport(preferredPos.x, preferredPos.y, cardWidth, cardHeight, viewport);
  }

  // Step 1：偏好位置限制在 viewport
  const clamped = clampToViewport(preferredPos.x, preferredPos.y, cardWidth, cardHeight, viewport);

  if (!overlapsAny(clamped.x, clamped.y, cardWidth, cardHeight, existingCards)) {
    return clamped;
  }

  // Step 2：在 viewport 內以網格掃描，從最靠近偏好位置的格子開始
  const stepX = cardWidth + CARD_GAP;
  const stepY = cardHeight + CARD_GAP;
  const startX = viewport.left + pad;
  const startY = viewport.top + pad;

  // 計算偏好位置對應的格子索引（從最近的開始）
  const prefCol = Math.max(0, Math.round((clamped.x - startX) / stepX));
  const prefRow = Math.max(0, Math.round((clamped.y - startY) / stepY));

  const maxCols = Math.max(0, Math.floor(vpW / stepX));
  const maxRows = Math.max(0, Math.floor(vpH / stepY));

  // 以偏好格子為中心，按距離由近到遠枚舉
  type Candidate = { col: number; row: number; dist: number };
  const candidates: Candidate[] = [];
  for (let row = 0; row <= maxRows; row++) {
    for (let col = 0; col <= maxCols; col++) {
      const dist = Math.abs(col - prefCol) + Math.abs(row - prefRow);
      candidates.push({ col, row, dist });
    }
  }
  candidates.sort((a, b) => a.dist - b.dist);

  for (const { col, row } of candidates) {
    const tryX = startX + col * stepX;
    const tryY = startY + row * stepY;
    if (
      tryX + cardWidth <= viewport.right - pad &&
      tryY + cardHeight <= viewport.bottom - pad &&
      !overlapsAny(tryX, tryY, cardWidth, cardHeight, existingCards)
    ) {
      return { x: Math.round(tryX), y: Math.round(tryY) };
    }
  }

  // Step 3：沒找到空位 → 至少 clamp 到 viewport 內（接受重疊）
  return clamped;
}
