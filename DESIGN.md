# 設計規範（故事板）

風格目標：簡單易懂、低裝飾。不使用多餘的陰影、動畫、邊線與圓角。

## 色彩

唯一色彩來源：`src/index.css` 的 `@theme` token 與 `src/design/colors.ts`。元件中**不可**出現裸 hex 或 Tailwind 原生色（如 `text-red-500`、`bg-slate-100`）。

- 結構 / 文字 / 邊框：灰階 token（`app`、`surface`、`surface-muted`、`surface-inset`、`border`、`border-strong`、`foreground`、`foreground-secondary`、`muted`）。
- 語意色（僅三色用於 UI）：`accent`（主要動作 / 選取）、`success`、`danger`。
- 資料驅動色（卡片色票、角色頭像）：限定 `colors.ts` 的色票，以 inline `style={{ backgroundColor }}` 套用。

## 組件庫

優先使用 `src/components/ui` 的元件，不要手刻同等樣式：

- 按鈕：`Button`（`primary` / `secondary` / `ghost` / `danger`，`sm` / `md` / `lg`）、`IconButton`。
- 容器：`Card`（`as` 可指定語意標籤；有 `onClick` 時自動具備 button 語意與鍵盤操作）、`Panel`、`Sidebar`（`<aside>`）、`Divider`、`EmptyState`。
- 表單：`Input`、`Textarea`、`AutoResizeTextarea`、`Select`、`Label`、`LabelSm`、`ColorSwatchPicker`、`RangeSlider`。
- 導覽 / 切換：`NavTabs`、`ToggleGroup`、`SegmentedControl`、`Badge`、`Tag`、`FilterPill`。
- 模態：`ModalOverlay`（傳 `onClose` 啟用 Esc / 點擊遮罩關閉）、`ModalContent` / `ModalBox`（`role="dialog"`）、`ModalHeader`（`<header>`）、`ModalFooter`（`<footer>`）。

## 語意化 HTML / 無障礙

- 互動元素一律用真正的 `<button>` / `<a>`，避免 `<div onClick>`。
- 版面使用語意標籤：`<header>`、`<nav>`、`<section>`、`<aside>`、`<footer>`。注意 `Workspace` 已提供 `<main>`，分頁內容使用 `<section>` 而非再嵌套 `<main>`。
- 圖示按鈕必須有 `aria-label`；切換項目用 `aria-pressed`，導覽當前項目用 `aria-current`。
- 表單 `Label` 以 `htmlFor` 對應 `Input` 的 `id`；無可見 label 時補 `aria-label`。
- 標題階層不可跳階（h2 → h3 → h4）。

## 低裝飾原則

- 陰影僅用 token：`shadow-card`（卡片）、`shadow-elevated`（浮層 / 下拉）、`shadow-modal`（模態）。不使用 `shadow-lg/xl/2xl`、`shadow-inner` 或裸 `shadow`。
- 動畫僅用 `transition-colors`，不使用 `transition-all` 或 `animate-*`。
- 不使用 `backdrop-blur`、hover 才顯示的操作列（`opacity-0 group-hover`）等多餘效果。
- 圓角維持一致：卡片 `rounded-2xl`、muted / inset `rounded-xl`、空狀態 `rounded-3xl`，小型元件可用較小圓角。
