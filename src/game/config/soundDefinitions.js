// 所有遊戲音效集中在此設定。
// 支援兩種自訂方式：
// 1. 使用自己的音檔：將檔案放到 public/assets/audio/ 後，把該音效的 src 改成 'assets/audio/檔名.mp3'
//    （也可填陣列 ['assets/audio/檔名.ogg', 'assets/audio/檔名.mp3'] 提高瀏覽器相容性）
// 2. 直接修改 synth 合成參數：不需音檔即可立即調整波形、頻率、長度與音量。

export const SOUND_SETTINGS = {
    enabled: true,
    masterVolume: 0.7,
    storageKey: 'crypt_of_the_lost_sound_settings'
};

export const SOUND_DEFINITIONS = {
    // ===== 玩家攻擊音效 =====
    playerAttackOrb: {
        src: null,
        volume: 0.35,
        rate: 1,
        detuneJitter: 60,
        minIntervalMs: 60,
        synth: {
            type: 'sine',
            freqStart: 620,
            freqEnd: 260,
            duration: 0.14,
            attack: 0.008,
            noise: 0.08
        }
    },
    playerAttackArrow: {
        src: null,
        volume: 0.4,
        rate: 1,
        detuneJitter: 50,
        minIntervalMs: 60,
        synth: {
            type: 'triangle',
            freqStart: 980,
            freqEnd: 240,
            duration: 0.11,
            attack: 0.004,
            noise: 0.35
        }
    },
    playerAttackSword: {
        src: null,
        volume: 0.45,
        rate: 1,
        detuneJitter: 70,
        minIntervalMs: 70,
        synth: {
            type: 'sawtooth',
            freqStart: 360,
            freqEnd: 110,
            duration: 0.12,
            attack: 0.005,
            noise: 0.45
        }
    },

    // ===== 怪物攻擊音效（預設 + 可依怪物種類覆寫）=====
    enemyAttack: {
        src: null,
        volume: 0.32,
        rate: 1,
        detuneJitter: 80,
        minIntervalMs: 90,
        synth: {
            type: 'square',
            freqStart: 220,
            freqEnd: 95,
            duration: 0.13,
            attack: 0.006,
            noise: 0.22
        }
    },

    // ===== 受傷音效 =====
    playerHurt: {
        src: null,
        volume: 0.5,
        rate: 1,
        detuneJitter: 40,
        minIntervalMs: 120,
        synth: {
            type: 'sawtooth',
            freqStart: 190,
            freqEnd: 70,
            duration: 0.19,
            attack: 0.005,
            noise: 0.3
        }
    },
    enemyHurt: {
        src: null,
        volume: 0.28,
        rate: 1,
        detuneJitter: 90,
        minIntervalMs: 55,
        synth: {
            type: 'triangle',
            freqStart: 300,
            freqEnd: 130,
            duration: 0.08,
            attack: 0.004,
            noise: 0.18
        }
    },

    // ===== 死亡音效 =====
    enemyDeath: {
        src: null,
        volume: 0.36,
        rate: 1,
        detuneJitter: 60,
        minIntervalMs: 60,
        synth: {
            type: 'sawtooth',
            freqStart: 260,
            freqEnd: 55,
            duration: 0.26,
            attack: 0.005,
            noise: 0.25
        }
    },
    playerDeath: {
        src: null,
        volume: 0.55,
        rate: 1,
        detuneJitter: 0,
        minIntervalMs: 300,
        synth: {
            steps: [
                { type: 'sawtooth', freqStart: 320, freqEnd: 240, duration: 0.16, delay: 0 },
                { type: 'sawtooth', freqStart: 240, freqEnd: 160, duration: 0.18, delay: 0.14 },
                { type: 'sawtooth', freqStart: 160, freqEnd: 65, duration: 0.34, delay: 0.3 }
            ]
        }
    },

    // ===== 行動與系統回饋音效 =====
    playerTeleport: {
        src: null,
        volume: 0.3,
        rate: 1,
        detuneJitter: 40,
        minIntervalMs: 120,
        synth: {
            type: 'sine',
            freqStart: 380,
            freqEnd: 920,
            duration: 0.13,
            attack: 0.006,
            noise: 0.08
        }
    },
    pickupGem: {
        src: null,
        volume: 0.26,
        rate: 1,
        detuneJitter: 30,
        minIntervalMs: 45,
        synth: {
            steps: [
                { type: 'sine', freqStart: 660, freqEnd: 660, duration: 0.06, delay: 0 },
                { type: 'sine', freqStart: 990, freqEnd: 1080, duration: 0.1, delay: 0.05 }
            ]
        }
    },
    levelUp: {
        src: null,
        volume: 0.45,
        rate: 1,
        detuneJitter: 0,
        minIntervalMs: 250,
        synth: {
            steps: [
                { type: 'triangle', freqStart: 523.25, freqEnd: 523.25, duration: 0.1, delay: 0 },
                { type: 'triangle', freqStart: 659.25, freqEnd: 659.25, duration: 0.1, delay: 0.09 },
                { type: 'triangle', freqStart: 783.99, freqEnd: 783.99, duration: 0.12, delay: 0.18 },
                { type: 'sine', freqStart: 1046.5, freqEnd: 1046.5, duration: 0.28, delay: 0.29 }
            ]
        }
    },
    floorClear: {
        src: null,
        volume: 0.45,
        rate: 1,
        detuneJitter: 0,
        minIntervalMs: 400,
        synth: {
            steps: [
                { type: 'sine', freqStart: 440, freqEnd: 440, duration: 0.12, delay: 0 },
                { type: 'sine', freqStart: 554.37, freqEnd: 554.37, duration: 0.12, delay: 0.11 },
                { type: 'sine', freqStart: 659.25, freqEnd: 659.25, duration: 0.12, delay: 0.22 },
                { type: 'triangle', freqStart: 880, freqEnd: 880, duration: 0.3, delay: 0.34 }
            ]
        }
    }
};

// 可依怪物種類或 Boss 覆寫攻擊、受傷與死亡音效。
// 範例：加入 customEnemyDefinitions 的新怪物時，也能在此填入對應的 soundId 或音檔 src。
export const ENEMY_SOUND_OVERRIDES = {
    skeleton1: {
        attack: { synth: { type: 'square', freqStart: 250, freqEnd: 110, duration: 0.11, noise: 0.25 } }
    },
    skeleton2: {
        attack: { synth: { type: 'sawtooth', freqStart: 210, freqEnd: 85, duration: 0.14, noise: 0.3 } }
    },
    vampire: {
        attack: { synth: { type: 'sawtooth', freqStart: 420, freqEnd: 140, duration: 0.16, noise: 0.15 } },
        hurt: { synth: { type: 'triangle', freqStart: 380, freqEnd: 160, duration: 0.09, noise: 0.12 } }
    },
    boss: {
        attack: { volume: 0.48, synth: { type: 'sawtooth', freqStart: 150, freqEnd: 55, duration: 0.26, noise: 0.35 } },
        death: {
            volume: 0.55,
            synth: {
                steps: [
                    { type: 'sawtooth', freqStart: 200, freqEnd: 110, duration: 0.18, delay: 0 },
                    { type: 'sawtooth', freqStart: 140, freqEnd: 45, duration: 0.42, delay: 0.15 }
                ]
            }
        }
    }
};

// 玩家攻擊類型對應的音效 key（對應 Player.js / Game.js 的 fireAttack type）
export const PLAYER_ATTACK_SOUND_MAP = {
    orb: 'playerAttackOrb',
    arrow: 'playerAttackArrow',
    sword: 'playerAttackSword'
};
