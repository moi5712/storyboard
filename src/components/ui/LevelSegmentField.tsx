import React, { useState } from 'react';
import { cn } from '../../lib/cn';
import { Label } from './Input';

export interface LevelSegment {
  level: number;
  /** 選中區段套用的 Tailwind 背景 class */
  activeClass: string;
}

export interface LevelSegmentFieldProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  segments: LevelSegment[];
  /** index 0 保留；index 1 對應 level 1 的顯示文字 */
  levelLabels: readonly string[];
  inactiveClass?: string;
  className?: string;
}

function segmentClassName(
  segmentLevel: number,
  value: number,
  hover: number,
  segments: LevelSegment[],
  inactiveClass: string
): string {
  const faded = (cls: string) => `${cls} opacity-30`;

  const classForLevel = (level: number) =>
    segments.find((s) => s.level === level)?.activeClass ?? inactiveClass;

  // 已確認選取（無 hover）
  if (!hover) {
    if (value === 0) return inactiveClass;
    const unifiedClass = classForLevel(value);
    return segmentLevel <= value ? unifiedClass : inactiveClass;
  }

  // hover 預覽：顏色以 hover 等級為準
  const unifiedClass = classForLevel(hover);

  // 無等級 → 全淡；hover 已選等級 → 預覽取消（全淡）
  if (value === 0 || hover === value) {
    return segmentLevel <= hover ? faded(unifiedClass) : inactiveClass;
  }

  // 調整等級：已確認段實色，延伸段淡色
  const lo = Math.min(hover, value);
  const hi = Math.max(hover, value);
  if (segmentLevel <= lo) return unifiedClass;
  if (segmentLevel <= hi) return faded(unifiedClass);
  return inactiveClass;
}

/** 可點選、hover 預覽的分段等級滑桿（衝突／重要等級等） */
export function LevelSegmentField({
  label,
  value,
  onChange,
  segments,
  levelLabels,
  inactiveClass = 'bg-border',
  className,
}: LevelSegmentFieldProps) {
  const [hover, setHover] = useState(0);
  const displayLevel = hover || value;

  return (
    <div className={cn('space-y-1', className)}>
      <div className="flex items-center justify-between">
        <Label>{label}</Label>
        {displayLevel > 0 && (
          <span className="text-xs text-muted">{levelLabels[displayLevel]}</span>
        )}
      </div>
      <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
        {segments.map((segment) => (
          <button
            key={segment.level}
            type="button"
            onMouseEnter={() => setHover(segment.level)}
            onClick={() => {
              onChange(value === segment.level ? 0 : segment.level);
              setHover(0);
            }}
            className="flex flex-1 items-center py-1.5"
          >
            <span
              className={cn(
                'block h-2 w-full rounded-full',
                segmentClassName(segment.level, value, hover, segments, inactiveClass)
              )}
            />
          </button>
        ))}
      </div>
    </div>
  );
}

export const CONFLICT_LEVEL_SEGMENTS: LevelSegment[] = [
  { level: 1, activeClass: 'bg-emerald-500/80' },
  { level: 2, activeClass: 'bg-yellow-400/80' },
  { level: 3, activeClass: 'bg-amber-500/80' },
  { level: 4, activeClass: 'bg-orange-500/80' },
  { level: 5, activeClass: 'bg-red-500/80' },
];

export const CONFLICT_LEVEL_LABELS = ['', '平靜', '輕微', '中等', '激烈', '高峰'] as const;

export const IMPORTANCE_LEVEL_SEGMENTS: LevelSegment[] = [1, 2, 3, 4, 5].map((level) => ({
  level,
  activeClass: 'bg-accent',
}));

export const IMPORTANCE_LEVEL_LABELS = ['', '普通', '次要', '重要', '關鍵', '核心'] as const;
