import React, { useState, useRef, KeyboardEvent } from 'react';
import { cn } from '../../lib/cn';
import { Label } from './Input';
import { ChipInputShell, ChipTag, chipInlineInputClass } from './ChipTag';

export interface ChipInputProps {
  label?: string;
  values: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
  className?: string;
  id?: string;
}

export function ChipInput({
  label,
  values,
  onChange,
  placeholder = '輸入後按 Enter…',
  className,
  id,
}: ChipInputProps) {
  const [draft, setDraft] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const addChip = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed || values.includes(trimmed)) return;
    onChange([...values, trimmed]);
    setDraft('');
  };

  const removeChip = (index: number) => {
    onChange(values.filter((_, i) => i !== index));
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addChip(draft);
    } else if (e.key === 'Backspace' && !draft && values.length > 0) {
      onChange(values.slice(0, -1));
    }
  };

  return (
    <div className={cn('space-y-1.5', className)}>
      {label && <Label htmlFor={id}>{label}</Label>}
      <ChipInputShell onClick={() => inputRef.current?.focus()}>
        {values.map((chip, i) => (
          <ChipTag key={`${chip}-${i}`} label={chip} onRemove={() => removeChip(i)} />
        ))}
        <div className="relative flex min-w-[5rem] flex-1 items-center gap-0.5">
          <input
            ref={inputRef}
            id={id}
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={() => addChip(draft)}
            placeholder={values.length === 0 ? placeholder : '新增…'}
            className={chipInlineInputClass}
          />
        </div>
      </ChipInputShell>
    </div>
  );
}
