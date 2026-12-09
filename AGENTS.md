食材效期：手機網頁 App（加到 iPhone 主畫面使用），部署在 GitHub Pages。

## 技術

- Vite + React 19 + TypeScript，路由用 `react-router`（`BrowserRouter`，basename 為 `/food-expiry-tracker/`）。
- UI 一律用 shadcn/ui（radix-nova、Lucide 圖示、Tailwind v4）。元件放 `src/components/ui/`，用 `npx shadcn@latest add <component>` 加，不要自己刻已經有的元件。
- 資料存在 `localStorage`（`src/lib/storage.ts`），沒有後端。
- 拍照辨識直接從瀏覽器呼叫 Claude API（`src/lib/recognize.ts`），金鑰由使用者在設定頁輸入。

## 指令

```bash
npm run dev        # 開發伺服器
npm run build      # 型別檢查 + 打包
npm test           # 單元測試（node:test）
npm run lint       # oxlint
```

完成前要跑 `npm run build`、`npm run lint`、`npm test`。
