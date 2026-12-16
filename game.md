以下整理可直接用於遊戲介紹、期末報告或簡報。
一、遊戲整體架構
本專案使用 Phaser 4、JavaScript 與 Vite 開發，採用「場景 Scene＋系統 Systems＋角色 Entities＋設定 Config」的模組化架構。
src/
├─ main.js
└─ game/
   ├─ main.js
   ├─ scenes/
   │  ├─ Boot.js
   │  ├─ Preloader.js
   │  ├─ MainMenu.js
   │  ├─ Game.js
   │  └─ GameOver.js
   ├─ config/
   │  ├─ assetPaths.js
   │  ├─ characterStats.js
   │  └─ gameConstants.js
   ├─ entities/
   │  ├─ Player.js
   │  └─ Enemy.js
   ├─ systems/
   │  ├─ DungeonMapBuilder.js
   │  ├─ AnimationFactory.js
   │  └─ SeededRandom.js
   ├─ input/
   │  └─ PlayerInput.js
   └─ ui/
      └─ GameHud.js
主要啟動流程：
index.html
  ↓
src/main.js
  ↓
game/main.js
  ↓
Boot
  ↓
Preloader
  ↓
MainMenu
  ↓
Game
  ↓
GameOver
場景功能
場景	功能
Boot	啟動流程，切換至 Preloader
Preloader	完成載入後進入主選單
MainMenu	單人開始、房間代碼、操作說明
Game	地圖、玩家、敵人、碰撞、戰鬥、HUD
GameOver	玩家死亡後的結算畫面


核心整合場景是 [Game.js](C:/Users/thoma/Desktop/大學資料/資訊概論/IT_final_project_new/IT_final_project/src/game/scenes/Game.js)。
二、遊戲主循環
Game.update() 每一幀負責：
1. 讀取鍵盤或觸控輸入。
2. 更新玩家移動。
3. 判斷玩家是否攻擊。
4. 更新所有敵人的 AI。
5. 更新 HUD。
6. 判斷玩家是否死亡。
7. 判斷是否擊敗所有敵人並抵達出口。
8. 進入下一層地城。
遊戲結束條件：
- 玩家 HP 歸零：進入 Game Over。
- 擊敗所有敵人並抵達出口：進入下一個樓層。
三、地圖生成邏輯
主要程式位於：

[DungeonMapBuilder.js](C:/Users/thoma/Desktop/大學資料/資訊概論/IT_final_project_new/IT_final_project/src/game/systems/DungeonMapBuilder.js)
地圖尺寸
地圖基本尺寸為：
寬度：65 格
高度：60 格
每格：16×16 像素
顯示縮放：WORLD_SCALE = 2
依據關卡層數增加：
width  = 65 + (floor - 1) × 6
height = 60 + (floor - 1) × 5
最大尺寸：
107×95
相關參數集中在：

[gameConstants.js](C:/Users/thoma/Desktop/大學資料/資訊概論/IT_final_project_new/IT_final_project/src/game/config/gameConstants.js)

可調整：
- 每層增加的寬度
- 每層增加的高度
- 最大地圖尺寸
- 房間縮放範圍
- 走廊寬度
隨機種子系統
[SeededRandom.js](C:/Users/thoma/Desktop/大學資料/資訊概論/IT_final_project_new/IT_final_project/src/game/systems/SeededRandom.js) 提供可重現的隨機數。

流程如下：
新遊戲
  ↓
建立 runSeed
  ↓
依 floor 派生 mapSeed
  ↓
生成地圖與怪物
同一組：
runSeed + floor
會生成相同地圖。

不同新遊戲會取得不同的 runSeed，因此每次開始遊戲都會有不同地圖。

這個設計也適合多人連線：
- 由房間主機產生 runSeed
- 傳給其他玩家
- 所有玩家使用同一個 seed 生成相同地圖
目前多人模式仍是房間流程展示，尚未接上 WebSocket。
四、房間與通道生成
地圖目前包含約 10 個主要房間，房間類型包括：
- 矩形房間
- 兩個矩形組成的 L 型房間
- 底部大型橫向矩形房間
L 型房間的資料會先從：
[x, y, width, height]
轉換成：
{ x, y, width, height }
避免房間尺寸變成 NaN。
房間驗證
生成房間後會檢查：
- 不得超出地圖邊界
- 不得互相重疊
- 不得斜角相碰
- 不得共用牆壁
- 必須保留地城外部 ID 78
- 最外圈必須是 ID 78
通道生成
通道不是使用房間中心，而是使用房間邊界上的門口。

每條通道：
- 寬度固定為 3 格
- 只能是水平或垂直直線
- 不使用 L 型折線
- 不穿過第三間房間
- 兩個門口必須位於同一條水平線或垂直線
這可以避免產生：
- 垂直柱狀牆壁
- side=5
- 房間門口假牆
- 房間互相穿透
五、地板與牆壁生成
地圖的順序是：
建立房間
  ↓
建立通道
  ↓
合併 walkable grid
  ↓
判斷邊緣地板
  ↓
判斷牆壁圖塊
  ↓
建立 Phaser Tilemap
  ↓
設定碰撞
地板
中央區域使用普通 floor。

貼著牆的區域使用八種特殊地板：
- top_left_corner_floor
- top_floor
- top_right_corner_floor
- left_floor
- right_floor
- bottom_left_corner_floor
- bottom_floor
- bottom_right_corner_floor
地板類型只根據四個正方向判斷，對角線不會單獨觸發角落地板。
牆壁
牆壁依據 Dungeon_Tileset.json 的 type 欄位選擇。

