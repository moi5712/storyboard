import { useEffect, useRef } from 'react';

/** 點擊外部或按 Esc 關閉浮層；監聽僅在 enabled 時掛載，callback / 忽略節點用 ref 避免 effect 反覆重置 */
export function useDismissOnOutsideClick(
  onDismiss: () => void,
  getIgnoreTargets: () => (HTMLElement | null | undefined)[],
  enabled = true
) {
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;
  const getIgnoreRef = useRef(getIgnoreTargets);
  getIgnoreRef.current = getIgnoreTargets;

  useEffect(() => {
    if (!enabled) return;

    let attached = false;
    const suppressUntil = Date.now() + 200;

    const dismissIfOutside = (e: Event) => {
      if (Date.now() < suppressUntil) return;
      const target = e.target as Node;
      for (const el of getIgnoreRef.current()) {
        if (el?.contains(target)) return;
      }
      onDismissRef.current();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismissRef.current();
    };

    const timer = window.setTimeout(() => {
      attached = true;
      document.addEventListener('pointerup', dismissIfOutside, true);
      window.addEventListener('keydown', onKeyDown);
    }, 0);

    return () => {
      clearTimeout(timer);
      if (attached) {
        document.removeEventListener('pointerup', dismissIfOutside, true);
        window.removeEventListener('keydown', onKeyDown);
      }
    };
  }, [enabled]);
}
