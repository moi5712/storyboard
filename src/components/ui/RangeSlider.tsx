import React from 'react';
import { cn } from '../../lib/cn';
import { Label } from './Input';

export interface RangeSliderProps {
  label?: string;
  inputId?: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** 數值後綴，例如「分鐘」 */
  suffix?: string;
  className?: string;
  disabled?: boolean;
}

export function RangeSlider({
  label,
  inputId,
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  suffix,
  className,
  disabled,
}: RangeSliderProps) {
  const percent = max === min ? 0 : ((value - min) / (max - min)) * 100;

  const valueLabel = (
    <span className="text-xs text-muted tabular-nums">
      {value}
      {suffix}
    </span>
  );

  const slider = (
    <div className="min-w-0 overflow-x-clip">
      <input
        id={inputId}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        className="ui-range block w-full"
        style={{ '--range-percent': `${percent}%` } as React.CSSProperties}
      />
    </div>
  );

  if (!label) {
    return (
      <div className={cn('flex min-h-5 items-center gap-2 min-w-0', className)}>
        {slider}
        {valueLabel}
      </div>
    );
  }

  return (
    <div className={cn('space-y-1', className)}>
      <div className="flex items-center justify-between">
        <Label htmlFor={inputId}>{label}</Label>
        {valueLabel}
      </div>
      {slider}
    </div>
  );
}
