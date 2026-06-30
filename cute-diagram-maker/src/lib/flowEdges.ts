import type { Edge } from "@xyflow/react";
import { MarkerType } from "@xyflow/react";
import { UI_COLORS } from "../constants";
import { countUndirectedBundleEdges } from "./edgeRouting";

/** 依箭頭方向與邊線顏色同步 marker */
export function syncEdgeMarkers(edge: Edge): Edge {
  const color = (edge.data as { color?: string } | undefined)?.color ?? UI_COLORS.accentPink;
  const direction = (edge.data as { direction?: string } | undefined)?.direction ?? "one-way";

  let markerEnd: Edge["markerEnd"];
  let markerStart: Edge["markerStart"];

  if (direction === "one-way" || direction === "bidirectional") {
    markerEnd = { type: MarkerType.ArrowClosed, color };
  }
  if (direction === "one-way-reverse" || direction === "bidirectional") {
    markerStart = { type: MarkerType.ArrowClosed, color };
  }

  return { ...edge, markerEnd, markerStart };
}

/** 同一對節點可有多條邊；不依賴 addEdge（其會擋下相同 source/target 的連線） */
export function appendMultiEdge(eds: Edge[], edge: Edge): Edge[] {
  if (!edge.source || !edge.target) return eds;
  const next: Edge = { ...edge };
  if ((next as { sourceHandle?: string | null }).sourceHandle === null) {
    delete (next as { sourceHandle?: string | null }).sourceHandle;
  }
  if ((next as { targetHandle?: string | null }).targetHandle === null) {
    delete (next as { targetHandle?: string | null }).targetHandle;
  }
  if (!next.id || eds.some((e) => e.id === next.id)) {
    next.id = `edge-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  }
  const bundleSlot = countUndirectedBundleEdges(eds, next.source, next.target);
  next.data = {
    ...((next.data as object) || {}),
    bundleSlot,
  } as Edge["data"];
  return eds.concat(next);
}
