import { ENEMY_STATES } from '../config/gameConstants';
import { ASSETS } from '../config/assetPaths';

// 將 Tiled JSON 中的動畫陣列轉換成 Phaser 動畫。
export function createGameAnimations (scene)
{
    for (const classId of ASSETS.priest.classes)
    {
        const data = scene.cache.json.get(`${classId}IdleData`);
        const priestFrames = (data?.tiles?.[0]?.animation || [0, 1, 2, 3]).map(({ tileid }) => ({ key: `${classId}_idle_${tileid + 1}` }));
        if (!scene.anims.exists(`${classId}-idle`)) scene.anims.create({ key: `${classId}-idle`, frames: priestFrames, frameRate: 6, repeat: -1 });
    }

    for (const variant of Object.keys(ASSETS.enemy.variants)) for (const state of ENEMY_STATES)
    {
        const key = `${variant}-${state}`;
        if (scene.anims.exists(key)) continue;

        const data = scene.cache.json.get(`${variant}_${state}_data`);
        const animatedTile = data?.tiles?.find((tile) => tile.animation?.length);
        const frameCount = animatedTile?.animation?.length || scene.textures.get(`${variant}_${state}`).frameTotal;
        scene.anims.create({
            key,
            frames: scene.anims.generateFrameNumbers(`${variant}_${state}`, { start: 0, end: Math.max(0, frameCount - 1) }),
            frameRate: state === 'movement' ? 8 : 7,
            repeat: state === 'idle' || state === 'movement' ? -1 : 0
        });
    }
}
