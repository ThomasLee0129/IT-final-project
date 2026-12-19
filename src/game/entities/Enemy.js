import * as Phaser from 'phaser';
import { ENEMY_ATTACK_RANGE, ENEMY_DETECTION_RANGE, BOSS_SCALE_MULTIPLIER, ENEMY_HP_GROWTH_PER_FLOOR, ENEMY_ATTACK_HIT_RATIO, ENEMY_ATTACK_HIT_PADDING } from '../config/gameConstants';
import { ENEMY_STATS } from '../config/characterStats';
import { CUSTOM_ENEMY_DEFINITIONS } from '../config/contentDefinitions';

export class Enemy extends Phaser.Physics.Arcade.Sprite
{
    constructor (scene, x, y, floor, variant = 'skeleton1', isBoss = false)
    {
        const base = { ...ENEMY_STATS.skeleton1, ...(ENEMY_STATS[variant] || {}), ...(CUSTOM_ENEMY_DEFINITIONS[variant] || {}) };
        super(scene, x, y, `${variant}_idle`);
        scene.add.existing(this); scene.physics.add.existing(this);
        const growth = Math.pow(ENEMY_HP_GROWTH_PER_FLOOR, Math.max(0, floor - 1));
        this.variant = variant; this.isBoss = isBoss;
        this.stats = { ...base, maxHp: Math.round(base.maxHp * growth) * (isBoss ? 2 : 1), attackPower: base.attackPower * (isBoss ? 2 : 1) };
        const visualScale = base.scale * (isBoss ? BOSS_SCALE_MULTIPLIER : 1); this.setScale(visualScale).setDepth(isBoss ? 5 : 4).setCollideWorldBounds(true);
        const data = scene.cache.json.get(`${variant}_idle_data`); const object = data?.tiles?.[0]?.objectgroup?.objects?.[0] || { x: 7, y: 13, width: 15, height: 16 };
        this.body.setSize(object.width, object.height).setOffset(object.x, object.y);
        this.hp = this.stats.maxHp; this.dropped = false; this.state = 'idle'; this.attackCooldown = 0; this.play(`${variant}-idle`);
        this.healthBar = scene.add.graphics().setDepth(7); this.updateHealthBar();
    }

    updateAI (scene, player, time, onDamage)
    {
        if (!this.active || this.state === 'death' || this.state === 'take_damage' || this.state === 'attack') return;
        const distance = Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y);
        if (distance > ENEMY_DETECTION_RANGE) { this.setVelocity(0, 0); this.changeState(scene, 'idle'); this.updateHealthBar(); return; }
        if (distance < ENEMY_ATTACK_RANGE * (this.isBoss ? 1.35 : 1)) { this.setVelocity(0, 0); if (time > this.attackCooldown) { this.attackCooldown = time + this.stats.attackSpeed; this.changeState(scene, 'attack'); this.scheduleAttackHit(scene, player, onDamage); } }
        else { this.changeState(scene, 'movement'); scene.physics.moveToObject(this, player, this.stats.moveSpeed); }
        this.updateHealthBar();
    }

    // 依目前攻擊動畫的實際長度，在動畫中點只判定一次玩家是否仍在命中範圍。
    scheduleAttackHit (scene, player, onDamage)
    {
        const animation = this.anims.currentAnim;
        const frameRate = animation?.frameRate || 7;
        const frameCount = animation?.frames?.length || 1;
        const attackDuration = frameCount / frameRate * 1000;
        const hitDelay = attackDuration * ENEMY_ATTACK_HIT_RATIO;
        scene.time.delayedCall(hitDelay, () =>
        {
            if (!this.active || this.state !== 'attack' || !player.active) return;
            const hitRange = ENEMY_ATTACK_RANGE * (this.isBoss ? 1.35 : 1) + ENEMY_ATTACK_HIT_PADDING;
            if (Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y) <= hitRange) onDamage(this.stats.attackPower);
        });
    }

    receiveAttack (scene, damage = 1)
    {
        if (!this.active || this.hp <= 0) return;
        this.hp -= damage; this.updateHealthBar();
        if (this.hp <= 0)
        {
            this.body.enable = false;
            this.setActive(false);
            this.state = 'death';
            this.play(`${this.variant}-death`, true);
            scene.soundSystem?.playEnemyEvent('death', this.variant, this.isBoss);
            scene.time.delayedCall(180, () => this.destroy());
        }
        else this.changeState(scene, 'take_damage');
    }
    // 套用多人權威端傳來的動畫狀態，不重新計算傷害。
    applyNetworkState (scene, nextState)
    {
        if (!this.active || this.state === nextState) return;
        this.changeState(scene, nextState);
    }
    changeState (scene, nextState)
    {
        if (!this.active || this.state === nextState) return;
        // 網路狀態可能在上一個動畫完成前抵達，先移除舊 listener，避免舊動畫把新狀態覆蓋。
        this.off(Phaser.Animations.Events.ANIMATION_COMPLETE);
        this.state = nextState; this.play(`${this.variant}-${nextState}`, true);
        if (nextState === 'attack') scene.soundSystem?.playEnemyEvent('attack', this.variant, this.isBoss);
        if (nextState === 'take_damage') scene.soundSystem?.playEnemyEvent('hurt', this.variant, this.isBoss);
        if (nextState === 'death') scene.soundSystem?.playEnemyEvent('death', this.variant, this.isBoss);
        if (nextState === 'attack' || nextState === 'take_damage') this.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => this.changeState(scene, 'idle'));
        if (nextState === 'death') this.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => this.destroy());
    }
    updateHealthBar () { if (!this.healthBar) return; const ratio = Phaser.Math.Clamp(this.hp / this.stats.maxHp, 0, 1); const w = this.isBoss ? 58 : 38; this.healthBar.clear(); this.healthBar.fillStyle(0x24131b, 0.9).fillRect(this.x - w / 2, this.y - (this.isBoss ? 58 : 31), w, 5); this.healthBar.fillStyle(this.isBoss ? 0xffc857 : (ratio > 0.5 ? 0x63e68a : ratio > 0.25 ? 0xf3c872 : 0xf06472), 1).fillRect(this.x - w / 2 + 1, this.y - (this.isBoss ? 57 : 30), (w - 2) * ratio, 3); }
    destroy (fromScene) { this.healthBar?.destroy(); super.destroy(fromScene); }
}
