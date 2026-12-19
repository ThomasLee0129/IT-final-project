# Render（後端 WebSocket）+ GitHub Pages（前端網站）部署教學

```text
玩家瀏覽器
  ├── HTTPS 靜態網站 → https://thomaslee0129.github.io/IT-final-project/ (GitHub Pages)
  └── WSS 多人連線   → wss://你的服務名稱.onrender.com/ws               (Render)
```

> 先把後端部署到 **Render** 取得 `onrender.com` 網址，再把這個網址設到 **GitHub Pages** 的變數中，最後部署前端。

---

## 第一步：將程式碼推送到 GitHub `main` 分支

確認以下檔案都有一起 commit 並 push 到 GitHub（目前你所在的分支是 `feature/ThomasLee0129_new`，記得合併進 `main` 或直接在 Render / GitHub 選擇你的分支）：
- `server/roomServer.js`
- `src/game/config/gameConstants.js`
- `render.yaml`
- `.github/workflows/deploy-pages.yml`

---

## 第二步：在 Render 部署 WebSocket 後端

### 方法 A：使用 Blueprint（最簡單，推薦）
1. 登入 [Render](https://render.com/)。
2. 點右上角 **New + → Blueprint**。
3. 選擇你的 GitHub 儲存庫 `ThomasLee0129/IT-final-project`。
4. Render 會自動讀取專案根目錄的 `render.yaml`（地區選 `singapore`，對台灣延遲較低）。
5. 按 **Apply** 建立並等待建置完成。

### 方法 B：手動建立 Web Service
1. 點 **New + → Web Service**，選擇你的儲存庫。
2. 填入以下設定：
   - **Runtime**：`Node`
   - **Build Command**：`npm ci --omit=dev`
   - **Start Command**：`node server/roomServer.js`
   - **Health Check Path**：`/health`
   - **Instance Type**：`Free`
3. 在 **Environment Variables** 新增：
   | Key | Value |
   |-----|-------|
   | `NODE_ENV` | `production` |
   | `HOST` | `0.0.0.0` |
   | `WS_PATH` | `/ws` |
   | `SERVE_STATIC` | `false` |

### 確認後端啟動成功
部署完成後，Render 會給你一個網址，例如：
```text
https://crypt-of-the-lost-ws.onrender.com
```
打開 `https://你的服務名稱.onrender.com/health`，看到：
```json
{"status":"ok","rooms":0,"clients":0,"uptime":...}
```
就代表後端已經成功上線。

你的 WebSocket 連線網址會是（把 `https://` 換成 `wss://`，加上 `/ws`）：
```text
wss://你的服務名稱.onrender.com/ws
```

---

## 第三步：設定 GitHub Pages 與 `VITE_WS_URL`

1. 到 GitHub 專案頁面：`https://github.com/ThomasLee0129/IT-final-project`
2. **開啟 GitHub Pages**：
   - 前往 **Settings → Pages**
   - **Build and deployment → Source** 選擇 **GitHub Actions**
3. **設定後端 WebSocket 網址**：
   - 前往 **Settings → Secrets and variables → Actions**
   - 切到 **Variables** 分頁（不是 Secrets）
   - 點 **New repository variable**：
     - **Name**：`VITE_WS_URL`
     - **Value**：`wss://你的服務名稱.onrender.com/ws`
   - 按 **Add variable**
4. **觸發部署**：
   - 前往 **Actions → Deploy to GitHub Pages → Run workflow**（選擇 `main` 分支）
   - 或直接 push 新的 commit 到 `main` 分支，就會自動建置並發布。
5. 部署完成後，遊戲網址會是：
   ```text
   https://thomaslee0129.github.io/IT-final-project/
   ```

---

## Render 免費方案注意事項

- **休眠機制（Cold Start）**：Render 免費方案在 15 分鐘無人連線時會自動休眠，下一位玩家第一次開啟時約需等待 **30～60 秒**喚醒。
  - 小技巧：上台 Demo 或開玩前，可以先用瀏覽器打開一次 `https://你的服務名稱.onrender.com/health` 把伺服器喚醒！
- **房間狀態存在記憶體**：伺服器重新部署或休眠喚醒後，進行中的房間會清空（符合目前輕量房間伺服器架構）。
- **務必使用 `wss://`**：GitHub Pages 是 `https://`，瀏覽器會擋掉未加密的 `ws://`。

---

## 本機開發不受影響

本機沒有設定 `VITE_WS_URL` 時，依然會自動走 `/ws`（由 Vite 代理到 `127.0.0.1:8081`）：
```bash
# 終端機 1
npm run server

# 終端機 2
npm run dev-nolog
```
若想在本機測試「前端連到正式 Render 後端」，可以建立 `.env.local` 並寫入 `VITE_WS_URL=wss://你的服務名稱.onrender.com/ws`。
