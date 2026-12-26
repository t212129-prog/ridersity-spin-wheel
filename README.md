# RiderSity 騎域 — 門市幸運轉盤系統

專為 **RiderSity 騎域人身部品／安全帽專賣店** 打造的門市櫃檯平板（Kiosk）幸運轉盤與多檔活動管理系統。

## 核心功能

- **櫃檯平板轉盤頁 (`/`)**：免輸入密碼即開即抽，局部放大轉盤構圖（6 點鐘方向指針）、棘輪音效、爆獎光束彈窗、即時滾動中獎騎士榜，支援 iPad「加入主畫面」全螢幕執行。
- **管理員後台 (`/admin`)**：密碼保護（預設 `6666`，由環境變數 `ADMIN_PASSWORD` 控制），支援建立與切換多檔活動、自訂獎品圖示與配色、伺服器端機率權重計算、庫存上限防超發。
- **Google 雲端試算表即時同步**：抽完即刻於背景推送明細至 Google 試算表，並依活動名稱自動建立對應分頁；另支援站內明細查詢、失敗補傳與匯出 CSV。
- **雲端資料庫架構**：正式環境自動串接 Vercel Marketplace **Neon Serverless Postgres**（首次開啟自動建表與寫入預設活動）；本機未設定 `DATABASE_URL` 時自動使用 `.data/local-store.json` 方便即時測試。

## 本機啟動測試

```bash
npm install
npm run dev
```

- 櫃檯遊戲頁：`http://localhost:3000`
- 管理後台頁：`http://localhost:3000/admin`（預設密碼：`6666`）

## 部署至 GitHub 與 Vercel 步驟

1. 將本資料夾推送至你的 GitHub 儲存庫。
2. 於 Vercel 點選 **Add New... → Project** 匯入該 GitHub 儲存庫。
3. 在 **Environment Variables** 新增：
   - `ADMIN_PASSWORD` = `6666`（可自行改為正式管理密碼）
   - `ADMIN_SESSION_SECRET` = 任意一串隨機英數金鑰
4. 部署完成後，於 Vercel 專案上方點選 **Storage → Create Database → Neon (Serverless Postgres)**，選擇免費方案並連結至此專案（系統會自動注入 `DATABASE_URL`）。
5. 回到 **Deployments** 將最新一筆部署點選 **Redeploy**，即可正式上線使用！
