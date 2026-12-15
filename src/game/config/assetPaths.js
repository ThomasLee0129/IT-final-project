export const ASSETS = {
    dungeon: {
        data: 'assets/character_and_tileset/Dungeon_Tileset.json',
        image: 'assets/character_and_tileset/Dungeon_Tileset.png'
    },
    priest: {
        data: 'assets/Character_animation/priests_idle/priest1/v1/priests1_idle.json',
        frame: (index) => `assets/Character_animation/priests_idle/priest1/v1/priest1_v1_${index}.png`
    },
    enemy: {
        directory: 'assets/Character_animation/Enemy_Animations_Set/',
        data: (state) => `assets/Character_animation/Enemy_Animations_Set/enemies-skeleton1_${state}.json`,
        image: (state) => `assets/Character_animation/Enemy_Animations_Set/enemies-skeleton1_${state}.png`
    }
};

// 將所有載入路徑集中在這裡，日後刪除或替換素材時比較容易檢查。
export function loadGameAssets (scene)
{
    scene.load.json('dungeonTilesetData', ASSETS.dungeon.data);
    scene.load.image('dungeonTiles', ASSETS.dungeon.image);
    scene.load.json('priestIdleData', ASSETS.priest.data);

    for (let index = 1; index <= 4; index++) scene.load.image(`priest_idle_${index}`, ASSETS.priest.frame(index));

    for (const state of ['idle', 'movement', 'attack', 'take_damage', 'death'])
    {
        scene.load.json(`skeleton1_${state}_data`, ASSETS.enemy.data(state));
        scene.load.spritesheet(`skeleton1_${state}`, ASSETS.enemy.image(state), { frameWidth: 32, frameHeight: 32 });
    }
}
