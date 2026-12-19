# QNAP NAS 部署教學（遊戲網頁 + WebSocket 多人連線）

本專案已調整為**單一埠整合架構**：由 Node.js（`server/roomServer.js`）同時提供建置好的遊戲網頁（`dist/`）與 WebSocket 多人連線端點（`/ws`）。

```text
玩家瀏覽器
  ├── http(s)://你的網址/       → Node.js 靜態檔案服務 (dist/)
  ├── http(s)://你的網址/health → 健康檢查 JSON
  └── ws(s)://你的網址/ws       → WebSocket 多人房間伺服器 (roomServer.js)
```

## 這樣改有什麼好處？
1. **只需開一個 Port**：不用同時轉發網頁埠與 WebSocket 埠。
2. **自動切換 `ws://` 與 `wss://`**：前端會依目前網址自動決定連線位置，不再寫死 `127.0.0.1:8081`。
   - 內網 HTTP：`http://192.168.1.50:8888` → 自動連 `ws://192.168.1.50:8888/ws`
   - 外網 HTTPS：`https://game.myqnapcloud.com` → 自動連 `wss://game.myqnapcloud.com/ws`
3. **自帶斷線清理（心跳機制）**：每 30 秒 ping/pong 一次，手機休眠或斷線的玩家會自動移出房間。
4. **開發模式相容**：本機開發時 Vite 已設定代理 `/ws` 到 `ws://127.0.0.1:8081`。

---

## 方式一：使用 QNAP Container Station（推薦）

### 步驟 1：將專案上傳到 NAS
把整個專案資料夾上傳到 NAS 的共用資料夾，例如：
```text
/share/Container/crypt-of-the-lost/
```
（不用上傳 `node_modules/` 和 `dist/`，Docker 建置時會自動產生。）

### 步驟 2：透過 SSH 建立並啟動容器（最簡單、支援 `build`）
1. 在 QNAP **控制台 → 網路與檔案服務 → Telnet / SSH** 暫時開啟 SSH。
2. 在電腦終端機連線至 NAS：
   ```bash
   ssh admin@你的NAS區網IP
   ```
3. 切換到專案目錄並啟動：
   ```bash
   cd /share/Container/crypt-of-the-lost
   docker compose up -d --build
   ```
   > 若 NAS 上的指令是舊版，請改用 `docker-compose up -d --build`。

### 步驟 3：驗證是否啟動成功
打開瀏覽器前往：
- 遊戲首頁：`http://你的NAS區網IP:8888`
- 健康檢查：`http://你的NAS區網IP:8888/health`（看到 `{"status":"ok",...}` 即成功）

也可以在 **Container Station → 容器** 中看到 `crypt-of-the-lost` 處於執行中狀態。

### 常見管理指令
```bash
# 查看即時 log（含啟動網址與錯誤訊息）
docker compose logs -f

# 更新程式碼後重新建置並重啟
docker compose up -d --build

# 停止並移除容器
docker compose down
```

---

## 方式二：不使用 Docker，直接在 QNAP 上用 Node.js 執行

如果你的 NAS 型號不支援 Container Station，或想直接用 Node.js 跑：

1. 先在自己電腦或 NAS 上建置前端：
   ```bash
   npm install
   npm run build-nolog
   ```
2. 透過 SSH 在 NAS 專案目錄啟動（指定 Port 避開 QTS 的 8080）：
   ```bash
   PORT=8888 npm start
   ```
3. 若希望關閉 SSH 後持續在背景運行，建議安裝 `pm2`：
   ```bash
   npm install -g pm2
   PORT=8888 pm2 start server/roomServer.js --name crypt-game
   pm2 save
   ```

---

## 讓外網朋友也能一起連線

### 選項 A：區網（同一 Wi-Fi）
直接分享 `http://你的NAS區網IP:8888` 給朋友即可。

### 選項 B：外網 Port Forwarding（HTTP + WS）
1. 在家中路由器設定**虛擬伺服器 / 埠轉發**：
   - 外部 Port：`8888` → 內部 IP：`你的NAS區網IP`、內部 Port：`8888`（協定：TCP）
2. 確認 QNAP **QuFirewall**（若有啟用）允許 TCP `8888`。
3. 分享 `http://你的DDNS或公網IP:8888`。

### 選項 C：使用 QNAP 反向代理 + HTTPS（推薦用於正式對外）
若想使用 `https://`（例如搭配 myQNAPcloud 的 SSL 憑證）：
1. 前往 **控制台 → 網路與檔案服務 → 網路存取 → 反向代理**，新增規則：
   - 來源：HTTPS、主機名稱（例如 `game.你的網域`）、Port `443`（或自訂）
   - 目的地：HTTP、主機名稱 `127.0.0.1`、Port `8888`
   - **重要**：務必支援 **WebSocket**（若 QTS 版本有「自訂標頭 / WebSocket」選項，請啟用，或加入 `Upgrade: $http_upgrade` 與 `Connection: upgrade`）。
2. 完成後玩家只要開 `https://game.你的網域`，前端就會自動改用 `wss://game.你的網域/ws`。

---

## 本機開發方式（未變動）

開兩個終端機分別執行：
```bash
# 終端機 1：啟動 WebSocket 伺服器（預設 8081）
npm run server

# 終端機 2：啟動 Vite 開發伺服器（預設 8080，自動代理 /ws 到 8081）
npm run dev-nolog
```
也可以直接先 `npm run build-nolog` 再執行 `PORT=8888 npm start`，在本機用單一埠完整模擬 NAS 正式環境。

---

## 環境變數一覽

| 變數 | 預設值 | 說明 |
|------|--------|------|
| `PORT` | `8081`（Docker 中設為 `8080`） | HTTP 與 WebSocket 共用的監聽埠 |
| `HOST` | `0.0.0.0` | 監聽位址，`0.0.0.0` 才允許區網與 Docker 連線 |
| `WS_PATH` | `/ws` | WebSocket 端點路徑 |
| `SERVE_STATIC` | `true` | 是否由 Node.js 同時提供 `dist/` 靜態網頁 |
| `VITE_WS_URL` | （未設定） | **建置時**前端環境變數；若將 WebSocket 拆到別台伺服器或別的埠才需要設定 |
