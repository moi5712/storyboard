import { useCallback, useEffect, useState, useRef } from 'react';
import type { MouseEvent as ReactMouseEvent } from 'react';
import {
  ReactFlow,
  useNodesState,
  useEdgesState,
  Connection,
  Edge,
  Node,
  Background,
  Controls,
  ControlButton,
  ReactFlowProvider,
  MarkerType,
  BackgroundVariant,
  useReactFlow,
  ViewportPortal,
} from '@xyflow/react';
import { toPng } from 'html-to-image';
import { cn } from './lib/utils';
import CharacterNode from './components/CharacterNode';
import CustomEdge from './components/CustomEdge';
import { Toolbar } from './components/Toolbar';
import { EditorPanel } from './components/EditorPanel';
import { DEFAULT_CANVAS_BACKGROUND, UI_COLORS } from './constants';
import type { CanvasBackground } from './constants';
import { appendMultiEdge, syncEdgeMarkers } from './lib/flowEdges';
import {
  buildProjectPayload,
  downloadProjectJson,
  normalizeImportedEdges,
  parseProjectJson,
  suggestedProjectFilename,
} from './lib/projectFile';

const nodeTypes = {
  character: CharacterNode,
};

const edgeTypes = {
  custom: CustomEdge,
};

function FlowApp() {
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const { screenToFlowPosition, getNodes, getViewport, setViewport, zoomIn, zoomOut } = useReactFlow();
  
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([
    {
      id: 'node-1',
      type: 'character',
      position: { x: 100, y: 150 },
      data: { label: 'Alice', icon: '👧', bgColor: UI_COLORS.accentMint }, // Mint
    },
    {
      id: 'node-2',
      type: 'character',
      position: { x: 400, y: 150 },
      data: { label: 'Bob', icon: '👦', bgColor: UI_COLORS.accentBlue }, // Blue
    },
  ]);

  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([
    {
      id: 'edge-1',
      source: 'node-1',
      target: 'node-2',
      type: 'custom',
      data: { label: '好朋友', edgeStyle: 'straight', color: UI_COLORS.accentPink, direction: 'bidirectional', strokePattern: 'solid', curvature: 0, bundleSlot: 0 }, // Pink
      markerEnd: { type: MarkerType.ArrowClosed, color: UI_COLORS.accentPink },
      markerStart: { type: MarkerType.ArrowClosed, color: UI_COLORS.accentPink },
    },
  ]);

  const [canvasBackground, setCanvasBackground] = useState<CanvasBackground>(DEFAULT_CANVAS_BACKGROUND);
  const [canvasSettingsOpen, setCanvasSettingsOpen] = useState(false);
  const [diagramTitle, setDiagramTitle] = useState('');
  const [diagramDescription, setDiagramDescription] = useState('');
  const [showDiagramTitle, setShowDiagramTitle] = useState(false);
  const [showDiagramDescription, setShowDiagramDescription] = useState(false);
  const [canvasHeadingAnchor, setCanvasHeadingAnchor] = useState<{ x: number; y: number } | null>(null);
  const [selectedNode, setSelectedNode] = useState<Node | null>(null);
  const [selectedEdge, setSelectedEdge] = useState<Edge | null>(null);
  const [connectingState, setConnectingState] = useState<{ active: boolean, sourceNode: string | null }>({ active: false, sourceNode: null });

  const onConnect = useCallback(
    (params: Connection) => setEdges((eds) => {
      const defaultData = { label: '', edgeStyle: 'straight', color: UI_COLORS.accentPink, direction: 'one-way', strokePattern: 'solid', curvature: 0 };
      const newEdge: Edge = {
        ...params,
        id: `edge-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
        type: 'custom',
        data: defaultData,
      };
      setConnectingState((prev) => ({ ...prev, sourceNode: null }));
      return appendMultiEdge(eds, syncEdgeMarkers(newEdge));
    }),
    [setEdges]
  );

  const bringNodeToFront = useCallback((id: string) => {
    setNodes((nds) => {
      const index = nds.findIndex((n) => n.id === id);
      if (index === -1 || index === nds.length - 1) return nds;
      const next = nds.slice();
      const [node] = next.splice(index, 1);
      next.push(node);
      return next;
    });
  }, [setNodes]);

  const addNode = () => {
    const currentNodes = getNodes();
    
    // Find absolute center point of canvas viewport
    const viewportCenterX = window.innerWidth / 2;
    const viewportCenterY = window.innerHeight / 2;
    const flowCenter = screenToFlowPosition({ x: viewportCenterX, y: viewportCenterY });
    
    // Bounds for spacing
    const NODE_WIDTH = 140; 
    const NODE_HEIGHT = 160;
    
    let targetX = flowCenter.x - 48; // roughly center of the 96px node box
    let targetY = flowCenter.y - 48;
    
    // Array of existing centers for distance check
    interface Rect { x: number, y: number }
    
    let step = 0;
    let angle = 0;
    const angleStep = Math.PI / 3; 
    const radiusStep = 40;
    let isOccupied = true;
    
    while (isOccupied && step < 150) {
      isOccupied = currentNodes.some(n => {
        const dx = Math.abs(n.position.x - targetX);
        const dy = Math.abs(n.position.y - targetY);
        return dx < NODE_WIDTH && dy < NODE_HEIGHT;
      });
      
      if (isOccupied) {
        step++;
        angle += angleStep;
        const currentRadius = radiusStep * Math.floor(step / 6 + 1);
        targetX = (flowCenter.x - 48) + Math.cos(angle) * currentRadius;
        targetY = (flowCenter.y - 48) + Math.sin(angle) * currentRadius;
      }
    }

    const id = `node-${Date.now()}`;
    const newNode: Node = {
      id,
      type: 'character',
      position: { x: targetX, y: Math.max(0, targetY) }, // Don't go above canvas too much, but arbitrary is fine
      data: { label: 'New Person', icon: '👽', bgColor: UI_COLORS.accentYellow },
    };
    setNodes((nds) => nds.concat(newNode));
    setSelectedNode(newNode);
    setSelectedEdge(null);
  };

  const exportImage = useCallback(() => {
    if (reactFlowWrapper.current === null) {
      return;
    }
    
    // Slight delay to ensure UI is ready
    setTimeout(() => {
      toPng(reactFlowWrapper.current!, {
        backgroundColor: canvasBackground.fillColor,
        pixelRatio: 2, // High res
        filter: (node) => {
          // exclude UI elements like controls or the toolbar
          if (node?.classList?.contains('react-flow__controls')) return false;
          return true;
        }
      })
      .then((dataUrl) => {
        const link = document.createElement('a');
        link.download = 'cute-diagram.png';
        link.href = dataUrl;
        link.click();
      })
      .catch((err) => {
        console.error('Error exporting image', err);
      });
    }, 100);
  }, [canvasBackground.fillColor]);

  const exportProject = useCallback(() => {
    const payload = buildProjectPayload({
      nodes,
      edges,
      canvasBackground,
      diagramTitle,
      diagramDescription,
      showDiagramTitle,
      showDiagramDescription,
      viewport: getViewport(),
    });
    downloadProjectJson(payload, suggestedProjectFilename(diagramTitle));
  }, [
    nodes,
    edges,
    canvasBackground,
    diagramTitle,
    diagramDescription,
    showDiagramTitle,
    showDiagramDescription,
    getViewport,
  ]);

  const importProjectFromFile = useCallback(
    (file: File) => {
      file
        .text()
        .then((text) => {
          const result = parseProjectJson(text);
          if (result.ok === false) {
            window.alert(result.error);
            return;
          }
          const d = result.data;
          setNodes(d.nodes);
          setEdges(normalizeImportedEdges(d.edges));
          setCanvasBackground(d.canvasBackground);
          setDiagramTitle(d.diagramTitle);
          setDiagramDescription(d.diagramDescription);
          setShowDiagramTitle(d.showDiagramTitle);
          setShowDiagramDescription(d.showDiagramDescription);
          setSelectedNode(null);
          setSelectedEdge(null);
          setConnectingState({ active: false, sourceNode: null });
          setCanvasSettingsOpen(false);
          if (d.viewport) {
            requestAnimationFrame(() => {
              setViewport(d.viewport!);
            });
          }
        })
        .catch((err) => {
          console.error("匯入專案失敗", err);
          window.alert("讀取檔案失敗，請稍後再試。");
        });
    },
    [setNodes, setEdges, setViewport]
  );

  // Update handlers
  const handleUpdateNode = (id: string, dataPatch: any) => {
    setNodes((nds) =>
      nds.map((n) => {
        if (n.id === id) {
          const updated = { ...n, data: { ...n.data, ...dataPatch } };
          setSelectedNode(updated); // keep selected state in sync
          return updated;
        }
        return n;
      })
    );
  };

  const handleUpdateEdge = (id: string, dataPatch: any) => {
    setEdges((eds) =>
      eds.map((e) => {
        if (e.id === id) {
          const updatedEdge = { ...e, data: { ...(e.data as any), ...dataPatch } };
          const finalEdge = syncEdgeMarkers(updatedEdge);
          setSelectedEdge(finalEdge);
          return finalEdge;
        }
        return e;
      })
    );
  };

  const handleDeleteNode = (id: string) => {
    setNodes(nds => nds.filter(n => n.id !== id));
    setEdges(eds => eds.filter(e => e.source !== id && e.target !== id));
  };

  const handleDeleteEdge = (id: string) => {
    setEdges(eds => eds.filter(e => e.id !== id));
  };

  // Click handlers
  const onNodeClick = (_: any, node: Node) => {
    bringNodeToFront(node.id);

    if (connectingState.active) {
      if (!connectingState.sourceNode) {
        setConnectingState({ active: true, sourceNode: node.id });
      } else {
        if (connectingState.sourceNode !== node.id) {
          const newEdgeId = `edge-${Date.now()}`;
          const newEdge: any = {
            id: newEdgeId,
            source: connectingState.sourceNode,
            target: node.id,
            type: 'custom',
            data: { label: '', edgeStyle: 'straight', color: UI_COLORS.accentPink, direction: 'one-way', strokePattern: 'solid', curvature: 0 }
          };
          setEdges(eds => appendMultiEdge(eds, syncEdgeMarkers(newEdge as Edge)));
          setConnectingState({ active: false, sourceNode: null });
        } else {
          // Deselect if clicked same node
          setConnectingState({ active: true, sourceNode: null });
        }
      }
      return;
    }

    setSelectedNode(node);
    setSelectedEdge(null);
  };

  const onNodeDragStart = (_: any, node: Node) => {
    bringNodeToFront(node.id);
  };

  const onEdgeClick = (_: any, edge: Edge) => {
    setSelectedEdge(edge);
    setSelectedNode(null);
  };

  const onPaneClick = () => {
    setSelectedNode(null);
    setSelectedEdge(null);
    setCanvasSettingsOpen(false);
  };

  const onPaneContextMenu = useCallback((event: ReactMouseEvent) => {
    event.preventDefault();
  }, []);

  // Map background types
  const getBgVariant = (pattern: CanvasBackground['pattern']) => {
    if (pattern === 'grid') return BackgroundVariant.Lines;
    if (pattern === 'dots') return BackgroundVariant.Dots;
    return undefined;
  };

  useEffect(() => {
    if (canvasHeadingAnchor) return;
    const raf = window.requestAnimationFrame(() => {
      const anchorScreenX = window.innerWidth / 2;
      const anchorScreenY = Math.max(120, window.innerHeight * 0.2);
      const anchorFlow = screenToFlowPosition({ x: anchorScreenX, y: anchorScreenY });
      setCanvasHeadingAnchor({ x: anchorFlow.x, y: anchorFlow.y });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [canvasHeadingAnchor, screenToFlowPosition]);

  const titleText = diagramTitle.trim();
  const descriptionText = diagramDescription.trim();
  const showTitleOnCanvas = showDiagramTitle && titleText.length > 0;
  const showDescriptionOnCanvas = showDiagramDescription && descriptionText.length > 0;
  const showCanvasHeading = showTitleOnCanvas || showDescriptionOnCanvas;
  const headingAnchor = canvasHeadingAnchor ?? { x: 0, y: -64 };

  return (
    <div className="w-screen h-screen font-rounded relative overflow-hidden" style={{ backgroundColor: canvasBackground.fillColor }}>
      <Toolbar 
        onAddNode={addNode} 
        onExport={exportImage}
        onExportProject={exportProject}
        onImportProjectFromFile={importProjectFromFile}
        canvasSettingsOpen={canvasSettingsOpen}
        setCanvasSettingsOpen={setCanvasSettingsOpen}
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
        isConnectingMode={connectingState.active}
        toggleConnectingMode={() => {
          setConnectingState(prev => ({ active: !prev.active, sourceNode: null }));
          setSelectedNode(null);
          setSelectedEdge(null);
          setCanvasSettingsOpen(false);
        }}
      />
      
      <div className={cn("relative w-full h-full", connectingState.active && "cursor-crosshair")} ref={reactFlowWrapper}>
        <ReactFlow
          nodes={nodes.map(n => ({
            ...n,
            data: {
              ...n.data,
              isConnectingSource: connectingState.sourceNode === n.id,
              isConnectingMode: connectingState.active,
            }
          }))}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          onNodeDragStart={onNodeDragStart}
          onNodeClick={onNodeClick}
          onEdgeClick={onEdgeClick}
          onPaneClick={onPaneClick}
          onPaneContextMenu={onPaneContextMenu}
          nodesDraggable={!connectingState.active}
          selectNodesOnDrag={false}
          nodesConnectable={false}
          panOnDrag={[0, 2]}
          fitView
          // Make connection line cute
          defaultEdgeOptions={{ 
            type: 'custom',
            style: { strokeWidth: 4, stroke: UI_COLORS.accentPink }
          }}
          connectionLineStyle={{ stroke: UI_COLORS.accentPink, strokeWidth: 4 }}
        >
          {showCanvasHeading ? (
            <ViewportPortal>
              <div
                className="pointer-events-none select-none"
                style={{
                  position: 'absolute',
                  transform: `translate(${headingAnchor.x}px, ${headingAnchor.y}px) translate(-50%, -100%)`,
                }}
                aria-hidden
              >
                <div className="flex flex-col items-center gap-2 text-center">
                  {showTitleOnCanvas ? (
                    <div className="rounded-[22px] border-[3px] border-[#E7AFC4] bg-white px-6 py-2 shadow-[0_5px_0_rgba(125,99,116,0.18)]">
                      <h1 className="whitespace-nowrap text-xl font-extrabold tracking-wide text-[var(--ui-color-brand)] md:text-2xl">
                        {titleText}
                      </h1>
                    </div>
                  ) : null}
                  {showDescriptionOnCanvas ? (
                    <div className="rounded-full border-2 border-dashed border-[#F0CAD9] bg-white/95 px-4 py-1.5">
                      <p className="whitespace-nowrap text-sm font-bold text-[#6f6b82] md:text-base">
                        {descriptionText}
                      </p>
                    </div>
                  ) : null}
                </div>
              </div>
            </ViewportPortal>
          ) : null}
          {canvasBackground.pattern !== 'solid' ? (
            <Background
              variant={getBgVariant(canvasBackground.pattern)!}
              color={canvasBackground.patternColor}
              gap={20}
              size={canvasBackground.pattern === 'dots' ? 2 : 1}
            />
          ) : null}
          <Controls
            className="hidden md:flex !mb-6 !ml-4 !shadow-none !border !border-gray-200 !rounded-lg overflow-hidden [&>button]:!border-b [&>button]:!border-gray-200 [&>button]:!bg-white"
            showInteractive={false}
            showZoom={false}
          >
            <ControlButton onClick={() => zoomIn()} aria-label="放大">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <line x1="12" y1="5" x2="12" y2="19" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="5" y1="12" x2="19" y2="12" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
            </ControlButton>
            <ControlButton onClick={() => zoomOut()} aria-label="縮小">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <line x1="5" y1="12" x2="19" y2="12" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
            </ControlButton>
          </Controls>
      </ReactFlow>
      </div>

      <EditorPanel 
        selectedElement={selectedNode || selectedEdge}
        elementType={selectedNode ? 'node' : selectedEdge ? 'edge' : null}
        onUpdateNode={handleUpdateNode}
        onUpdateEdge={handleUpdateEdge}
        onDeleteNode={handleDeleteNode}
        onDeleteEdge={handleDeleteEdge}
        onClose={() => { setSelectedNode(null); setSelectedEdge(null); }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ReactFlowProvider>
      <FlowApp />
    </ReactFlowProvider>
  );
}
