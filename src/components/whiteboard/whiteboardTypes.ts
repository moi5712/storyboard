export type WhiteboardContextMenu =
  | { kind: 'canvas'; x: number; y: number }
  | { kind: 'card'; x: number; y: number; cardId: string }
  | null;

export type WhiteboardInteraction =
  | { kind: 'pan'; pointerId: number; panStartX: number; panStartY: number }
  | {
      kind: 'card';
      pointerId: number;
      cardId: string;
      offsetX: number;
      offsetY: number;
      canvasLeft: number;
      canvasTop: number;
    }
  | {
      kind: 'wbitem';
      pointerId: number;
      itemId: string;
      offsetX: number;
      offsetY: number;
      canvasLeft: number;
      canvasTop: number;
    }
  | {
      kind: 'wbitem-resize';
      pointerId: number;
      itemId: string;
      startClientX: number;
      startClientY: number;
      startWidth: number;
      aspectRatio: number;
    };
