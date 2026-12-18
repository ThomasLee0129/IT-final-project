# Crypt of the Lost 失落墓穴
是一款ROGUELIKE類型的地下城遊戲，可透過單人或是多人連線，將每一層的怪物全數擊殺，即可前往更困難的下一城。

## Requirements

[Node.js](https://nodejs.org) is required to install dependencies and run scripts via `npm`.

## Available Commands

| Command | Description |
|---------|-------------|
| `npm install` | Install project dependencies |
| `npm run dev` | Launch a development web server |
| `npm run build` | Create a production build in the `dist` folder |
| `npm run dev-nolog` | Launch a development web server without sending anonymous data (see "About log.js" below) |
| `npm run build-nolog` | Create a production build in the `dist` folder without sending anonymous data (see "About log.js" below) |


## Writing Code

After cloning the repo, run `npm install` from your project directory. Then, you can start the local development server by running `npm run dev`.

The local development server runs on `http://localhost:8080` by default. Please see the Vite documentation if you wish to change this, or add SSL support.

Once the server is running you can edit any of the files in the `src` folder. Vite will automatically recompile your code and then reload the browser.

## 啟動開發伺服器

這是 Vite + Phaser 專案，請在專案根目錄執行：

```bash
npm install
npm run dev-nolog
```

然後開啟終端機顯示的網址，通常是 `http://localhost:8080/`。

不要使用 VS Code 的 Live Server（`127.0.0.1:5500`）開啟 `index.html`。Live Server 不會處理 Vite 的 `public/assets` 路徑與 Phaser 的模組建置，因此會出現 `style.css` MIME type、404 或素材載入錯誤。

正式建置：

```bash
npm run build-nolog
```

開啟ws伺服器，提供多人連線
```bash
npm run server
```

開啟網頁伺服器，提供遊戲網站
```bash
npm run dev-nolog
```

以上兩個伺服器請分別開兩個終端機執行

## 遊戲程式架構

`src/game` 依照遊戲職責拆分，學習時可以從 `scenes/Game.js` 開始看，再往下追蹤它呼叫的模組：

```text
src/game/
├─ config/
│  ├─ assetPaths.js          # 所有素材路徑與 Loader
│  └─ gameConstants.js       # 地圖、速度、攻擊與狀態常數
├─ entities/
│  ├─ Player.js              # 玩家移動、翻面、攻擊與升級
│  └─ Enemy.js               # 敵人 AI、狀態機與碰撞箱
├─ input/PlayerInput.js      # 鍵盤與手機按鍵統一成 command
├─ systems/
│  ├─ AnimationFactory.js    # 依 JSON 建立 Phaser 動畫
│  └─ DungeonMapBuilder.js   # 依 Dungeon_Tileset.json 產生 Tilemap
├─ ui/GameHud.js             # 血量、等級、房號與提示文字
└─ scenes/Game.js            # 場景初始化與系統串接
```

`Dungeon_Tileset.json` 的牆壁 `type` 用來選擇上、下、左、右及四角牆。敵人動畫 JSON 只有動畫 frame/duration，沒有 `objectgroup` 或碰撞箱，所以 `Enemy.js` 會明確設定 20×24 的身體碰撞箱，再由 `Game.js` 把敵人 Group 與 Tilemap wall layer 建立 collider。


## 使用遊戲素材：
1. https://pixel-poem.itch.io/dungeon-assetpuck