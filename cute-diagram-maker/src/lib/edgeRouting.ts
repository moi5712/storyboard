/**
 * 同兩節點之間多條邊的「捆綁序」：0 = 主直線弦，1 起為後加邊，每次新增遞增，避免與既有線共用同一曲度。
 */
export function countUndirectedBundleEdges(
  edges: { source: string; target: string }[],
  source: string,
  target: string
): number {
  return edges.filter(
    (e) =>
      (e.source === source && e.target === target) ||
      (e.source === target && e.target === source)
  ).length;
}

/** 自動分線的法線偏移上限（控制點偏離弦中點的距離，像素） */
export const MAX_AUTO_ROUTE_OFFSET = 64;

/**
 * slot 0：直線弦。
 * slot≥1：由靠近弦的「中間」開始，成對向兩側擴展（1↔2 最小一正一負，3↔4 再大…），並限制最大曲度。
 */
export function autoRouteOffsetForBundleSlot(bundleSlot: number): number {
  const slot = Math.max(0, Math.floor(bundleSlot));
  if (slot <= 0) return 0;

  const ring = Math.ceil(slot / 2);
  const sign = slot % 2 === 1 ? 1 : -1;

  const inner = 12;
  const perRing = 16;
  let mag = inner + (ring - 1) * perRing;
  mag = Math.min(mag, MAX_AUTO_ROUTE_OFFSET);

  return sign * mag;
}
