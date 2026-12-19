import * as Phaser from 'phaser';
import {
    SOUND_DEFINITIONS,
    SOUND_SETTINGS,
    ENEMY_SOUND_OVERRIDES,
    PLAYER_ATTACK_SOUND_MAP
} from '../config/soundDefinitions';

const lastPlayedMap = new Map();
let noiseBufferCache = null;

function readStoredSettings ()
{
    const defaults = {
        enabled: SOUND_SETTINGS.enabled,
        masterVolume: SOUND_SETTINGS.masterVolume
    };
    try
    {
        const raw = window.localStorage?.getItem(SOUND_SETTINGS.storageKey);
        if (!raw) return defaults;
        const parsed = JSON.parse(raw);
        return {
            enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : defaults.enabled,
            masterVolume: Number.isFinite(parsed.masterVolume) ? Phaser.Math.Clamp(parsed.masterVolume, 0, 1) : defaults.masterVolume
        };
    }
    catch
    {
        return defaults;
    }
}

function writeStoredSettings (settings)
{
    try
    {
        window.localStorage?.setItem(SOUND_SETTINGS.storageKey, JSON.stringify(settings));
    }
    catch
    {
        // 部分無痕瀏覽器或限制環境不允許寫入 localStorage，忽略即可。
    }
}

