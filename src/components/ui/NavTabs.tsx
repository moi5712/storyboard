import React from 'react';
import { SegmentedControl, SegmentedItem } from './SegmentedControl';

export interface NavTabsProps {
  items: { id: string; label: string }[];
  active: string;
  onChange: (id: string) => void;
  className?: string;
  'aria-label'?: string;
}

export function NavTabs({ items, active, onChange, className, 'aria-label': ariaLabel = '主要導覽' }: NavTabsProps) {
  return (
    <SegmentedControl as="nav" className={className} aria-label={ariaLabel}>
      {items.map(({ id, label }) => (
        <SegmentedItem key={id} active={active === id} onClick={() => onChange(id)} isNav>
          {label}
        </SegmentedItem>
      ))}
    </SegmentedControl>
  );
}

export interface ToggleGroupProps<T extends string> {
  items: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
  'aria-label'?: string;
}

export function ToggleGroup<T extends string>({
  items,
  value,
  onChange,
  className,
  'aria-label': ariaLabel,
}: ToggleGroupProps<T>) {
  return (
    <SegmentedControl className={className} aria-label={ariaLabel}>
      {items.map(({ value: v, label }) => (
        <SegmentedItem key={v} active={value === v} onClick={() => onChange(v)}>
          {label}
        </SegmentedItem>
      ))}
    </SegmentedControl>
  );
}
