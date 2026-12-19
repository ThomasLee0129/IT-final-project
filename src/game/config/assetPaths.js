import { loadCustomSounds } from '../systems/SoundSystem';

export const ASSETS = {
    dungeon: {
        data: 'assets/character_and_tileset/Dungeon_Tileset.json',
        image: 'assets/character_and_tileset/Dungeon_Tileset.png'
    },
    priest: {
        classes: ['priest1', 'priest2', 'priest3'],
        data: (classId) => `assets/Character_animation/priests_idle/${classId}/v1/${classId.replace('priest', 'priests')}_idle.json`,
        frame: (classId, index) => `assets/Character_animation/priests_idle/${classId}/v1/${classId}_v1_${index}.png`
    },
    enemy: {
        directory: 'assets/Character_animation/Enemy_Animations_Set/',
        // skeleton2 的素材檔名是 movemen，遊戲介面統一稱為 movement。
        variants: { skeleton1: { fileName: 'skeleton1' }, skeleton2: { fileName: 'skeleton2', movementFile: 'movemen' }, vampire: { fileName: 'vampire' } }
    }
};

// 將所有載入路徑集中在這裡，日後刪除或替換素材時比較容易檢查。
export function loadGameAssets (scene)
{
    scene.load.json('dungeonTilesetData', ASSETS.dungeon.data);
    scene.load.image('dungeonTiles', ASSETS.dungeon.image);
    for (const classId of ASSETS.priest.classes)
    {
        scene.load.json(`${classId}IdleData`, ASSETS.priest.data(classId));
        for (let index = 1; index <= 4; index++) scene.load.image(`${classId}_idle_${index}`, ASSETS.priest.frame(classId, index));
    }

    for (const [variant, config] of Object.entries(ASSETS.enemy.variants))
    {
        for (const state of ['idle', 'movement', 'attack', 'take_damage', 'death'])
        {
            const fileState = state === 'movement' ? (config.movementFile || state) : state;
            const prefix = `enemies-${config.fileName}_${fileState}`;
            scene.load.json(`${variant}_${state}_data`, `${ASSETS.enemy.directory}${prefix}.json`);
            scene.load.spritesheet(`${variant}_${state}`, `${ASSETS.enemy.directory}${prefix}.png`, { frameWidth: 32, frameHeight: 32 });
        }
    }

    loadCustomSounds(scene);
}
