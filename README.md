# Crypt of the Lost 失落墓穴

一款使用 **Phaser 4 + Vite + WebSocket** 開發的 Roguelike 風格地下城動作遊戲。支援**單人冒險**與**最多 4 人即時連線合作**，玩家需擊殺每一層的所有怪物（含 Boss），開啟出口前往更困難的下一層。

---

## 主要特色

- **單人／多人連線模式**：內建 WebSocket 房間系統，支援建立房間（4 碼房號）、加入房間、角色職業切換與準備狀態同步。
- **程序化地下城地圖**：依隨機種子（`runSeed` / `floorSeed`）自動產生房間與走廊，多人模式下所有玩家看到相同的地圖與怪物配置。
- **三種可選職業**：法師、弓箭手、劍士，各自具備不同的攻擊方式與數值特性。
- **敵人與 Boss 戰鬥**：包含 `skeleton1`、`skeleton2`、`vampire` 與每層固定一隻 Boss，隨樓層提升數量與血量，由房主統一計算怪物 AI、傷害與掉落，同步給所有隊友。
- **跨裝置操作**：同時支援電腦鍵盤滑鼠與手機觸控操作。
- **可自訂音效系統**：內建 Web Audio 即時合成音效（無需音檔即可播放），也可替換成自訂音檔（`.mp3` / `.ogg` / `.wav`），並可在暫停選單開關音效與調整音量。
- **高度可擴充架構**：地圖生態、敵人生物、職業數值與音效皆抽離成獨立設定檔。

---

## 可選職業

| 職業 | 內部 ID | 攻擊方式 | 基礎生命 | 基礎攻擊 | 說明 |
|------|---------|----------|----------|----------|------|
| 法師 | `priest1` | 圓形魔法球（`orb`） | 82 | 15 | 遠程法球，冷卻 1700ms |
| 弓箭手 | `priest2` | 蓄力箭矢（`arrow`） | 90 | 8 | 長按蓄力 1000ms 後發射 |
| 劍士 | `priest3` | 近戰刀光（`sword`） | 125 | 10 | 近身揮砍，冷卻 1300ms |

> 數值定義於 `src/game/config/characterStats.js`，可直接調整平衡。

---

## 操作方式

| 動作 | 說明 |
|------|------|
| 移動 | `W / A / S / D` 或方向鍵 |
| 攻擊 | `SPACE` 或滑鼠左鍵（弓箭手需長按蓄力後放開） |
| 暫停／音效設定 | `ESC`（可切換音效開關與音量、返回首頁） |
| 瞬移／手機操作 | 依畫面虛擬按鈕與觸控方向操作（詳見 `src/game/input/PlayerInput.js`） |

---

## 技術架構

- **前端遊戲引擎**：Phaser 4（`^4.0.0`）
- **建置工具**：Vite 6（`^6.3.1`）
- **多人連線後端**：Node.js + `ws`（`^8.18.0`）
- **部署支援**：
  - **Render（後端 WebSocket）+ GitHub Pages（前端靜態網站）**（含 `render.yaml` 與 GitHub Actions）
  - **QNAP NAS / Docker**（單一埠整合模式，含 `Dockerfile` 與 `docker-compose.yml`）

---

## 環境需求與指令

