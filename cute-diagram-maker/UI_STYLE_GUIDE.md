# UI Style Guide

## Goals
- Keep visual language consistent across all components.
- Avoid one-off spacing/line-height fixes in individual nodes/buttons.
- Manage styles through reusable classes and design tokens.

## Design Tokens
- Defined in `src/index.css` under `@layer base > :root`.
- Current token groups:
  - **Color**: brand, surface, muted, accent, danger, card border
  - **Radius**: pill/card radius
  - **Layer**: toolbar, panel, node, edge-label, edge-label-active

## Typography Rules
- Global font is `--font-rounded` (applied on `html`, `body`, `#root`).
- Use `line-height: 1` for button and pill-like labels.
- Use `.ui-tight-text` for text that must visually center vertically.

## Shared UI Utilities
- `ui-card`: frosted panel card style.
- `ui-btn`: standard button primitive (layout, motion, line-height).
- `ui-btn-icon`: icon-only button primitive.
- `ui-btn-primary-pink` / `ui-btn-primary-blue`: primary action tones.
- `ui-btn-danger`: destructive action style.
- `ui-input`: standard input appearance.
- `ui-section-label`: form section label style.
- `ui-option-btn`: segmented/option button style.
- `ui-option-selected` / `ui-option-unselected`: segmented option states.
- `ui-swatch-btn`: reusable color swatch button style.
- `ui-pill` / `ui-pill-label`: pill container and text centering helpers.
- `ui-layer-toolbar` / `ui-layer-panel` / `ui-layer-node` / `ui-layer-edge-label-active`: standard layering classes.

## Shared Components
- `ColorSwatchButton`: single reusable swatch button primitive.
- `ColorPaletteGrid`: grid wrapper for color selection blocks.
- `SectionBlock`: section title + content wrapper.
- `SegmentedOptionGroup`: reusable option-group with selected state handling.
- `DangerActionButton`: standardized destructive button.
- `ToolbarActionButton`: standardized toolbar action button.

## Layering (Z-Index)
- Edge labels should stay above selected nodes.
- Managed by `--ui-z-edge-label` and `.react-flow__edgelabel-renderer`.
- Avoid arbitrary large numbers unless adding a new layer token.
- Prefer `ui-layer-*` classes over hardcoded `z-*` utilities.

## Rules for New UI
- Prefer `ui-*` classes before adding long inline Tailwind combinations.
- If a value repeats 3+ times, promote it to a token or utility class.
- Do not hardcode new hex colors in components; use `UI_COLORS` / CSS tokens first.
- Keep transitions subtle and predictable (`0.1s` to `0.12s` for controls).

## Migration Notes
- New work should prioritize shared components first, then `ui-*` utility classes.
- Keep business logic in container components; keep visual structure inside shared primitives.
- Legacy aliases `floating-card`, `btn-rounded`, `text-brand` have been removed; use `ui-card`, `ui-btn`, `ui-text-brand`.
