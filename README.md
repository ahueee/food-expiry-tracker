# 食材效期

拍一下食品包裝，自動讀出品名和到期日。蔬果、肉品這類沒印日期的生鮮，會依品項推估可以放幾天。

網頁版：https://ahueee.github.io/food-expiry-tracker/

## 功能

| | |
|---|---|
| 拍照登記 | 拍一張，AI 同時讀品名和日期；日期沒拍到，會請你再拍一張日期那一面 |
| 支援的日期 | 西元、民國年、兩碼年份、日本格式、製造日＋保存期限（由程式換算） |
| 生鮮推估 | 70 種常見蔬果、肉品、海鮮、豆腐、雞蛋；依冷藏、常溫、冷凍給天數，熟了或切開會縮短 |
| 快到期 | 首頁最上面列出 3 天內到期的食材 |
| 加到行事曆 | 點進食材 →「加到行事曆」，存成到期日的全天活動，3 天前 17:00 和當天 9:00 由 iPhone 行事曆提醒 |
| 吃完／丟掉 | 清單右邊打勾＝吃完（可復原）；點進去可改日期，或標記丟掉 |
| 分區 | 冷藏、冷凍、常溫 |

## 裝到 iPhone

1. 用 **Safari** 打開 https://ahueee.github.io/food-expiry-tracker/
2. 點下方分享按鈕 →「加入主畫面」。
3. 從主畫面打開，右上角「設定」貼上 Claude API 金鑰（[console.anthropic.com](https://console.anthropic.com) 申請，需儲值）。

資料和金鑰只存在這支手機的 Safari 裡。在 Safari 設定清除網站資料，清單會一起不見。

改了程式，推到 GitHub 的 `master` 會自動重新發布（`.github/workflows/pages.yml`）。

## 費用

每次辨識約 NT$0.5–1（Claude Opus 5.5）。實際數字以 `npm run eval` 量到的為準。

## 驗證辨識準確度

1. 把食品照片放進 `eval/photos/`。
2. 在 `eval/labels.csv` 每行寫：`檔名,品名,正確到期日`（例如 `milk.jpg,鮮乳,2026-12-20`；照片上沒日期就留空；同一商品兩張照片用 `+` 連起來）。
3. 執行：
   ```bash
   npm run eval
   ```
   會算出日期完全正確率、讀錯率、只拍一張就完成的比例、平均秒數與每件費用。

## 開發

Vite + React + shadcn/ui，資料存在瀏覽器的 localStorage。

```bash
npm install
```

```bash
npm run dev
```

```bash
npm run build && npm run lint && npm test
```

- `src/pages/`：畫面（清單、拍照、新增、編輯、設定）
- `src/components/ui/`：shadcn/ui 元件（用 `npx shadcn@latest add` 加）
- `src/lib/dates.ts`：日期解析、民國年、製造日換算
- `src/lib/recognize.ts`：送照片給 Claude、把結果轉成到期日
- `src/lib/produce.ts`：生鮮保存天數表
- `src/lib/calendar.ts`：加到行事曆（.ics）
- `src/hooks/use-camera.ts`：後鏡頭即時畫面
- `docs/product-concept.md`：產品構想