請先安裝 [Node.js](https://nodejs.org)（建議 Node 20 以上）。

| 指令 | 說明 |
|------|------|
| `npm install` | 安裝專案相依套件 |
| `npm run dev-nolog` | 啟動 Vite 開發伺服器（預設 `http://localhost:8080`，自動代理 `/ws` 至 `8081`） |
| `npm run server` | 啟動 WebSocket 多人房間伺服器（預設埠號 `8081`） |
| `npm run build-nolog` | 建置正式版靜態檔案至 `dist/` |
| `npm start` | 以正式模式啟動 `server/roomServer.js`（預設同時提供 `dist/` 與 `/ws`） |
| `npm run dev` / `npm run build` | 同上，但會執行模板內建的 `log.js` |

---

## 本機開發啟動方式

> **注意**：請勿使用 VS Code 的 Live Server（`127.0.0.1:5500`）直接開啟 `index.html`，它不會處理 Vite 模組與 `public/assets` 路徑，會造成 CSS/素材載入錯誤。

### 單人測試
```bash
npm install
npm run dev-nolog
```
開啟終端機顯示的網址（通常為 `http://localhost:8080/`）。

### 多人連線測試（需開兩個終端機）

**終端機 1（WebSocket 伺服器）：**
```bash
npm run server
```

**終端機 2（網頁開發伺服器）：**
```bash
npm run dev-nolog
```

Vite 開發伺服器已設定將 `/ws` 代理轉發到 `http://127.0.0.1:8081`，因此本機與區網裝置皆可直接透過 `http://你的IP:8080` 測試多人連線。

### 本機模擬正式環境（單一埠）
```bash
npm run build-nolog
PORT=8888 npm start
```
開啟 `http://localhost:8888/` 即可同時使用網頁與 WebSocket，健康檢查端點為 `/health`。

---

## 專案目錄結構

```text
IT_final_project/
├─ .github/workflows/
│  └─ deploy-pages.yml         # GitHub Pages 自動部署工作流程
├─ docs/                       # 部署與擴充教學文件
├─ public/assets/              # 遊戲圖片、Tilemap JSON 與自訂音效資源
├─ server/
│  └─ roomServer.js            # WebSocket 房間伺服器（含 /health、心跳、可選靜態檔案服務）
├─ src/
│  ├─ main.js                  # 首頁、大廳與 Phaser 遊戲啟動入口
│  ├─ network/RoomClient.js    # 前端 WebSocket 房間連線封裝
│  ├─ ui/LobbyView.js          # 多人準備房間 DOM 介面
│  └─ game/
│     ├─ config/
│     │  ├─ assetPaths.js          # 所有素材路徑與 Loader
│     │  ├─ characterStats.js      # 職業與敵人基礎數值
│     │  ├─ contentDefinitions.js  # 自訂地圖生態與敵方生物設定
│     │  ├─ gameConstants.js       # 地圖、速度、顯示、多人與 WS 網址設定
│     │  └─ soundDefinitions.js    # 所有音效與合成／音檔設定
│     ├─ entities/
│     │  ├─ Player.js              # 玩家移動、攻擊、瞬移與升級
│     │  └─ Enemy.js               # 敵人 AI、狀態機、碰撞箱與網路狀態同步
│     ├─ input/PlayerInput.js      # 鍵盤、滑鼠與手機觸控統一成 command
│     ├─ scenes/
│     │  ├─ Boot.js / Preloader.js # 啟動與預載場景
│     │  ├─ MainMenu.js            # 主選單
│     │  ├─ Game.js                # 遊戲主場景與多人狀態同步
│     │  ├─ PauseOverlay.js        # 暫停與音效設定介面
│     │  └─ GameOver.js            # 結束畫面
│     ├─ systems/
│     │  ├─ AnimationFactory.js    # 依 JSON 建立 Phaser 動畫
│     │  ├─ DungeonMapBuilder.js   # 依 Dungeon_Tileset.json 產生 Tilemap
│     │  ├─ SeededRandom.js        # 隨機種子生成器
│     │  └─ SoundSystem.js         # 音檔／Web Audio 雙模式音效系統
│     └─ ui/GameHud.js             # 血量、攻擊、等級、經驗值、隊友狀態與箭頭
├─ vite/
│  ├─ config.dev.mjs           # 開發環境設定（含 /ws Proxy）
│  └─ config.prod.mjs          # 正式建置設定（base: './' 相容 GitHub Pages）
├─ Dockerfile / docker-compose.yml # Docker / QNAP Container Station 部署設定
├─ render.yaml                 # Render Blueprint 後端部署設定
└─ .env.example                # 環境變數範例（VITE_WS_URL）
```

> `Dungeon_Tileset.json` 的牆壁 `type` 用來選擇上、下、左、右及四角牆。敵人動畫 JSON 只有動畫 frame/duration，沒有碰撞箱，因此 `Enemy.js` 會明確設定身體碰撞箱，再由 `Game.js` 與 Tilemap 牆壁層建立 collider。

---

## 部署與擴充文件

所有進階說明皆放在 `docs/` 目錄中：

- **部署教學**
  - [Render + GitHub Pages 部署教學](docs/RENDER_AND_GITHUB_PAGES_DEPLOY.md)（目前推薦：後端免費託管於 Render，前端發布於 GitHub Pages）
  - [QNAP NAS 部署教學](docs/QNAP_NAS_DEPLOY.md)（支援 Container Station Docker Compose 與純 Node.js）
- **內容擴充**
  - [自訂音效擴充教學](docs/自訂音效擴充.md)
  - [自訂地圖生態擴充](docs/自訂地圖生態擴充.md)
  - [自訂敵方生物擴充](docs/自訂敵方生物擴充.md)
  - [素材管線說明（ASSET_PIPELINE）](docs/ASSET_PIPELINE.md)

### 環境變數一覽

| 變數 | 用途 | 預設值／範例 |
|------|------|--------------|
| `PORT` | 後端 HTTP / WebSocket 監聽埠 | `8081`（Docker 內 `8080`） |
| `HOST` | 後端監聽位址 | `0.0.0.0` |
| `WS_PATH` | WebSocket 路徑 | `/ws` |
| `SERVE_STATIC` | 是否同時提供 `dist/` 靜態網頁 | `true`（Render 設為 `false`） |
| `VITE_WS_URL` | **建置時**前端 WebSocket 連線網址 | 留空時自動依目前網址推導 `ws(s)://<host>/ws`；GitHub Pages 需設為 `wss://<你的服務>.onrender.com/ws` |

---

## 使用遊戲素材

1. [Dungeon Asset Pack（Pixel Poem）](https://pixel-poem.itch.io/dungeon-assetpuck)

## License

本專案以 [MIT License](LICENSE) 授權釋出。
