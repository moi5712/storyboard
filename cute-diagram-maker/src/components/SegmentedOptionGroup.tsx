import { ReactNode } from "react";
import { cn } from "../lib/utils";

export interface SegmentedOption<T extends string> {
  value: T;
  label: ReactNode;
  title?: string;
  selected?: boolean;
  onClick?: () => void;
}

interface SegmentedOptionGroupProps<T extends string> {
  options: ReadonlyArray<SegmentedOption<T>>;
  value?: T;
  onChange?: (value: T) => void;
  columnsClassName?: string;
  buttonClassName?: string;
}

export function SegmentedOptionGroup<T extends string>({
  options,
  value,
  onChange,
  columnsClassName = "grid-cols-2",
  buttonClassName = "px-3 py-2 text-sm",
}: SegmentedOptionGroupProps<T>) {
  return (
    <div className={cn("grid gap-2", columnsClassName)}>
      {options.map((option) => {
        const isSelected = option.selected ?? (value !== undefined && option.value === value);
        return (
          <button
            key={option.value}
            title={option.title}
            onClick={() => {
              if (option.onClick) {
                option.onClick();
                return;
              }
              onChange?.(option.value);
            }}
            className={cn(
              "ui-option-btn border-2 w-full rounded-full",
              buttonClassName,
              isSelected ? "ui-option-selected" : "ui-option-unselected"
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
