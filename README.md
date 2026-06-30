# 故事板 StoryBoard

融合自由故事板（白板）與結構化情節編輯器的創作者劇本工坊。支援經典編劇模板、角色與世界觀資料庫，以及白板與編輯器的雙向卡片同步。

**線上版：** https://moi5712.github.io/storyboard/

## 功能

- **故事白板** — 以卡片與連線自由排列場景、節點與關係
- **情節編輯器** — 依三幕式、英雄旅程、Save the Cat 等模板結構化撰寫
- **角色管理** — 角色檔案、頭像、關係與 @ 提及連動
- **世界觀建構** — 分類管理設定用語，可在劇本中引用
- **多媒體匯出** — 依專案類型匯出 Fountain、舞台劇、遊戲對話等格式
- **本機儲存** — 資料保存在瀏覽器，支援 JSON 匯出／匯入備份

## 本機開發

**需求：** Node.js 20+

```bash
npm install
npm run dev
```

開啟 http://localhost:3000 即可使用。

其他指令：

```bash
npm run build    # 建置正式版
npm run preview  # 預覽建置結果
npm run lint     # TypeScript 型別檢查
```

## 部署

本專案使用 GitHub Actions 自動部署至 GitHub Pages。push 到 `main` 分支後會自動建置並發布。

正式環境網址路徑為 `/storyboard/`，相關設定見 `vite.config.ts` 與 `.github/workflows/deploy.yml`。

## 技術棧

- React 19 + TypeScript
- Vite 6
- Tailwind CSS 4
- React Router（HashRouter，適用靜態託管）
- IndexedDB / localStorage（本機資料持久化）

## 資料說明

所有專案資料儲存在使用者瀏覽器本機，不會上傳至伺服器。清除瀏覽器資料或換裝置後內容不會保留，請定期使用匯出功能備份。
