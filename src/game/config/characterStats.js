// 可戰鬥角色的平衡數值集中管理；cooldown 單位為毫秒。
export const PLAYER_STATS = { maxHp: 100, attackPower: 2, attackSpeed: 380, moveSpeed: 150 };

// 這些值是資料，不放在 Scene 內；未來多人同步時可直接當作職業設定同步。
export const CLASS_STATS = {
    priest1: { name: '法師', description: '圓形魔法球／冷卻', attackType: 'orb', attackPower: 15, cooldownMs: 1700, maxHp: 82 },
    priest2: { name: '弓箭手', description: '長按蓄力／箭矢', attackType: 'arrow', attackPower: 8, chargeMs: 1000, maxHp: 90 },
    priest3: { name: '劍士', description: '白色刀光／冷卻', attackType: 'sword', attackPower: 10, cooldownMs: 1300, maxHp: 125 }
};

export const ENEMY_STATS = {
    skeleton1: { maxHp: 15, attackPower: 6, attackSpeed: 900, moveSpeed: 42, scale: 2 },
    skeleton2: { maxHp: 25, attackPower: 9, attackSpeed: 760, moveSpeed: 34, scale: 2 },
    vampire: { maxHp: 20, attackPower: 12, attackSpeed: 1100, moveSpeed: 54, scale: 2 }
};
