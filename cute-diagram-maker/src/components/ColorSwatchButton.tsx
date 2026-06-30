import type { ReactNode } from "react";
import { cn } from "../lib/utils";
import { UI_COLORS } from "../constants";

/** 柔和色輪（自訂顏色按鈕用） */
const SPECTRUM_CONIC =
  "conic-gradient(from 0deg at 50% 50%, #ff9aab, #ffb89a, #ffd18a, #fff09a, #d4f29a, #9ef2b0, #8ee8dc, #8ed4ff, #b8b4ff, #e4b4ff, #ffa8e8, #ff9aab)";

interface ColorSwatchButtonProps {
  color: string;
  title?: string;
  selected?: boolean;
  onClick: () => void;
  sizeClassName?: string;
  /** 有內容時不填滿底色（例如自訂顏色按鈕） */
  children?: ReactNode;
  /** 圓形色輪背景（與 color 擇一顯示；不與 children 併用） */
  spectrum?: boolean;
}

export function ColorSwatchButton({
  color,
  title,
  selected = false,
  onClick,
  sizeClassName = "h-9 w-9",
  children,
  spectrum = false,
}: ColorSwatchButtonProps) {
  const isSpectrum = spectrum && !children;
  const isFill = !children && !isSpectrum;
  /** 選中：色塊外先一圈細白，再一圈粉紅（用 box-shadow 避免與 border 打架） */
  const selectedRing =
    "0 0 0 1px #ffffff, 0 0 0 4px var(--ui-color-accent-pink)";

  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={cn(
        sizeClassName,
        "shrink-0 rounded-full aspect-square inline-flex items-center justify-center",
        isSpectrum
          ? "relative overflow-hidden !border-0 p-0 transition-[box-shadow] duration-150"
          : "ui-swatch-btn",
        isSpectrum && !selected && "border-transparent hover:border-transparent",
        isFill && color === UI_COLORS.white && !selected && "border-gray-100 hover:border-gray-200",
        isFill && color !== UI_COLORS.white && !selected && "border-transparent hover:border-gray-200",
        !isFill && !isSpectrum && !selected && "border-gray-200 bg-gray-50 text-gray-600 hover:bg-gray-100",
        selected && "border-transparent hover:border-transparent"
      )}
      style={{
        ...(isFill ? { backgroundColor: color } : {}),
        ...(selected ? { boxShadow: selectedRing } : {}),
      }}
    >
      {isSpectrum ? (
        <span
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-1/2 h-[132%] w-[132%] -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{ background: SPECTRUM_CONIC }}
        />
      ) : (
        children
      )}
    </button>
  );
}
