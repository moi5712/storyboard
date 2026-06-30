import React, { useCallback, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../../lib/cn';
import { MenuItem, getMenuScrollBelowAnchor, menuScrollClass, useExclusiveComboboxMenu } from './menu';
import type { MenuScrollLayout } from './menu';
import {
  InlineTagSelect,
  type InlineTagSelectItem,
} from './InlineTagSelect';

export interface TagPickerOption {
  id: string;
  label: string;
}

export interface TagPickerFieldProps {
  label: string;
  options: TagPickerOption[];
  selected: string[];
  onChange: (selected: string[]) => void;
  placeholder?: string;
  emptyAddLabel?: string;
  icon?: React.ReactNode;
  className?: string;
}

export function TagPickerField({
  label,
  options,
  selected,
  onChange,
  placeholder = '搜尋…',
  emptyAddLabel,
  icon,
  className,
}: TagPickerFieldProps) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const menuPortalRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const shouldFocusInputRef = useRef(false);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number; minWidth: number } | null>(
    null
  );
  const [menuScroll, setMenuScroll] = useState<MenuScrollLayout>({ scroll: false });

  const selectedItems: InlineTagSelectItem[] = selected
    .map((id) => options.find((o) => o.id === id))
    .filter((o): o is TagPickerOption => o != null);

  const filtered = options.filter(
    (o) =>
      !selected.includes(o.id) &&
      o.label.toLowerCase().includes(query.trim().toLowerCase())
  );

  const add = (id: string) => {
    if (selected.includes(id)) return;
    onChange([...selected, id]);
    setQuery('');
    shouldFocusInputRef.current = true;
    setOpen(true);
  };

  useLayoutEffect(() => {
    if (!shouldFocusInputRef.current) return;
    shouldFocusInputRef.current = false;
    inputRef.current?.focus({ preventScroll: true });
  });

  const remove = (id: string) => {
    onChange(selected.filter((x) => x !== id));
  };

  const updateMenuPos = useCallback(() => {
    const root = rootRef.current;
    const list = listRef.current;
    if (!root) return;
    const rect = root.getBoundingClientRect();
    setMenuPos({
      top: rect.bottom + 4,
      left: rect.left,
      minWidth: Math.max(rect.width, 160),
    });
    if (list) {
      setMenuScroll(getMenuScrollBelowAnchor(rect, list.getBoundingClientRect().height));
    } else {
      setMenuScroll({ scroll: false });
    }
  }, []);

  useLayoutEffect(() => {
    if (!open) {
      setMenuPos(null);
      setMenuScroll({ scroll: false });
      return;
    }
    updateMenuPos();
    window.addEventListener('resize', updateMenuPos);
    window.addEventListener('scroll', updateMenuPos, true);
    return () => {
      window.removeEventListener('resize', updateMenuPos);
      window.removeEventListener('scroll', updateMenuPos, true);
    };
  }, [open, filtered.length, query, updateMenuPos]);

  useExclusiveComboboxMenu(open, setOpen, rootRef, menuPortalRef);

  const onInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && filtered[0]) {
      e.preventDefault();
      add(filtered[0].id);
    }
    if (e.key === 'Backspace' && !query && selected.length > 0) {
      remove(selected[selected.length - 1]!);
    }
    if (e.key === 'Escape') {
      setOpen(false);
      setQuery('');
    }
  };

  const addLabel = emptyAddLabel ?? `加入${label}`;

  const openPicker = () => {
    setOpen(true);
    shouldFocusInputRef.current = true;
  };

  const togglePicker = () => {
    if (open) setOpen(false);
    else openPicker();
  };

  return (
    <div
      className={cn('min-w-0 cursor-pointer', className)}
      data-body-menu-root
      ref={rootRef}
      role="combobox"
      aria-expanded={open}
      aria-haspopup="listbox"
      aria-label={label}
      onClick={togglePicker}
    >
      <InlineTagSelect
        items={selectedItems}
        onRemove={remove}
        addTrigger={
          <span className="inline-flex shrink-0 items-center gap-1 text-muted pointer-events-none">
            {icon}
            {selectedItems.length === 0 ? <span>{addLabel}</span> : null}
          </span>
        }
      />

      {open &&
        menuPos &&
        createPortal(
          <div
            ref={menuPortalRef}
            data-body-menu-root
            style={{
              position: 'fixed',
              top: menuPos.top,
              left: menuPos.left,
              minWidth: menuPos.minWidth,
              zIndex: 60,
            }}
            className="w-max max-w-xs overflow-hidden rounded-lg border border-border bg-surface shadow-elevated"
          >
            <div className="border-b border-border px-2.5 py-1.5">
              <input
                ref={inputRef}
                type="text"
                value={query}
                role="combobox"
                aria-expanded={open}
                aria-controls={listId}
                aria-autocomplete="list"
                onChange={(e) => {
                  setQuery(e.target.value);
                  setOpen(true);
                }}
                onKeyDown={onInputKeyDown}
                placeholder={placeholder}
                className="w-full border-0 bg-transparent py-0.5 text-xs text-foreground outline-none placeholder:text-muted"
              />
            </div>
            {filtered.length === 0 ? (
              <div className="px-3 py-2 text-xs text-muted">沒有符合的項目</div>
            ) : (
              <ul
                ref={listRef}
                id={listId}
                role="listbox"
                className={cn('py-0.5', menuScrollClass(menuScroll))}
                style={menuScroll.maxHeight ? { maxHeight: menuScroll.maxHeight } : undefined}
              >
                {filtered.map((item) => (
                  <li key={item.id} role="option">
                    <MenuItem
                      className="gap-2"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => add(item.id)}
                    >
                      <span className="truncate">{item.label}</span>
                    </MenuItem>
                  </li>
                ))}
              </ul>
            )}
          </div>,
          document.body
        )}
    </div>
  );
}
