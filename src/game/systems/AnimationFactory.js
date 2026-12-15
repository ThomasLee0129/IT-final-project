import { ENEMY_STATES } from '../config/gameConstants';

// 將 Tiled JSON 中的動畫陣列轉換成 Phaser 動畫。
export function createGameAnimations (scene)
{
    const priestData = scene.cache.json.get('priestIdleData');
    const priestFrames = (priestData?.tiles?.[0]?.animation || [0, 1, 2, 3])
        .map(({ tileid }) => ({ key: `priest_idle_${tileid + 1}` }));

    if (!scene.anims.exists('priest-idle'))
    {
        scene.anims.create({ key: 'priest-idle', frames: priestFrames, frameRate: 6, repeat: -1 });
    }

    for (const state of ENEMY_STATES)
    {
        const key = `skeleton1-${state}`;
        if (scene.anims.exists(key)) continue;

        const data = scene.cache.json.get(`skeleton1_${state}_data`);
        const frameCount = data?.tiles?.[0]?.animation?.length || scene.textures.get(`skeleton1_${state}`).frameTotal;
        scene.anims.create({
            key,
            frames: scene.anims.generateFrameNumbers(`skeleton1_${state}`, { start: 0, end: Math.max(0, frameCount - 1) }),
            frameRate: state === 'movement' ? 8 : 7,
            repeat: state === 'idle' || state === 'movement' ? -1 : 0
        });
    }
}
