import { BaseEdge, EdgeLabelRenderer, useInternalNode, useReactFlow, useStore } from '@xyflow/react';
import { cn } from '../lib/utils';
import { Heart, Zap, HeartCrack, Star } from 'lucide-react';
import React, { useCallback, useMemo, useRef, useState } from 'react';
import { UI_COLORS } from '../constants';
import { autoRouteOffsetForBundleSlot } from '../lib/edgeRouting';

// Use a function to pass color, making the icons inherit the edge stroke color
export const getEdgeIcon = (name: string, color: string) => {
  const props = { className: "w-4 h-4", color };
  switch (name) {
    case 'Heart': return <Heart {...props} fill={color} />;
    case 'Angry': return (
      <svg viewBox="-2 -2 68 68" className="w-4 h-4">
        <g fill={color} stroke={color} strokeWidth="1.5" strokeLinejoin="round">
          <path d="M55.6 12.7c-.5-.7-1.4-1.1-2.3-.9c-2.8.7-5.2 1-7.5 1s-4.5-.4-6.4-1.1c-3.8-1.4-7.3-4.3-10.7-8.9c-.1-.1-.2-.3-.3-.4l-.1-.1c-.8-.7-2.2-.6-2.8.2c-.5.6-.6 1.2-.5 1.8c.6 6.2 5.4 12 11.9 14.3c2.1.8 4.4 1.2 6.6 1.2c4.6 0 8.9-1.7 11.8-4.6c.7-.7.8-1.7.3-2.5"></path>
          <path d="M27.1 45.4c-2.1-.8-4.4-1.2-6.6-1.2c-4.6 0-8.9 1.7-11.8 4.6c-.7.7-.8 1.7-.3 2.5c.5.7 1.4 1.1 2.3.9c2.8-.7 5.2-1 7.5-1s4.5.4 6.4 1.1c3.8 1.4 7.3 4.3 10.7 8.9c.1.1.2.3.4.4c.4.3.8.5 1.3.5c.6 0 1.1-.2 1.5-.7c.4-.5.5-1.1.4-1.6c-.5-6.3-5.3-12-11.8-14.4"></path>
          <path d="M61.3 25.4c-.3-.3-.8-.5-1.3-.5h-.3c-6.2.6-12 5.4-14.3 11.9c-2.4 6.5-1.1 13.9 3.4 18.4c.4.4.9.6 1.4.6c.4 0 .7-.1 1.1-.3c.8-.5 1.1-1.4.9-2.3c-1.4-5.5-1.4-10.1 0-13.9c1.4-3.8 4.3-7.3 8.9-10.7c.1-.1.3-.2.4-.4c.7-.8.6-2.1-.2-2.8"></path>
          <path d="M18.6 27.1c2.4-6.5 1.1-13.9-3.4-18.4c-.6-.7-1.7-.8-2.5-.3s-1.1 1.4-.9 2.3c1.4 5.5 1.4 10.1 0 13.9c-1.4 3.8-4.3 7.3-8.9 10.7c-.1.1-.3.2-.4.4c-.7.9-.6 2.1.2 2.8c.3.4.8.5 1.2.5h.3c6.3-.6 12-5.4 14.4-11.9"></path>
        </g>
      </svg>
    );
    case 'Zap': return <Zap {...props} fill={color} />;
    case 'HeartCrack': {
      // Use SVG mask to cut out the crack from a solid heart
      const maskId = `crackMask-${color.replace('#', '')}`;
      return (
        <svg 
          viewBox="0 0 24 24" 
          className="w-4 h-4 lucide lucide-heart-crack" 
          fill="none" 
          stroke={color} 
          strokeWidth="2" 
          strokeLinecap="round" 
          strokeLinejoin="round"
        >
          <defs>
            <mask id={maskId}>
              <rect x="-4" y="-4" width="32" height="32" fill="white" stroke="none" />
              {/* This is the inner path of lucide's HeartCrack, we make it cut out of the heart fill */}
              <path d="M12.409 5.824c-.702.792-1.15 1.496-1.415 2.166l2.153 2.156a.5.5 0 0 1 0 .707l-2.293 2.293a.5.5 0 0 0 0 .707L12 15" stroke="black" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </mask>
          </defs>
          <path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5Z" fill={color} mask={`url(#${maskId})`} />
        </svg>
      );
    }
    case 'HelpCircle': return (
      <svg viewBox="0 0 640 640" className="w-4 h-4" fill={color}>
        {/* 上半部輕微往上壓扁；底部圓點維持原形 */}
        <path
          d="M224 224C224 171 267 128 320 128C373 128 416 171 416 224C416 266.7 388.1 302.9 349.5 315.4C321.1 324.6 288 350.7 288 392L288 416C288 433.7 302.3 448 320 448C337.7 448 352 433.7 352 416L352 392C352 390.3 352.6 387.9 355.5 384.7C358.5 381.4 363.4 378.2 369.2 376.3C433.5 355.6 480 295.3 480 224C480 135.6 408.4 64 320 64C231.6 64 160 135.6 160 224C160 241.7 174.3 256 192 256C209.7 256 224 241.7 224 224z"
          transform="translate(0 5.12) scale(1 0.92)"
          stroke={color}
          strokeWidth="28"
          strokeLinejoin="round"
        />
        <path
          d="M320 576C342.1 576 360 558.1 360 536C360 513.9 342.1 496 320 496C297.9 496 280 513.9 280 536C280 558.1 297.9 576 320 576z"
          stroke={color}
          strokeWidth="28"
          strokeLinejoin="round"
        />
      </svg>
    );
    case 'Star': return <Star {...props} fill={color} />;
    default: return null;
  }
};

