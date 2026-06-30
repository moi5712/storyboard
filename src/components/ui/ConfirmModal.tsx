import React, { useState } from 'react';
import { ModalOverlay, ModalBox } from './Modal';
import { Button } from './Button';
import { Input, Label } from './Input';

export interface ConfirmModalProps {
  open: boolean;
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'primary';
  /** 若提供，使用者須輸入完全相符才能確認 */
  confirmText?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = '確認',
  cancelLabel = '取消',
  variant = 'danger',
  confirmText,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  const [typed, setTyped] = useState('');

  if (!open) return null;

  const canConfirm = !confirmText || typed === confirmText;

  const handleConfirm = () => {
    if (!canConfirm) return;
    onConfirm();
    setTyped('');
  };

  const handleCancel = () => {
    setTyped('');
    onCancel();
  };

  return (
    <ModalOverlay onClose={handleCancel}>
      <ModalBox className="max-w-sm space-y-4 p-6 text-left">
        <h4 className="text-base font-bold text-foreground">{title}</h4>
        {message && <p className="text-sm text-foreground-secondary">{message}</p>}
        {confirmText && (
          <div className="space-y-1">
            <Label htmlFor="confirm-input">
              請輸入「{confirmText}」以確認
            </Label>
            <Input
              id="confirm-input"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              autoComplete="off"
            />
          </div>
        )}
        <div className="flex items-center gap-2.5 pt-2">
          <Button variant="secondary" size="sm" className="flex-1" onClick={handleCancel}>
            {cancelLabel}
          </Button>
          <Button
            variant={variant === 'danger' ? 'danger' : 'primary'}
            size="sm"
            className="flex-1"
            disabled={!canConfirm}
            onClick={handleConfirm}
          >
            {confirmLabel}
          </Button>
        </div>
      </ModalBox>
    </ModalOverlay>
  );
}
