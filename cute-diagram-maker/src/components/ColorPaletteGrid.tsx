import { useMemo, useRef } from "react";
import { UI_COLORS } from "../constants";
import { ColorSwatchButton } from "./ColorSwatchButton";

type PaletteColor = {
  name: string;
  value: string;
};

interface ColorPaletteGridProps {
  colors: PaletteColor[];
  selectedValue?: string;
  onSelect: (value: string) => void;
  /** 最後一格顯示調色盤，開啟系統取色器 */
  showCustomPicker?: boolean;
}

function normalizeColorInputValue(value: string | undefined): string {
  if (value && /^#[0-9A-Fa-f]{6}$/.test(value)) return value;
  return "#FFD1DC";
}

export function ColorPaletteGrid({ colors, selectedValue, onSelect, showCustomPicker = false }: ColorPaletteGridProps) {
  const customInputRef = useRef<HTMLInputElement>(null);
  const presetValues = useMemo(() => new Set(colors.map((c) => c.value)), [colors]);
  const customSelected = Boolean(selectedValue && !presetValues.has(selectedValue));

  return (
    <div className="grid grid-cols-5 gap-3">
      {colors.map((color) => (
        <div key={color.name} className="flex justify-center">
          <ColorSwatchButton
            onClick={() => onSelect(color.value)}
            color={color.value}
            selected={selectedValue === color.value}
            title={color.name}
            sizeClassName="h-9 w-9"
          />
        </div>
      ))}
      {showCustomPicker && (
        <div className="flex justify-center">
          <input
            ref={customInputRef}
            type="color"
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            value={normalizeColorInputValue(selectedValue)}
            onChange={(e) => onSelect(e.target.value)}
          />
          <ColorSwatchButton
            color={UI_COLORS.white}
            title="自訂顏色"
            spectrum
            selected={customSelected}
            onClick={() => customInputRef.current?.click()}
            sizeClassName="h-9 w-9"
          />
        </div>
      )}
    </div>
  );
}
