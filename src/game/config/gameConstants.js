// 將世界中的數值集中管理，讓場景與角色類別更容易閱讀和修改。
export const TILE_SIZE = 16;
export const WORLD_SCALE = 2;
export const MAP_WIDTH = 64;
export const MAP_HEIGHT = 40;
export const PLAYER_SPEED = 150;
export const PLAYER_ATTACK_COOLDOWN = 380;
export const PLAYER_ATTACK_RANGE = 92;
export const ENEMY_SPEED = 42;
export const ENEMY_ATTACK_RANGE = 62;
export const ENEMY_ATTACK_COOLDOWN = 900;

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
    bottomRight: 'bottom_right_corner_wall'
};
