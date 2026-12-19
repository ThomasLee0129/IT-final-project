// 將世界中的數值集中管理，讓場景與角色類別更容易閱讀和修改。
export const TILE_SIZE = 16;
export const WORLD_SCALE = 2;
export const MAP_WIDTH = 65;
export const MAP_HEIGHT = 60;
// 地城生成參數集中管理；增加 floor 後，地圖尺寸與房間布局可調整。
export const DUNGEON_GENERATION = {
    widthPerFloor: 6,
    heightPerFloor: 5,
    maxWidth: 107,
    maxHeight: 95,
    layoutScaleMin: 0.92,
    layoutScaleMax: 1,
    corridorWidth: 3
};
export const PLAYER_SPEED = 150;
export const PLAYER_ATTACK_COOLDOWN = 380;
export const PLAYER_ATTACK_RANGE = 92;
export const ENEMY_SPEED = 42;
export const ENEMY_ATTACK_RANGE = 62;
export const ENEMY_ATTACK_COOLDOWN = 900;
// 怪物攻擊動畫播放到這個比例時才進行一次命中判定。
export const ENEMY_ATTACK_HIT_RATIO = 0.5;
// 怪物攻擊命中判定的額外距離，方便依美術碰撞框微調。
export const ENEMY_ATTACK_HIT_PADDING = 8;
// 攝影機與怪物感知數值集中管理，方便日後依裝置與多人模式調整。{ zoom: 1.35, followLerpX: 0.12, followLerpY: 0.12 }
export const CAMERA_CONFIG = { zoom: 4.00, followLerpX: 0.12, followLerpY: 0.12 };
export const ENEMY_DETECTION_RANGE = 360;
export const TELEPORT_DISTANCE = 50;
export const TELEPORT_COOLDOWN = 850;
export const ENEMY_COUNT_START = 15;
export const ENEMY_COUNT_PER_FLOOR = 5;
export const ENEMY_HP_GROWTH_PER_FLOOR = 1.1;
export const BOSS_SCALE_MULTIPLIER = 2;

// 遊戲基準畫布固定為 16:9；Scale.FIT 只會等比例縮放，不會拉伸內容。
export const DISPLAY_CONFIG = { width: 1920, height: 1080, aspectRatio: 16 / 9 };

// 依目前瀏覽器網址自動決定 WebSocket 端點：
// - 優先使用環境變數 VITE_WS_URL（若有自訂獨立 WebSocket 網域/埠）
// - 否則自動使用與網頁相同的 host 與通訊協定（http -> ws、https -> wss）加上 /ws
function resolveWebSocketUrl ()
{
    const configuredUrl = import.meta.env.VITE_WS_URL;
    if (configuredUrl) return configuredUrl;

    if (typeof window !== 'undefined' && window.location)
    {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        return `${protocol}//${window.location.host}/ws`;
    }

    return 'ws://127.0.0.1:8081/ws';
}

// 多人房間規則集中管理，伺服器與前端顯示可依需求同步調整。
export const MULTIPLAYER_CONFIG = {
    maxPlayers: 4,
    minimumPlayersToStart: 2,
    websocketUrl: resolveWebSocketUrl()
};

// 開發者可在這裡調整 HUD、隊友標記與多人同步頻率。
export const UI_CONFIG = {
    hudFontSize: 35,
    hudSmallFontSize: 25,
    uiFontFamily: 'Arial, Microsoft JhengHei, sans-serif',
    textResolution: 2,
    teammateArrowMargin: 28,
    worldSyncInterval: 50,
    worldInterpolation: 0.28
};

// 預設隊友顏色；房間內玩家依序取用，顏色會同時套用於暱稱與畫面邊緣箭頭。
export const PLAYER_COLORS = [0x70b7ff, 0xff8bbd, 0x7ff0a8, 0xffc857];

export const ENEMY_STATES = ['idle', 'movement', 'attack', 'take_damage', 'death'];

// 這些是 Dungeon_Tileset.json 中使用的 class/type 名稱。
export const WALL_TYPES = {
    top: 'top_wall',
    bottom: 'bottom_wall',
    left: 'left_wall',
    right: 'right_wall',
    topLeft: 'Top_left_corner_wall',
    topRight: 'Top_right_corner_wall',
    bottomLeft: 'bottom_left_corner_wall',
    bottomRight: 'bottom_right_corner_wall',
    floorNW: 'Top_left_outer_corner_wall',
    floorNE: 'Top_right_outer_corner_wall',
    floorSW: 'Top_left_outer_corner_wall2',
    floorSE: 'Top_right_outer_corner_wall2'
};

// 這八種地板只允許出現在可行走區域的邊界，不能鋪在房間中央。
export const FLOOR_EDGE_TYPES = {
    topLeft: 'top_left_corner_floor',
    top: 'top_floor',
    topRight: 'top_right_corner_floor',
    left: 'left_floor',
    right: 'right_floor',
    bottomLeft: 'bottom_left_corner_floor',
    bottom: 'bottom_floor',
    bottomRight: 'bottom_right_corner_floor'
};
