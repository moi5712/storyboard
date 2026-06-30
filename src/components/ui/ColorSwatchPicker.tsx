import React from 'react';
import { Palette } from 'lucide-react';
import { cn } from '../../lib/cn';
import { contrastIconClass } from '../../utils/cardColors';
import { Label } from './Input';

export interface ColorSwatch {
  value: string;
  /** 選擇器上展示的顏色；卡片色票為較深版，儲存仍用 value */
  display?: string;
  label?: string;
}

export interface CustomColorSwatchProps {
  value: string;
  active: boolean;
  onChange: (hex: string) => void;
  ariaLabel?: string;
}

export interface ColorSwatchPickerProps {
  label?: string;
  swatches: readonly ColorSwatch[];
  value: string;
  onChange: (value: string) => void;
  /** 排在色票列最前的自訂色圓點 */
  customColor?: CustomColorSwatchProps;
  /** 色票橫排不換行 */
  nowrap?: boolean;
  /** 固定欄數 grid（例如 3 = 三個一排） */
  columns?: 3 | 4 | 5;
  className?: string;
}

const swatchClass = (selected: boolean) =>
  cn(
    'size-6 shrink-0 rounded-full',
    selected && 'outline outline-2 outline-accent outline-offset-2'
  );

function CustomColorSwatch({
  value,
  active,
  onChange,
  ariaLabel,
}: CustomColorSwatchProps) {
  return (
    <label
      title={ariaLabel ?? '自訂顏色'}
      aria-label={ariaLabel ?? '自訂顏色'}
      className={cn(
        'relative flex cursor-pointer items-center justify-center',
        swatchClass(active)
      )}
    >
      <span
        className="pointer-events-none block size-full rounded-full"
        style={{ backgroundColor: value }}
      />
      <Palette
        size={12}
        className={cn('pointer-events-none absolute', contrastIconClass(value))}
        aria-hidden
      />
      <input
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="absolute inset-0 size-full cursor-pointer opacity-0"
        aria-label={ariaLabel ?? '自訂顏色'}
      />
    </label>
  );
}

const swatchRowGridClass: Record<3 | 4 | 5, string> = {
  3: 'grid grid-cols-3 gap-2 p-1 justify-items-center',
  4: 'grid grid-cols-4 gap-2 p-1 justify-items-center',
  5: 'grid grid-cols-5 gap-2 p-1 justify-items-center',
};

/** 色票選擇：小圓點橫排，選中僅靠 accent 外框標示 */
export function ColorSwatchPicker({
  label,
  swatches,
  value,
  onChange,
  customColor,
  nowrap,
  columns,
  className,
}: ColorSwatchPickerProps) {
  return (
    <div className={cn('space-y-2', className)}>
      {label && <Label>{label}</Label>}
      <div
        className={
          columns
            ? swatchRowGridClass[columns]
            : cn('flex items-center gap-2 p-1', nowrap ? 'flex-nowrap' : 'flex-wrap')
        }
      >
        {customColor && <CustomColorSwatch {...customColor} />}
        {swatches.map((swatch) => {
          const isSelected =
            !customColor?.active &&
            value.toUpperCase() === swatch.value.toUpperCase();
          return (
            <button
              key={swatch.value}
              type="button"
              title={swatch.label}
              aria-label={swatch.label ?? swatch.value}
              aria-pressed={isSelected}
              onClick={() => onChange(swatch.value)}
              className={swatchClass(isSelected)}
              style={{ backgroundColor: swatch.display ?? swatch.value }}
            />
          );
        })}
      </div>
    </div>
  );
}