function getNoiseBuffer (audioContext)
{
    if (noiseBufferCache && noiseBufferCache.sampleRate === audioContext.sampleRate) return noiseBufferCache;
    const duration = 0.5;
    const length = Math.floor(audioContext.sampleRate * duration);
    const buffer = audioContext.createBuffer(1, length, audioContext.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    noiseBufferCache = buffer;
    return buffer;
}

function mergeDefinition (base, override)
{
    if (!override) return base;
    return {
        ...base,
        ...override,
        synth: override.synth
            ? { ...(base?.synth || {}), ...override.synth }
            : base?.synth
    };
}

// 在 Preloader / Game preload() 中自動載入所有有填入 src 的自訂音檔。
export function loadCustomSounds (scene)
{
    for (const [key, def] of Object.entries(SOUND_DEFINITIONS))
    {
        if (def?.src && !scene.cache.audio.exists(`sfx_${key}`))
        {
            scene.load.audio(`sfx_${key}`, def.src);
        }
    }

    for (const [enemyKey, events] of Object.entries(ENEMY_SOUND_OVERRIDES))
    {
        for (const [eventKey, def] of Object.entries(events))
        {
            const audioKey = `sfx_enemy_${enemyKey}_${eventKey}`;
            if (def?.src && !scene.cache.audio.exists(audioKey))
            {
                scene.load.audio(audioKey, def.src);
            }
        }
    }
}

export class SoundSystem
{
    constructor (scene)
    {
        this.scene = scene;
        this.customDefinitions = new Map();
        const stored = readStoredSettings();
        this.settings = stored;
        this.applyGlobalSettings();
    }

    applyGlobalSettings ()
    {
        if (!this.scene?.sound) return;
        this.scene.sound.setMute(!this.settings.enabled);
        this.scene.sound.setVolume(this.settings.masterVolume);
    }

    getSettings ()
    {
        return { ...this.settings };
    }

    setEnabled (enabled)
    {
        this.settings.enabled = Boolean(enabled);
        writeStoredSettings(this.settings);
        this.applyGlobalSettings();
        return this.settings.enabled;
    }

    toggleEnabled ()
    {
        return this.setEnabled(!this.settings.enabled);
    }

    setMasterVolume (volume)
    {
        this.settings.masterVolume = Phaser.Math.Clamp(Number(volume) || 0, 0, 1);
        writeStoredSettings(this.settings);
        this.applyGlobalSettings();
        return this.settings.masterVolume;
    }

    // 執行期間也可動態覆寫或新增音效定義，方便擴充或做設定介面。
    registerSound (soundId, definition)
    {
        this.customDefinitions.set(soundId, definition);
    }

    getDefinition (soundId, override = null)
    {
        const base = this.customDefinitions.get(soundId) || SOUND_DEFINITIONS[soundId];
        if (!base) return override;
        return mergeDefinition(base, override);
    }

    play (soundId, { override = null, audioKey = null, volumeScale = 1 } = {})
    {
        if (!this.settings.enabled || !this.scene?.sound) return false;
        const definition = this.getDefinition(soundId, override);
        if (!definition) return false;

        const throttleKey = audioKey || soundId;
        const minInterval = definition.minIntervalMs ?? 0;
        const now = performance.now();
        if (minInterval > 0 && now - (lastPlayedMap.get(throttleKey) || 0) < minInterval) return false;
        lastPlayedMap.set(throttleKey, now);

        const finalVolume = Phaser.Math.Clamp((definition.volume ?? 0.4) * volumeScale, 0, 1);
        const detuneJitter = definition.detuneJitter || 0;
        const detune = detuneJitter > 0 ? Math.round((Math.random() * 2 - 1) * detuneJitter) : 0;

        // 1. 優先播放已載入的自訂音檔（Phaser 4 Sound Manager）
        const resolvedAudioKey = audioKey || `sfx_${soundId}`;
        if (definition.src && this.scene.cache.audio.exists(resolvedAudioKey))
        {
            return this.scene.sound.play(resolvedAudioKey, {
                volume: finalVolume,
                rate: definition.rate ?? 1,
                detune
            });
        }

        // 2. 若未設定音檔，改用 Web Audio 內建合成音效
        return this.playSynth(definition.synth, finalVolume * this.settings.masterVolume, detune);
    }

    playPlayerAttack (attackType, options = {})
    {
        const soundId = PLAYER_ATTACK_SOUND_MAP[attackType] || 'playerAttackOrb';
        return this.play(soundId, options);
    }

    playEnemyEvent (eventType, variant = 'skeleton1', isBoss = false)
    {
        const baseSoundId = eventType === 'attack'
            ? 'enemyAttack'
            : (eventType === 'hurt' ? 'enemyHurt' : 'enemyDeath');

        const variantOverride = ENEMY_SOUND_OVERRIDES[variant]?.[eventType];
        const bossOverride = isBoss ? ENEMY_SOUND_OVERRIDES.boss?.[eventType] : null;
        const override = mergeDefinition(variantOverride, bossOverride);

        let audioKey = `sfx_${baseSoundId}`;
        if (bossOverride?.src && this.scene.cache.audio.exists(`sfx_enemy_boss_${eventType}`))
        {
            audioKey = `sfx_enemy_boss_${eventType}`;
        }
        else if (variantOverride?.src && this.scene.cache.audio.exists(`sfx_enemy_${variant}_${eventType}`))
        {
            audioKey = `sfx_enemy_${variant}_${eventType}`;
        }

        return this.play(baseSoundId, { override, audioKey });
    }

    playSynth (synthConfig, volume, detuneCents = 0)
    {
        const audioContext = this.scene?.sound?.context;
        if (!synthConfig || !audioContext || volume <= 0) return false;

        // 瀏覽器若尚未解鎖音訊，等待使用者第一次操作後自動恢復，不拋出錯誤。
        if (audioContext.state === 'suspended')
        {
            audioContext.resume().catch(() => {});
        }

        const baseTime = audioContext.currentTime;
        const steps = Array.isArray(synthConfig.steps) ? synthConfig.steps : [synthConfig];
        const detuneRatio = Math.pow(2, detuneCents / 1200);

        for (const step of steps)
        {
            const startTime = baseTime + (step.delay || 0);
            const duration = Math.max(0.02, step.duration || 0.12);
            const attack = Math.min(duration * 0.4, step.attack ?? 0.005);
            const stepVolume = volume * (step.volumeScale ?? 1);
            const freqStart = Math.max(30, (step.freqStart || 440) * detuneRatio);
            const freqEnd = Math.max(30, (step.freqEnd ?? freqStart) * detuneRatio);

            const gainNode = audioContext.createGain();
            gainNode.gain.setValueAtTime(0.0001, startTime);
            gainNode.gain.linearRampToValueAtTime(stepVolume, startTime + attack);
            gainNode.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
            gainNode.connect(audioContext.destination);

            const oscillator = audioContext.createOscillator();
            oscillator.type = step.type || 'sine';
            oscillator.frequency.setValueAtTime(freqStart, startTime);
            oscillator.frequency.exponentialRampToValueAtTime(freqEnd, startTime + duration);
            oscillator.connect(gainNode);
            oscillator.start(startTime);
            oscillator.stop(startTime + duration + 0.02);

            if (step.noise && step.noise > 0)
            {
                const noiseSource = audioContext.createBufferSource();
                noiseSource.buffer = getNoiseBuffer(audioContext);
                const noiseFilter = audioContext.createBiquadFilter();
                noiseFilter.type = 'bandpass';
                noiseFilter.frequency.setValueAtTime((freqStart + freqEnd) * 0.6, startTime);
                const noiseGain = audioContext.createGain();
                noiseGain.gain.setValueAtTime(stepVolume * step.noise, startTime);
                noiseGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
                noiseSource.connect(noiseFilter);
                noiseFilter.connect(noiseGain);
                noiseGain.connect(audioContext.destination);
                noiseSource.start(startTime);
                noiseSource.stop(startTime + duration + 0.02);
            }
        }
        return true;
    }
}