export const EDGE_ICON_KEYS = ['Heart', 'Angry', 'Zap', 'HeartCrack', 'HelpCircle', 'Star'];

/** 小於此視為無手動彎曲（僅套用同捆自動彎曲） */
const USER_BEND_STRAIGHT_EPS = 0.5;

export default function CustomEdge({
  id,
  source,
  target,
  sourceX,
  sourceY,
  targetX,
  targetY,
  style = {},
  data,
  markerEnd,
  markerStart,
  selected
}: any) {
  const [curveDragActive, setCurveDragActive] = useState(false);
  const suppressNextClickRef = useRef(false);
  const sourceNode = useInternalNode(source);
  const targetNode = useInternalNode(target);
  const edges = useStore((state) => state.edges);
  const { setEdges, screenToFlowPosition } = useReactFlow();

  /**
   * bundleSlot：新增時寫入（0=主直線），避免僅依 id 排序與固定曲度重疊。
   * 舊資料無 bundleSlot 時，以同捆內 id 數字排序索引回推。
   */
  const { bundleSlot, autoRouteOffset } = useMemo(() => {
    const siblings = edges
      .filter((e: any) => {
        const sameDirection = e.source === source && e.target === target;
        const reverseDirection = e.source === target && e.target === source;
        return sameDirection || reverseDirection;
      })
      .sort((a: any, b: any) =>
        String(a.id).localeCompare(String(b.id), undefined, { numeric: true })
      );

    const index = siblings.findIndex((e: any) => e.id === id);
    const self = siblings[index] as { data?: { bundleSlot?: unknown } } | undefined;
    const fromData = self?.data?.bundleSlot;
    const slotFromData =
      typeof fromData === 'number' && Number.isFinite(fromData) && fromData >= 0
        ? Math.floor(fromData)
        : null;
    const slot = slotFromData !== null ? slotFromData : Math.max(0, index);
    return {
      bundleSlot: slot,
      autoRouteOffset: autoRouteOffsetForBundleSlot(slot),
    };
  }, [edges, id, source, target]);

  let sx = sourceX;
  let sy = sourceY;
  let tx = targetX;
  let ty = targetY;
  let sCx = sourceX;
  let sCy = sourceY;
  let tCx = targetX;
  let tCy = targetY;
  const matchRadius = 54; // Connect exactly at the edge of the border

  // Real-time shortest distance center-to-center intersection algorithm
  if (sourceNode?.measured?.width && targetNode?.measured?.width) {
    const sWidth = sourceNode.measured.width;
    const tWidth = targetNode.measured.width;

    // Circle center offsets (96px container, so center is half of measured width and specific top padding)
    sCx = sourceNode.internals.positionAbsolute.x + sWidth / 2;
    sCy = sourceNode.internals.positionAbsolute.y + 48; 
    
    tCx = targetNode.internals.positionAbsolute.x + tWidth / 2;
    tCy = targetNode.internals.positionAbsolute.y + 48;
    
    const mdx = tCx - sCx;
    const mdy = tCy - sCy;
    const mdist = Math.sqrt(mdx * mdx + mdy * mdy);
    
    if (mdist > matchRadius * 2) {
      sx = sCx + mdx * (matchRadius / mdist);
      sy = sCy + mdy * (matchRadius / mdist);
      tx = tCx - mdx * (matchRadius / mdist);
      ty = tCy - mdy * (matchRadius / mdist);
    } else {
      sx = sCx;
      sy = sCy;
      tx = tCx;
      ty = tCy;
    }
  }

  let edgePath = '';
  let labelX = (sx + tx) / 2;
  let labelY = (sy + ty) / 2;

  const edgeStyleType = data?.edgeStyle || 'straight';
  const userBendRaw = Number(data?.curvature ?? 0);
  const userBend = Number.isFinite(userBendRaw) ? userBendRaw : 0;
  /**
   * slot 正負預設在「幾何超向」上交替；B→A 時局部法線與 A→B 相反，會讓交替變成同側重疊。
   * 以節點 id 字典序固定一側為正（小 id → 大 id），再乘到自動偏移上。
   */
  const bundleLexSign = source === target ? 1 : source.localeCompare(target) < 0 ? 1 : -1;
  const autoRouteOffsetApplied = autoRouteOffset * bundleLexSign;
  /** 手動彎曲 + 同捆自動弓形（僅加在後加的邊上），用於二次貝茲控制點（沿法線推離弦） */
  const totalCurvature = autoRouteOffsetApplied + userBend;
  const mdx = tx - sx;
  const mdy = ty - sy;
  const dist = Math.sqrt(mdx * mdx + mdy * mdy);
  const nx = dist > 1e-6 ? -mdy / dist : 0;
  const ny = dist > 1e-6 ? mdx / dist : 1;

  const noUserBend = Number.isFinite(userBend) && Math.abs(userBend) < USER_BEND_STRAIGHT_EPS;
  /** bundleSlot 0 且無手動彎曲：維持直線弦；其餘用貝茲（僅自動或手動彎曲） */
  const useStraightChord = bundleSlot === 0 && noUserBend;

  // Build curved baseline geometry once so both straight and zigzag can share curvature logic.
  let baselineSx = sx;
  let baselineSy = sy;
  let baselineTx = tx;
  let baselineTy = ty;
  let controlX = (sx + tx) / 2;
  let controlY = (sy + ty) / 2;

  if (!useStraightChord && dist > 1 && Math.abs(totalCurvature) >= USER_BEND_STRAIGHT_EPS) {
    controlX = (sx + tx) / 2 + nx * totalCurvature;
    controlY = (sy + ty) / 2 + ny * totalCurvature;

    // Move anchors toward control-point direction so the whole arc deforms naturally.
    const svx = controlX - sCx;
    const svy = controlY - sCy;
    const slen = Math.sqrt(svx * svx + svy * svy);
    if (slen > 1) {
      baselineSx = sCx + svx * (matchRadius / slen);
      baselineSy = sCy + svy * (matchRadius / slen);
    }

    const tvx = controlX - tCx;
    const tvy = controlY - tCy;
    const tlen = Math.sqrt(tvx * tvx + tvy * tvy);
    if (tlen > 1) {
      baselineTx = tCx + tvx * (matchRadius / tlen);
      baselineTy = tCy + tvy * (matchRadius / tlen);
    }
  } else {
    controlX = (baselineSx + baselineTx) / 2;
    controlY = (baselineSy + baselineTy) / 2;
  }
  
  if (dist < 1) {
    edgePath = `M ${sx},${sy} L ${tx},${ty}`;
  } else {
    if (edgeStyleType === 'zigzag' || edgeStyleType === 'jagged') {
      // 波浪 / 鋸齒都沿用同一條（可彎曲）基準二次曲線，再做法線偏移。
      // Keep a straight pad segment near both ends so marker direction stays stable toward node center.
      const isJagged = edgeStyleType === 'jagged';
      const amp = 4;
      const waveLength = isJagged ? 24 : 35;
      const pad = 8;

      // Use radial direction to each node center so arrow tips always point to center.
      const sToCenterX = sCx - baselineSx;
      const sToCenterY = sCy - baselineSy;
      const sToCenterLen = Math.sqrt(sToCenterX * sToCenterX + sToCenterY * sToCenterY);
      const sRadX = sToCenterLen > 1 ? sToCenterX / sToCenterLen : 1;
      const sRadY = sToCenterLen > 1 ? sToCenterY / sToCenterLen : 0;

      const tToCenterX = tCx - baselineTx;
      const tToCenterY = tCy - baselineTy;
      const tToCenterLen = Math.sqrt(tToCenterX * tToCenterX + tToCenterY * tToCenterY);
      const tRadX = tToCenterLen > 1 ? tToCenterX / tToCenterLen : 1;
      const tRadY = tToCenterLen > 1 ? tToCenterY / tToCenterLen : 0;

      // Start segment should move away from source center (for start-marker reverse orientation).
      const startPadX = baselineSx - sRadX * pad;
      const startPadY = baselineSy - sRadY * pad;
      // End segment should approach end-point along target-center radial direction.
      const endPadX = baselineTx - tRadX * pad;
      const endPadY = baselineTy - tRadY * pad;

      const innerChord = Math.sqrt((endPadX - startPadX) ** 2 + (endPadY - startPadY) ** 2);
      const curvedHint = innerChord + Math.abs(autoRouteOffsetApplied + userBend) * 0.7;
      const steps = isJagged
        ? Math.max(18, Math.floor(curvedHint / 1.6))
        : Math.max(14, Math.floor(curvedHint / 2));
      const fadeT = Math.min(0.2, 12 / Math.max(curvedHint, 1));

      let path = `M ${baselineSx},${baselineSy} L ${startPadX},${startPadY}`;

      for (let i = 1; i < steps; i++) {
        const t = i / steps;
        const omt = 1 - t;

        // Quadratic Bezier point
        const bx = omt * omt * startPadX + 2 * omt * t * controlX + t * t * endPadX;
        const by = omt * omt * startPadY + 2 * omt * t * controlY + t * t * endPadY;

        // Quadratic tangent
        const txd = 2 * omt * (controlX - startPadX) + 2 * t * (endPadX - controlX);
        const tyd = 2 * omt * (controlY - startPadY) + 2 * t * (endPadY - controlY);
        const tlen = Math.sqrt(txd * txd + tyd * tyd) || 1;
        const nx = -tyd / tlen;
        const ny = txd / tlen;

        const phase = (t * curvedHint / waveLength) * Math.PI * 2;
        let envelope = 1;
        if (t < fadeT) envelope = t / fadeT;
        else if (t > 1 - fadeT) envelope = (1 - t) / fadeT;

        // 鋸齒：三角波（折角明顯）；波浪：正弦波（圓滑）
        const waveBase = isJagged
          ? (2 / Math.PI) * Math.asin(Math.sin(phase))
          : Math.sin(phase);
        const waveOff = waveBase * amp * envelope;
        const wx = bx + nx * waveOff;
        const wy = by + ny * waveOff;
        path += ` L ${wx},${wy}`;
      }

      path += ` L ${endPadX},${endPadY} L ${baselineTx},${baselineTy}`;
      edgePath = path;
      labelX = (baselineSx + 2 * controlX + baselineTx) / 4;
      labelY = (baselineSy + 2 * controlY + baselineTy) / 4;
    } else {
      // Default Straight：首條無手動彎曲＝直線弦；其餘或手動彎曲＝二次貝茲
      if (useStraightChord || Math.abs(totalCurvature) < USER_BEND_STRAIGHT_EPS) {
        edgePath = `M ${baselineSx},${baselineSy} L ${baselineTx},${baselineTy}`;
        labelX = (baselineSx + baselineTx) / 2;
        labelY = (baselineSy + baselineTy) / 2;
      } else {
        edgePath = `M ${baselineSx},${baselineSy} Q ${controlX},${controlY} ${baselineTx},${baselineTy}`;
        labelX = (baselineSx + 2 * controlX + baselineTx) / 4;
        labelY = (baselineSy + 2 * controlY + baselineTy) / 4;
      }
    }
  }

  // Adjust stroke pattern (no animation)
  const strokeDasharray = data?.strokePattern === 'dashed' ? '8,8' : '0,0';
  const strokeColor = data?.color || UI_COLORS.accentPink;
  const edgeHighlight = selected || curveDragActive;
  const labelSelectedGlow = edgeHighlight
    ? {
        boxShadow: `0 0 9px 0 color-mix(in srgb, ${strokeColor} 30%, transparent)`,
      }
    : undefined;
  const edgeSelectedFilter = edgeHighlight
    ? `drop-shadow(0 0 4px color-mix(in srgb, ${strokeColor} 100%, transparent))`
    : undefined;

  const handleCurveDragStart = useCallback((event: React.PointerEvent<Element>) => {
    event.preventDefault();
    event.stopPropagation();
    setCurveDragActive(true);
    let moved = false;
    const startX = event.clientX;
    const startY = event.clientY;

    const onMove = (moveEvent: PointerEvent) => {
      if (!moved) {
        const movedDx = moveEvent.clientX - startX;
        const movedDy = moveEvent.clientY - startY;
        if (Math.hypot(movedDx, movedDy) > 3) {
          moved = true;
        }
      }
      const flowPos = screenToFlowPosition({ x: moveEvent.clientX, y: moveEvent.clientY });
      const ddx = tx - sx;
      const ddy = ty - sy;
      const dlen = Math.sqrt(ddx * ddx + ddy * ddy);
      if (dlen < 1) return;

      const nx = -ddy / dlen;
      const ny = ddx / dlen;
      const mx = (sx + tx) / 2;
      const my = (sy + ty) / 2;
      const signedDistance = (flowPos.x - mx) * nx + (flowPos.y - my) * ny;
      const nextUserBend = Math.max(-260, Math.min(260, signedDistance - autoRouteOffsetApplied));

      setEdges((eds) =>
        eds.map((e: any) =>
          e.id === id
            ? { ...e, data: { ...(e.data || {}), curvature: Math.round(nextUserBend) } }
            : e
        )
      );
    };

    const onUp = () => {
      setCurveDragActive(false);
      if (moved) {
        suppressNextClickRef.current = true;
        window.setTimeout(() => {
          suppressNextClickRef.current = false;
        }, 0);
      }
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  }, [id, autoRouteOffsetApplied, screenToFlowPosition, setEdges, sx, sy, tx, ty]);

  const handleEdgeClickCapture = useCallback((event: React.MouseEvent<Element>) => {
    if (!suppressNextClickRef.current) return;
    suppressNextClickRef.current = false;
    event.preventDefault();
    event.stopPropagation();
  }, []);

  return (
    <>
      <BaseEdge 
         path={edgePath}
         markerEnd={markerEnd}
         markerStart={markerStart}
         style={{
           ...style,
           strokeWidth: 3,
           stroke: strokeColor,
           strokeDasharray,
           strokeLinecap: 'round',
           strokeLinejoin: 'round',
           filter: edgeSelectedFilter,
         }}
      />
      <path
        d={edgePath}
        fill="none"
        stroke="transparent"
        strokeWidth={24}
        onPointerDown={handleCurveDragStart}
        onClickCapture={handleEdgeClickCapture}
        className="cursor-grab active:cursor-grabbing"
      />

      {/* Edge Label Container */}
      {(data?.label || data?.labelIcon) && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
              pointerEvents: 'all',
            }}
            className="nodrag nopan ui-layer-edge-label-active"
          >
            <div 
              onPointerDown={handleCurveDragStart}
              onClickCapture={handleEdgeClickCapture}
              className={cn(
                "bg-white px-3 py-1 font-bold text-xs ui-text-brand box-border flex items-center justify-center gap-[2px] ui-pill-label cursor-grab active:cursor-grabbing select-none touch-none border border-[var(--ui-color-card-border)] shadow-none",
                (!data?.label && data?.labelIcon) ? "w-8 h-8 !p-0" : "" // circular if only icon
              )}
              style={labelSelectedGlow}
            >
              {data?.labelIcon && (
                <span className="flex items-center leading-none">
                  {getEdgeIcon(data.labelIcon, strokeColor)}
                </span>
              )}
              {data?.label && <span className="ui-tight-text">{data.label}</span>}
            </div>
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}
