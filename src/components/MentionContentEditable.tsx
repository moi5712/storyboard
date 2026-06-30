import React, { useCallback, useLayoutEffect, useRef } from 'react';
import type { Character } from '../types';
import {
  getSerializedCaretOffset,
  renderMentionContent,
  serializeMentionField,
} from '../utils/bodyMention';
import { cn } from '../lib/cn';

export interface MentionContentEditableProps {
  value: string;
  onChange: (text: string, el: HTMLDivElement) => void;
  onKeyDown?: (e: React.KeyboardEvent<HTMLDivElement>, text: string, el: HTMLDivElement) => void;
  onCaretMove?: (el: HTMLDivElement) => void;
  characters: Character[];
  placeholder?: string;
  className?: string;
  'data-body-focus'?: string | boolean;
}

const MentionContentEditable = React.forwardRef<HTMLDivElement, MentionContentEditableProps>(
  function MentionContentEditable(
    { value, onChange, onKeyDown, onCaretMove, placeholder, className, characters: _characters, ...props },
    forwardedRef
  ) {
    const innerRef = useRef<HTMLDivElement>(null);
    const lastSerialized = useRef<string | null>(null);
    const isLocalEdit = useRef(false);

    useLayoutEffect(() => {
      const el = innerRef.current;
      if (!el) return;
      if (isLocalEdit.current) {
        isLocalEdit.current = false;
        const currentDom = serializeMentionField(el);
        if (currentDom === value) {
          lastSerialized.current = value;
          return;
        }
        // DOM 與 value 不符（例如剛選取了提及），落穿繼續渲染
      }
      if (value === lastSerialized.current) return;
      if (value === '') {
        const current = serializeMentionField(el);
        if (current === '' || current === '\n') {
          lastSerialized.current = '';
          return;
        }
      }
      renderMentionContent(el, value);
      lastSerialized.current = value;
    }, [value]);

    useLayoutEffect(() => {
      const el = innerRef.current;
      if (!el) return;
      el.style.height = 'auto';
      el.style.height = `${el.scrollHeight}px`;
    }, [value]);

    const emitChange = useCallback(() => {
      const el = innerRef.current;
      if (!el) return;
      const text = serializeMentionField(el);
      isLocalEdit.current = true;
      lastSerialized.current = text;
      onChange(text, el);
      el.style.height = 'auto';
      el.style.height = `${el.scrollHeight}px`;
    }, [onChange]);

    const notifyCaretMove = useCallback(() => {
      const el = innerRef.current;
      if (!el) return;
      onCaretMove?.(el);
    }, [onCaretMove]);

    const setRef = (el: HTMLDivElement | null) => {
      innerRef.current = el;
      if (typeof forwardedRef === 'function') forwardedRef(el);
      else if (forwardedRef) forwardedRef.current = el;
    };

    return (
      <div
        ref={setRef}
        role="textbox"
        aria-multiline="true"
        contentEditable
        suppressContentEditableWarning
        data-placeholder={placeholder}
        className={cn('ui-body-mention-field', className)}
        onInput={emitChange}
        onMouseUp={notifyCaretMove}
        onKeyUp={(e) => {
          if (
            e.key.startsWith('Arrow') ||
            e.key === 'Home' ||
            e.key === 'End' ||
            e.key === 'Backspace' ||
            e.key === 'Delete'
          ) {
            requestAnimationFrame(() => notifyCaretMove());
          }
        }}
        onKeyDown={(e) => {
          const el = innerRef.current;
          if (!el) return;
          const text = serializeMentionField(el);
          onKeyDown?.(e, text, el);
        }}
        {...props}
      />
    );
  }
);

export { getSerializedCaretOffset, setSerializedCaretOffset } from '../utils/bodyMention';
export default MentionContentEditable;
