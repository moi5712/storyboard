import type { Card, PlotCardLink, Script } from '../../types';
import { applyPlotLinksToCard, mergePlotLinksIntoOverlay } from '../../utils/scriptCards';

type PlotOverlayPatch = Partial<
  Pick<
    Card,
    | 'stageId'
    | 'durationMinutes'
    | 'conflictLevel'
    | 'importanceLevel'
    | 'plotGuide'
    | 'content'
    | 'characterTags'
    | 'worldTags'
    | 'color'
  >
> & {
  plotLinks?: PlotCardLink[];
};

export function patchDocumentCard(
  cards: Card[],
  scripts: Script[],
  activeScript: Script,
  cardId: string,
  patch: Partial<Card>,
  overlayPatch?: PlotOverlayPatch
): { cards: Card[]; scripts: Script[] } {
  const nextCards = cards.map((card) => (card.id === cardId ? { ...card, ...patch } : card));
  const overlay = activeScript.cardOverlays[cardId];
  if (!overlay?.included || !overlayPatch) {
    return { cards: nextCards, scripts };
  }

  const { plotLinks, ...rest } = overlayPatch;
  let nextOverlay = { ...overlay, ...rest };
  if (plotLinks !== undefined) {
    nextOverlay = mergePlotLinksIntoOverlay(nextOverlay, plotLinks.length > 0 ? plotLinks : undefined);
  }

  const nextScripts = scripts.map((script) =>
    script.id === activeScript.id
      ? {
          ...script,
          cardOverlays: {
            ...script.cardOverlays,
            [cardId]: nextOverlay,
          },
        }
      : script
  );

  const plotLinksPatch =
    plotLinks !== undefined
      ? applyPlotLinksToCard(
          nextCards.find((c) => c.id === cardId)!,
          plotLinks.length > 0 ? plotLinks : undefined
        )
      : null;

  return {
    cards: plotLinksPatch
      ? nextCards.map((card) => (card.id === cardId ? plotLinksPatch : card))
      : nextCards,
    scripts: nextScripts,
  };
}
