// 可擴充的地圖生態與怪物註冊表。
// 新增內容時只需要加入設定，不必修改地城主流程。
export const BIOME_DEFINITIONS = {
    crypt: {
        id: 'crypt',
        name: '古老墓穴',
        floorRange: [1, 2],
        floorTileClass: 'floor',
        enemyVariants: ['skeleton1', 'skeleton2', 'vampire'],
        enemyCountBonus: 0
    },
    bloodCavern: {
        id: 'bloodCavern',
        name: '血色洞窟',
        floorRange: [3, 6],
        floorTileClass: 'floor',
        enemyVariants: ['vampire', 'skeleton2'],
        enemyCountBonus: 3
    }
};

export const CUSTOM_ENEMY_DEFINITIONS = {};

export function registerBiome (definition)
{
    if (!definition?.id) throw new Error('生態設定必須包含 id');
    BIOME_DEFINITIONS[definition.id] = { ...definition };
}

export function registerEnemyType (id, definition)
{
    if (!id || !definition) throw new Error('怪物設定必須包含 id 與內容');
    CUSTOM_ENEMY_DEFINITIONS[id] = { id, ...definition };
}

export function getBiomeForFloor (floor)
{
    const selected = Object.values(BIOME_DEFINITIONS).find((biome) => floor >= biome.floorRange[0] && floor <= biome.floorRange[1]);
    return selected || Object.values(BIOME_DEFINITIONS)[0];
}
