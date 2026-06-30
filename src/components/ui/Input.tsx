import React, { useRef, useCallback, useLayoutEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../lib/cn';
import { AnchorDropdown, MenuItem } from './menu';

export type LabelVariant = 'field' | 'emphasis' | 'section';

const LABEL_VARIANT_CLASS: Record<LabelVariant, string> = {
  field: 'ui-label',
  emphasis: 'ui-label-emphasis',
  section: 'ui-label-section',
};

export interface LabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {
  variant?: LabelVariant;
}

export function Label({ className, variant = 'field', ...props }: LabelProps) {
  return <label className={cn(LABEL_VARIANT_CLASS[variant], className)} {...props} />;
}

/** @deprecated 改用 Label */
export function LabelSm({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <Label className={className} {...props} />;
}

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn('ui-input', className)} {...props} />;
}

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn('ui-textarea', className)} {...props} />;
}

export function AutoResizeTextarea({
  className,
  value,
  onChange,
  minRows = 1,
  variant = 'default',
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  minRows?: number;
  variant?: 'default' | 'body';
}) {
  const ref = useRef<HTMLTextAreaElement>(null);

  const adjustHeight = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = '0px';
    const styles = window.getComputedStyle(el);
    const lineHeight = Number.parseFloat(styles.lineHeight);
    const lineSize = Number.isFinite(lineHeight) ? lineHeight : 20;
    const paddingY =
      Number.parseFloat(styles.paddingTop) + Number.parseFloat(styles.paddingBottom);
    const borderY =
      Number.parseFloat(styles.borderTopWidth) + Number.parseFloat(styles.borderBottomWidth);
    const minHeight = minRows * lineSize + paddingY + borderY;
    el.style.height = `${Math.max(el.scrollHeight, minHeight)}px`;
  }, [minRows]);

  useLayoutEffect(() => {
    adjustHeight();
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => adjustHeight());
    observer.observe(el);
    return () => observer.disconnect();
  }, [value, adjustHeight]);

  const baseClass =
    variant === 'body'
      ? 'ui-body-textarea min-h-5 overflow-hidden resize-none leading-5'
      : 'ui-textarea overflow-hidden resize-none';

  return (
    <textarea
      ref={ref}
      rows={minRows}
      value={value}
      onChange={(e) => {
        onChange?.(e);
        adjustHeight();
      }}
      className={cn(baseClass, className)}
      {...props}
    />
  );
}

/** 無邊框、無背景 — 用於模態內嵌編輯區 */
export function PlainTextarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        'w-full bg-transparent border-0 p-0 text-sm text-foreground resize-none',
        'focus:outline-none placeholder:text-muted',
        className
      )}
      {...props}
    />
  );
}

type SelectOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

function getOptionsFromChildren(children: React.ReactNode): SelectOption[] {
  const options: SelectOption[] = [];
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child) || child.type !== 'option') return;
    const props = child.props as {
      value?: string | number;
      children?: React.ReactNode;
      disabled?: boolean;
    };
    options.push({
      value: String(props.value ?? ''),
      label: String(props.children ?? ''),
      disabled: props.disabled,
    });
  });
  return options;
}

type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement> & {
  placement?: 'top' | 'bottom';
};

export function Select({
  className,
  children,
  value,
  onChange,
  id,
  disabled,
  placement = 'bottom',
}: SelectProps) {
  const [open, setOpen] = useState(false);
  const options = getOptionsFromChildren(children);
  const currentValue = value == null ? '' : String(value);
  const selectedLabel = options.find((opt) => opt.value === currentValue)?.label ?? '';

  const handleSelect = (nextValue: string) => {
    setOpen(false);
    onChange?.({
      target: { value: nextValue },
    } as React.ChangeEvent<HTMLSelectElement>);
  };

  return (
    <div className={cn('ui-select-wrap', className)}>
      <AnchorDropdown
        open={open && !disabled}
        onOpenChange={setOpen}
        placement={placement}
        portal
        matchAnchorWidth
        className="w-full"
        panelClassName="z-30 min-w-0 py-1"
        trigger={
          <button
            type="button"
            id={id}
            disabled={disabled}
            aria-haspopup="listbox"
            aria-expanded={open}
            onClick={() => {
              if (!disabled) setOpen((prev) => !prev);
            }}
            className="ui-select w-full min-w-0 text-left disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span className="block truncate">{selectedLabel}</span>
          </button>
        }
      >
        {options.map((opt) => (
          <MenuItem
            key={opt.value}
            disabled={opt.disabled}
            className={cn(
              currentValue === opt.value && 'bg-surface-muted font-semibold',
              opt.disabled && 'opacity-50 cursor-not-allowed'
            )}
            onClick={() => {
              if (!opt.disabled) handleSelect(opt.value);
            }}
          >
            {opt.label}
          </MenuItem>
        ))}
      </AnchorDropdown>
      <span className="ui-select-chevron" aria-hidden>
        <ChevronDown className="size-4" strokeWidth={2} />
      </span>
    </div>
  );
}

export function InlineTitleInput({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'font-bold bg-transparent border-0',
        'focus:outline-none',
        'transition-colors text-foreground',
        className
      )}
      {...props}
    />
  );
}
