import React from 'react';
import { cn } from '../../lib/cn';
import { ModalOverlay, ModalContent, ModalHeader, ModalFooter } from './Modal';
import { Button } from './Button';
import { SimpleTabBar } from './SimpleTabBar';

export const EDIT_MODAL_CLASS = 'h-[85vh] w-full max-h-[90dvh]';

export interface EditModalTabBarProps<T extends string> {
  items: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  'aria-label'?: string;
  className?: string;
}

export function EditModalTabBar<T extends string>({
  items,
  value,
  onChange,
  'aria-label': ariaLabel = '編輯分頁',
  className,
}: EditModalTabBarProps<T>) {
  return (
    <SimpleTabBar
      items={items}
      value={value}
      onChange={onChange}
      aria-label={ariaLabel}
      className={className}
    />
  );
}

export interface EditModalShellProps {
  ariaLabel: string;
  onClose: () => void;
  onSave: () => void;
  onDelete?: () => void;
  title?: React.ReactNode;
  /** header 最左側（標題前），與 title、headerExtra 同一列 */
  headerLeading?: React.ReactNode;
  headerExtra?: React.ReactNode;
  tabs?: React.ReactNode;
  aside?: React.ReactNode;
  children: React.ReactNode;
  saveLabel?: string;
  deleteLabel?: string;
  /** 模態最大寬度，預設 max-w-2xl */
  modalClassName?: string;
}

export function EditModalShell({
  ariaLabel,
  onClose,
  onSave,
  onDelete,
  title,
  headerLeading,
  headerExtra,
  tabs,
  aside,
  children,
  saveLabel = '保存',
  deleteLabel = '刪除',
  modalClassName = 'max-w-2xl',
}: EditModalShellProps) {
  return (
    <ModalOverlay onClose={onClose}>
      <ModalContent className={cn(EDIT_MODAL_CLASS, modalClassName)} aria-label={ariaLabel}>
        <ModalHeader className={cn('flex-col items-stretch gap-2 border-b-0', tabs && 'pb-0')}>
          <div className="flex min-w-0 items-center gap-3">
            {headerLeading}
            {title && <div className="flex min-h-0 min-w-0 flex-1 items-center">{title}</div>}
            {headerExtra}
          </div>
          {tabs && <div className="min-w-0">{tabs}</div>}
        </ModalHeader>

        <div className="flex min-h-0 flex-1 overflow-hidden">
          <div className="ui-scrollbar-hide min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden">
            <div className="px-6 pt-4 pb-6">{children}</div>
          </div>
          {aside && (
            <aside
              aria-label="編輯工具"
              className="ui-scrollbar-hide flex w-48 min-h-0 min-w-0 shrink-0 flex-col overflow-x-hidden overflow-y-auto border-l border-border p-4"
            >
              <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">{aside}</div>
            </aside>
          )}
        </div>

        <ModalFooter className="flex w-full items-center gap-3 border-t-0">
          {onDelete ? (
            <Button
              variant="danger"
              size="sm"
              type="button"
              className="mr-auto"
              onClick={onDelete}
            >
              {deleteLabel}
            </Button>
          ) : (
            <span className="mr-auto" />
          )}
          <div className="flex shrink-0 items-center gap-2">
            <Button variant="ghost" size="sm" type="button" onClick={onClose}>
              取消
            </Button>
            <Button size="sm" type="button" onClick={onSave}>
              {saveLabel}
            </Button>
          </div>
        </ModalFooter>
      </ModalContent>
    </ModalOverlay>
  );
}
