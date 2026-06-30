import type { Edge, Node } from "@xyflow/react";
import type { CanvasBackground, CanvasPatternType } from "../constants";
import { DEFAULT_CANVAS_BACKGROUND } from "../constants";
import { appendMultiEdge, syncEdgeMarkers } from "./flowEdges";

export const PROJECT_FILE_FORMAT = "cute-diagram-maker" as const;
export const PROJECT_FILE_VERSION = 1 as const;

export interface ProjectViewport {
  x: number;
  y: number;
  zoom: number;
}

export interface CuteDiagramProjectFileV1 {
  format: typeof PROJECT_FILE_FORMAT;
  version: typeof PROJECT_FILE_VERSION;
  nodes: Node[];
  edges: Edge[];
  canvasBackground: CanvasBackground;
  diagramTitle: string;
  diagramDescription: string;
  showDiagramTitle: boolean;
  showDiagramDescription: boolean;
  viewport?: ProjectViewport;
}

export interface BuildProjectPayloadInput {
  nodes: Node[];
  edges: Edge[];
  canvasBackground: CanvasBackground;
  diagramTitle: string;
  diagramDescription: string;
  showDiagramTitle: boolean;
  showDiagramDescription: boolean;
  viewport: ProjectViewport;
}

export function buildProjectPayload(input: BuildProjectPayloadInput): CuteDiagramProjectFileV1 {
  return {
    format: PROJECT_FILE_FORMAT,
    version: PROJECT_FILE_VERSION,
    nodes: input.nodes,
    edges: input.edges,
    canvasBackground: input.canvasBackground,
    diagramTitle: input.diagramTitle,
    diagramDescription: input.diagramDescription,
    showDiagramTitle: input.showDiagramTitle,
    showDiagramDescription: input.showDiagramDescription,
    viewport: input.viewport,
  };
}

function safeFilenameSegment(name: string): string {
  const t = name.replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_").trim().slice(0, 80);
  return t || "cute-diagram";
}

export function suggestedProjectFilename(diagramTitle: string): string {
  const base = safeFilenameSegment(diagramTitle.trim());
  if (base === "cute-diagram" && !diagramTitle.trim()) {
    return `cute-diagram-${new Date().toISOString().slice(0, 10)}.json`;
  }
  return `${base}.json`;
}

export function downloadProjectJson(payload: CuteDiagramProjectFileV1, filename: string): void {
  const name = filename.toLowerCase().endsWith(".json") ? filename : `${filename}.json`;
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

function parseCanvasBackground(raw: unknown): CanvasBackground {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_CANVAS_BACKGROUND };
  const o = raw as Record<string, unknown>;
  const pattern: CanvasPatternType =
    o.pattern === "dots" || o.pattern === "grid" || o.pattern === "solid"
      ? o.pattern
      : DEFAULT_CANVAS_BACKGROUND.pattern;
  const fillColor = typeof o.fillColor === "string" ? o.fillColor : DEFAULT_CANVAS_BACKGROUND.fillColor;
  const patternColor =
    typeof o.patternColor === "string" ? o.patternColor : DEFAULT_CANVAS_BACKGROUND.patternColor;
  return { fillColor, pattern, patternColor };
}

function parseViewport(raw: unknown): ProjectViewport | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const o = raw as Record<string, unknown>;
  const x = Number(o.x);
  const y = Number(o.y);
  const zoom = Number(o.zoom);
  if (Number.isNaN(x) || Number.isNaN(y) || Number.isNaN(zoom)) return undefined;
  return { x, y, zoom };
}

export type ParseProjectResult =
  | { ok: true; data: CuteDiagramProjectFileV1 }
  | { ok: false; error: string };

export function parseProjectJson(text: string): ParseProjectResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text) as unknown;
  } catch {
    return { ok: false, error: "檔案不是有效的 JSON。" };
  }

  if (!parsed || typeof parsed !== "object") {
    return { ok: false, error: "專案格式不正確。" };
  }

  const o = parsed as Record<string, unknown>;
  if (o.format !== PROJECT_FILE_FORMAT) {
    return { ok: false, error: "這不是 cute-diagram-maker 專案檔。" };
  }
  if (o.version !== PROJECT_FILE_VERSION) {
    return { ok: false, error: `不支援的專案版本：${String(o.version)}（目前僅支援版本 ${PROJECT_FILE_VERSION}）。` };
  }
  if (!Array.isArray(o.nodes) || !Array.isArray(o.edges)) {
    return { ok: false, error: "專案缺少 nodes 或 edges 陣列。" };
  }

  const nodes = o.nodes as Node[];
  const edges = o.edges as Edge[];

  for (const n of nodes) {
    if (!n || typeof n !== "object" || typeof (n as Node).id !== "string") {
      return { ok: false, error: "節點資料不完整（需要 id）。" };
    }
  }
  for (const e of edges) {
    if (!e || typeof e !== "object" || typeof (e as Edge).source !== "string" || typeof (e as Edge).target !== "string") {
      return { ok: false, error: "關係線資料不完整（需要 source、target）。" };
    }
  }

  const data: CuteDiagramProjectFileV1 = {
    format: PROJECT_FILE_FORMAT,
    version: PROJECT_FILE_VERSION,
    nodes,
    edges,
    canvasBackground: parseCanvasBackground(o.canvasBackground),
    diagramTitle: typeof o.diagramTitle === "string" ? o.diagramTitle : "",
    diagramDescription: typeof o.diagramDescription === "string" ? o.diagramDescription : "",
    showDiagramTitle: Boolean(o.showDiagramTitle),
    showDiagramDescription: Boolean(o.showDiagramDescription),
    viewport: parseViewport(o.viewport),
  };

  return { ok: true, data };
}

/** 依檔案內邊的順序重建 bundleSlot，並同步箭頭 marker */
export function normalizeImportedEdges(edges: Edge[]): Edge[] {
  let acc: Edge[] = [];
  for (const e of edges) {
    if (!e.source || !e.target) continue;
    const base: Edge = {
      ...e,
      type: (e.type as string) || "custom",
    };
    acc = appendMultiEdge(acc, syncEdgeMarkers(base));
  }
  return acc;
}
