# Dungeon 素材切割與命名規則

目前這包素材建議以 `public/assets/character and tileset/Dungeon_Tileset.png` 作為主要 16×16 tileset；不要把 `*_at.png` 的展示圖當成地圖 tileset。

## Tilemap

在 Aseprite、Photopea 或其他像素編輯器中：

1. 開啟 `Dungeon_Tileset.png`，確認網格寬高都是 16 px，關閉平滑縮放。
2. 由左上角開始，以 `tile_00_00`、`tile_01_00`、`tile_02_00` 的格式命名；第一個數字是欄、第二個是列，從 00 開始。
3. 建議將可通行地板標記為 `floor_stone`，牆體標記為 `wall_stone`，出口標記為 `exit_portal`；名稱是給人看的，Tilemap 實際使用的是 index。
4. 若要交給 Tiled 使用，tileset image 設為 16×16、margin 0、spacing 0，並在 Tile Properties 加上 `collides: true` 給牆體。

## 角色與動畫

角色圖以 16×16 frame 切割，命名採 `hero_idle_down_00`、`hero_walk_left_01`、`skeleton_attack_right_02`。檔名中的方向固定使用 `up/down/left/right`，動畫序號固定兩位數。

## 多人模式預留

遊戲邏輯中的玩家狀態已集中在 `playerState`，房間碼已從 MainMenu 傳入 Game。真正接 WebSocket 時，伺服器應只接收輸入意圖（方向、攻擊、時間戳），由房主/伺服器決定地圖 seed、敵人、傷害、掉落與樓層，再廣播 snapshot；不要讓客戶端自行決定敵人死亡或出口開啟。
