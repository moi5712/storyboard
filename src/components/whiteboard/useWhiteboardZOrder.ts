import { useCallback, useRef, type MutableRefObject } from 'react';
import type { Card, WhiteboardItem } from '../../types';

export function useWhiteboardZOrder(
  cardsRef: MutableRefObject<Card[]>,
  wbitemsRef: MutableRefObject<WhiteboardItem[]>
) {
  const elementZOrderRef = useRef<Record<string, number>>({});
  const nextElementZRef = useRef(0);
  const dragLiftZRef = useRef<{ elementId: string; z: number } | null>(null);

  const bumpElementZ = useCallback(() => {
    const floor = cardsRef.current.length + wbitemsRef.current.length;
    if (nextElementZRef.current < floor) {
      nextElementZRef.current = floor;
    }
    nextElementZRef.current += 1;
    return nextElementZRef.current;
  }, [cardsRef, wbitemsRef]);

  const bringElementToFront = useCallback(
    (elementId: string) => {
      elementZOrderRef.current[elementId] = bumpElementZ();
    },
    [bumpElementZ]
  );

  const liftElementDom = useCallback(
    (elementId: string, el: HTMLElement) => {
      const z = bumpElementZ();
      el.style.zIndex = String(z);
      dragLiftZRef.current = { elementId, z };
    },
    [bumpElementZ]
  );

  const persistElementZOrder = useCallback(
    (elementId: string) => {
      const lift = dragLiftZRef.current;
      dragLiftZRef.current = null;
      elementZOrderRef.current[elementId] =
        lift?.elementId === elementId ? lift.z : bumpElementZ();
    },
    [bumpElementZ]
  );

  const getCardFallbackZ = useCallback(
    (cardId: string) => {
      const index = cardsRef.current.findIndex((card) => card.id === cardId);
      return index >= 0 ? index + 1 : 1;
    },
    [cardsRef]
  );

  const getWbItemFallbackZ = useCallback(
    (itemId: string) => {
      const index = wbitemsRef.current.findIndex((item) => item.id === itemId);
      return index >= 0
        ? cardsRef.current.length + index + 1
        : cardsRef.current.length + 1;
    },
    [cardsRef, wbitemsRef]
  );

  const syncElementZDom = useCallback(
    (el: HTMLElement | undefined | null, elementId: string, fallbackZ: number) => {
      if (!el) return;
      el.style.zIndex = String(elementZOrderRef.current[elementId] ?? fallbackZ);
    },
    []
  );

  return {
    elementZOrderRef,
    dragLiftZRef,
    bringElementToFront,
    liftElementDom,
    persistElementZOrder,
    getCardFallbackZ,
    getWbItemFallbackZ,
    syncElementZDom,
  };
}
