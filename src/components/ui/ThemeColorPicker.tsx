import React from 'react';
import { Label } from './Input';
import { cn } from '../../lib/cn';

export interface ThemeColorPickerProps {
  id: string;
  value: string;
  onChange: (hex: string) => void;
  label?: string;
  className?: string;
}

export function ThemeColorPicker({
  id,
  value,
  onChange,
  label = '主題色',
  className,
}: ThemeColorPickerProps) {
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <Label htmlFor={id}>{label}</Label>
      <input
        id={id}
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="size-8 cursor-pointer rounded border border-border bg-transparent"
      />
    </div>
  );
}