支援：
- 上牆
- 下牆
- 左牆
- 右牆
- 四種一般角牆
- 四種外角接頭牆
特殊規則：
side = 4、6、12
會直接使用 tileset ID 1，讓橫向牆面保持連續磚面。

產生的牆壁會加入：
layer.setCollision(wallIds.all)
因此玩家與敵人都會受到牆壁碰撞限制。
六、玩家系統
主要程式：
- [Player.js](C:/Users/thoma/Desktop/大學資料/資訊概論/IT_final_project_new/IT_final_project/src/game/entities/Player.js)
- [PlayerInput.js](C:/Users/thoma/Desktop/大學資料/資訊概論/IT_final_project_new/IT_final_project/src/game/input/PlayerInput.js)
玩家使用 Phaser Arcade Physics。

目前玩家屬性包括：
- HP
- 最大 HP
- 攻擊力
- 攻擊速度
- 移動速度
- 等級
- 經驗值
玩家可以使用：
- WASD
- 方向鍵
- SPACE
- 螢幕觸控按鈕
升級後會：
- 增加最大生命值
- 回復生命
- 增加攻擊力
- 增加移動速度
- 降低攻擊間隔
七、怪物系統
主要程式：

[Enemy.js](C:/Users/thoma/Desktop/大學資料/資訊概論/IT_final_project_new/IT_final_project/src/game/entities/Enemy.js)

目前包含三種敵人：
敵人	特性
skeleton1	基本型骷髏
skeleton2	HP 較高、速度較慢
vampire	攻擊力與移動速度較高


數值集中於：

[characterStats.js](C:/Users/thoma/Desktop/大學資料/資訊概論/IT_final_project_new/IT_final_project/src/game/config/characterStats.js)

每種敵人都有：
- 最大生命值
- 攻擊力
- 攻擊速度
- 移動速度
- 顯示縮放
敵人 AI
敵人基本狀態：
idle
  ↓
movement
  ↓
attack
  ↓
take_damage
  ↓
death
行為邏輯：
- 遠離玩家時追蹤玩家
- 進入攻擊範圍後停止移動
- 根據攻擊速度判斷能否再次攻擊
- 受傷後播放受傷動畫
- HP 歸零後播放死亡動畫並移除
怪物生成
怪物位置也使用地圖 seed 生成，因此相同地圖 seed 會得到相同的怪物配置。

怪物數量：
6 + floor
最高限制為 14 隻。

生成時會排除：
- 非可行走格
- 玩家出生點附近
- 出口附近
八、怪物血量條
每隻敵人擁有獨立血量條：
- 綠色：HP 高於 50%
- 黃色：HP 介於 25%～50%
- 紅色：HP 低於 25%
血量條會隨敵人受傷更新，敵人死亡時一併銷毀。
九、戰鬥與掉落
玩家攻擊會建立一個短暫的攻擊判定區域。

攻擊流程：
玩家按下攻擊
  ↓
檢查攻擊冷卻
  ↓
建立攻擊範圍
  ↓
檢查附近敵人
  ↓
依玩家攻擊力扣血
  ↓
敵人死亡後掉落經驗寶石
經驗寶石會被玩家撿取，並推進升級系統。
十、HUD 與字體
主要程式：

[GameHud.js](C:/Users/thoma/Desktop/大學資料/資訊概論/IT_final_project_new/IT_final_project/src/game/ui/GameHud.js)

HUD 目前顯示：
- 玩家 HP
- 攻擊力
- 移動速度
- 玩家等級
- 經驗值
- 敵人數量
- 關卡層數
- 房間代碼或單人模式
- 操作提示
遊戲字體改為：
Press Start 2P
並在 [style.css](C:/Users/thoma/Desktop/大學資料/資訊概論/IT_final_project_new/IT_final_project/public/style.css) 中保留一般等寬字體作為 fallback。
十一、素材與動畫系統
素材集中於：

[assetPaths.js](C:/Users/thoma/Desktop/大學資料/資訊概論/IT_final_project_new/IT_final_project/src/game/config/assetPaths.js)

主要素材：
- Dungeon tileset
- Priest 玩家動畫
- Skeleton1 動畫
- Skeleton2 動畫
- Vampire 動畫
- 寶箱、火把、陷阱、道具素材
[AnimationFactory.js](C:/Users/thoma/Desktop/大學資料/資訊概論/IT_final_project_new/IT_final_project/src/game/systems/AnimationFactory.js) 會根據 JSON 動畫資料建立 Phaser Animation。
十二、目前多人連線預留
目前尚未實作真正的網路同步，但架構已保留：
- multiplayer
- roomCode
- runSeed
- HUD 房間代碼顯示
- 房間加入流程
- 可同步地圖與怪物生成結果
未來可加入：
- WebSocket 伺服器
- 房間主機分配 seed
- 玩家位置同步
- 玩家攻擊事件同步
- 敵人狀態同步
- 房間內玩家列表
- 斷線與重新連線機制
最重要的是：地圖與怪物配置已經可以透過 seed 重現，這對多人同步非常有幫助。
十三、目前專案特色總結
這款遊戲目前可以定位為：
一款使用 Phaser 4 製作、具備 seeded procedural dungeon generation、角色成長、敵人 AI、動畫狀態機與多人連線擴充性的像素風格 Roguelike 地城遊戲。

核心特色：
1. 每局遊戲地圖不同。
2. 同一 seed 可以重現相同地圖。
3. 地圖會隨關卡變大。
4. 房間由矩形與 L 型結構組成。
5. 玩家與三種敵人都有自訂屬性。
6. 敵人具有 AI、動畫與血量條。
7. 使用 Tilemap 碰撞。
8. 已預留多人連線需要的 seed 與房間資料。