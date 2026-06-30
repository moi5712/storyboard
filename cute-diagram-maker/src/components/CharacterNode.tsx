import '@xyflow/react/dist/style.css';
import { Handle, Position } from '@xyflow/react';
import { cn } from '../lib/utils';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { memo, useState } from 'react';
import { UI_COLORS } from '../constants';

const CharacterNode = ({ data, selected }: any) => {
  const [pressActive, setPressActive] = useState(false);
  const accent = data.bgColor || UI_COLORS.accentPink;
  const glowColor = accent;
  const showGlow = Boolean(selected || pressActive);
  const nodeGlow = showGlow
    ? {
        boxShadow: `0 0 9px 2px color-mix(in srgb, ${glowColor} 30%, transparent), 0 0 14px 3px color-mix(in srgb, ${glowColor} 14%, transparent)`,
      }
    : undefined;

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    setPressActive(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const clearPressGlow = () => setPressActive(false);

  return (
    <div className="flex flex-col items-center gap-2 relative cursor-grab active:cursor-grabbing">
      <div
        onPointerDown={handlePointerDown}
        onPointerUp={clearPressGlow}
        onPointerCancel={clearPressGlow}
        onLostPointerCapture={clearPressGlow}
        className={cn("w-24 h-24 rounded-full border-4 flex items-center justify-center text-5xl leading-none relative ui-layer-node border-white")}
        style={{
          backgroundColor: accent,
          ...nodeGlow,
        }}
      >
        {(!data.icon || data.icon === 'none') ? (
           <span className="text-[2.5rem] font-bold opacity-40 mix-blend-multiply flex items-center justify-center font-rounded leading-none">
             {data.label ? data.label.charAt(0).toUpperCase() : '?'}
           </span>
         ) : data.icon?.startsWith('data:image/') ? (
           <img 
             src={data.icon} 
             alt="Avatar" 
             className="w-full h-full object-cover rounded-full pointer-events-none" 
           />
         ) : (
           <span className="flex items-center justify-center leading-none -translate-y-[1px]">
             {data.icon}
           </span>
         )}

        {/* Invisible hitboxes for drawing connections from the edges */}
        <Handle type="target" position={Position.Top} className="opacity-0 w-8 h-8 border-none !-top-4 cursor-crosshair" />
        <Handle type="source" position={Position.Bottom} className="opacity-0 w-8 h-8 border-none !-bottom-4 cursor-crosshair" />
        <Handle type="target" position={Position.Left} id="left-t" className="opacity-0 w-8 h-8 border-none !-left-4 cursor-crosshair" />
        <Handle type="source" position={Position.Right} id="right-s" className="opacity-0 w-8 h-8 border-none !-right-4 cursor-crosshair" />
      </div>
      
      <div className="bg-white px-3 py-1 font-bold text-sm border border-[var(--ui-color-card-border)] ui-text-brand w-max max-w-full text-center ui-layer-node ui-pill-label">
        {data.label || '無名氏'}
      </div>
    </div>
  );
};

export default memo(CharacterNode);
